export interface UsageEventInput {
  occurredAt: string;
  userId: string | null;
  team: string | null;
  provider: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  cost: number;
}
export interface CsvIssue { row: number; message: string }
export interface CsvParseResult { rows: UsageEventInput[]; issues: CsvIssue[]; headers: string[]; syntheticSample?: boolean }

export const MAX_USAGE_CSV_ROWS = 10_000;
const MAX_TOKEN_VALUE = 2_147_483_647;
const MAX_COST = 99_999_999.999999;
const MAX_LABEL_LENGTH = 256;

const aliases: Record<keyof UsageEventInput, string[]> = {
  occurredAt: ["timestamp", "occurred_at", "date", "datetime"],
  userId: ["user_id", "user", "email", "employee"],
  team: ["team", "department"],
  provider: ["provider", "vendor"],
  model: ["model", "model_name"],
  promptTokens: ["prompt_tokens", "input_tokens"],
  completionTokens: ["completion_tokens", "output_tokens"],
  totalTokens: ["total_tokens", "tokens"],
  cost: ["cost", "cost_usd", "amount"],
};

type CsvRecord = { cells: string[]; row: number };

function parseCsvRecords(input: string): { records: CsvRecord[]; issue?: CsvIssue } {
  const records: CsvRecord[] = [];
  let cells: string[] = [];
  let cell = "";
  let quoted = false;
  let afterQuote = false;
  let physicalLine = 1;
  let recordLine = 1;
  const finishRecord = () => {
    cells.push(cell.trim());
    if (cells.some((value) => value !== "")) records.push({ cells, row: recordLine });
    cells = [];
    cell = "";
    afterQuote = false;
    recordLine = physicalLine;
  };

  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    const isNewline = char === "\n" || char === "\r";
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
        afterQuote = true;
      } else if (isNewline) {
        cell += "\n";
        if (char === "\r" && input[i + 1] === "\n") i++;
        physicalLine++;
      } else {
        cell += char;
      }
      continue;
    }

    if (char === '"') {
      if (cell.length !== 0 || afterQuote) return { records, issue: { row: recordLine, message: "Invalid CSV quoting" } };
      quoted = true;
    } else if (char === ",") {
      cells.push(cell.trim());
      cell = "";
      afterQuote = false;
    } else if (isNewline) {
      if (char === "\r" && input[i + 1] === "\n") i++;
      physicalLine++;
      finishRecord();
    } else if (afterQuote && !/\s/.test(char)) {
      return { records, issue: { row: recordLine, message: "Unexpected text after a quoted field" } };
    } else if (!afterQuote) {
      cell += char;
    }
  }

  if (quoted) return { records, issue: { row: recordLine, message: "Unclosed quoted field" } };
  if (cells.length || cell.trim()) finishRecord();
  return { records };
}

export function parseUsageCsv(csv: string): CsvParseResult {
  const { records, issue: syntaxIssue } = parseCsvRecords(csv.replace(/^\uFEFF/, ""));
  if (!records.length) {
    return { rows: [], headers: [], issues: [syntaxIssue ?? { row: 1, message: "CSV file is empty" }] };
  }
  const headers = records[0].cells.map((value) => value.toLowerCase().replace(/\s+/g, "_").trim());
  if (new Set(headers).size !== headers.length) {
    return { rows: [], headers, issues: [{ row: records[0].row, message: "Column names must be unique" }] };
  }
  const index = (field: keyof UsageEventInput) => headers.findIndex((header) => aliases[field].includes(header));
  const mapped = (Object.keys(aliases) as (keyof UsageEventInput)[]).filter((field) => headers.filter((header) => aliases[field].includes(header)).length > 1);
  if (mapped.length) {
    return { rows: [], headers, issues: [{ row: records[0].row, message: `Multiple columns map to: ${mapped.join(", ")}` }] };
  }
  const required: (keyof UsageEventInput)[] = ["occurredAt", "provider", "model", "promptTokens", "completionTokens", "cost"];
  const missing = required.filter((key) => index(key) < 0);
  if (missing.length) return { rows: [], headers, issues: [{ row: records[0].row, message: `Missing required columns: ${missing.join(", ")}` }] };
  if (records.length - 1 > MAX_USAGE_CSV_ROWS) {
    return { rows: [], headers, issues: [{ row: records[0].row, message: `CSV exceeds the ${MAX_USAGE_CSV_ROWS.toLocaleString()} row limit` }] };
  }
  const markerIndex = headers.indexOf("heatrace_data_type");
  const syntheticSample = markerIndex >= 0 && records.length > 1;
  if (syntheticSample && records.slice(1).some((record) => record.cells[markerIndex]?.trim().toLowerCase() !== "synthetic")) {
    return { rows: [], headers, issues: [{ row: records[0].row, message: "heatrace_data_type must be synthetic on every sample row" }] };
  }

  const rows: UsageEventInput[] = [];
  const issues: CsvIssue[] = syntaxIssue ? [syntaxIssue] : [];
  for (const record of records.slice(1)) {
    if (record.cells.length !== headers.length) {
      issues.push({ row: record.row, message: `Expected ${headers.length} columns but found ${record.cells.length}` });
      continue;
    }
    const get = (key: keyof UsageEventInput) => {
      const idx = index(key);
      return idx < 0 ? "" : (record.cells[idx] ?? "").trim();
    };
    const errors: string[] = [];
    const timestampValue = get("occurredAt");
    const timestamp = Date.parse(timestampValue);
    const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(timestampValue);
    if (!timestampValue || !hasZone || !Number.isFinite(timestamp)) errors.push("timestamp must be a valid ISO 8601 value with a timezone");
    for (const key of ["provider", "model"] as const) {
      if (!get(key)) errors.push(`missing ${key}`);
      else if (get(key).length > MAX_LABEL_LENGTH) errors.push(`${key} exceeds ${MAX_LABEL_LENGTH} characters`);
    }
    for (const key of ["userId", "team"] as const) {
      if (get(key).length > MAX_LABEL_LENGTH) errors.push(`${key} exceeds ${MAX_LABEL_LENGTH} characters`);
    }
    const token = (key: "promptTokens" | "completionTokens" | "totalTokens", optional = false) => {
      const raw = get(key);
      if (!raw && optional) return null;
      if (!raw) { errors.push(`missing ${key}`); return null; }
      if (!/^\d+$/.test(raw)) { errors.push(`${key} must be a whole number`); return null; }
      const parsed = Number(raw);
      if (!Number.isSafeInteger(parsed)) { errors.push(`${key} must be a whole number`); return null; }
      if (parsed < 0) { errors.push(`negative ${key}`); return null; }
      if (parsed > MAX_TOKEN_VALUE) { errors.push(`${key} exceeds the supported integer range`); return null; }
      return parsed;
    };
    const promptTokens = token("promptTokens");
    const completionTokens = token("completionTokens");
    let totalTokens = token("totalTokens", true);
    const rawCost = get("cost");
    const numericCost = Number(rawCost);
    let cost: number | null = null;
    if (!rawCost || !Number.isFinite(numericCost)) errors.push("invalid or missing cost");
    else if (numericCost < 0) errors.push("negative cost");
    else if (!/^\d+(?:\.\d{1,6})?$/.test(rawCost)) errors.push("cost must have at most 6 decimal places");
    else if (numericCost > MAX_COST) errors.push("cost exceeds the supported numeric range");
    else cost = numericCost;
    if (totalTokens === null && promptTokens !== null && completionTokens !== null) {
      totalTokens = promptTokens + completionTokens;
      if (totalTokens > MAX_TOKEN_VALUE) errors.push("derived totalTokens exceeds the supported integer range");
    }
    if (errors.length || promptTokens === null || completionTokens === null || totalTokens === null || cost === null) {
      issues.push({ row: record.row, message: [...new Set(errors)].join(", ") || "invalid usage row" });
      continue;
    }
    rows.push({
      occurredAt: new Date(timestamp).toISOString(),
      userId: get("userId") || null,
      team: get("team") || null,
      provider: get("provider"),
      model: get("model"),
      promptTokens,
      completionTokens,
      totalTokens,
      cost,
    });
  }
  return { rows, headers, issues, syntheticSample };
}

export function usageEventKey(row: UsageEventInput): string {
  return JSON.stringify([
    row.occurredAt,
    row.userId ?? "",
    row.team ?? "",
    row.provider,
    row.model,
    row.promptTokens,
    row.completionTokens,
    row.totalTokens,
    row.cost.toFixed(6),
  ]);
}
