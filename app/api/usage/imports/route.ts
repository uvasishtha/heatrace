import { NextResponse } from "next/server";
import type { BatchItem } from "drizzle-orm/batch";
import { eq, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db } from "@/app/lib/db";
import { imports, usageEvents } from "@/app/lib/db/schema";
import { parseUsageCsv, usageEventKey, type UsageEventInput } from "@/app/lib/usage-csv";
import { getCurrentWorkspace } from "@/app/lib/workspace";

export const runtime = "nodejs";
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const EVENT_BATCH_SIZE = 400;

function logDatabaseError(operation: string, error: unknown) {
  const value = error as { name?: string; message?: string; code?: string };
  const safe = (value.message ?? "Unknown database error")
    .replace(/postgres(?:ql)?:\/\/[^\s"']+/gi, "[redacted connection string]")
    .replace(/password\s*[=:]\s*[^\s,;]+/gi, "password=[redacted]")
    .slice(0, 400);
  console.error("[usage-import database error]", JSON.stringify({ operation, name: value.name ?? "Error", message: safe, code: value.code ?? null }));
}

function toEventValues(rows: UsageEventInput[], workspaceId: string, importId: string) {
  return rows.map((row) => ({
    workspaceId,
    importId,
    occurredAt: new Date(row.occurredAt),
    userId: row.userId,
    team: row.team,
    provider: row.provider,
    model: row.model,
    promptTokens: row.promptTokens,
    completionTokens: row.completionTokens,
    totalTokens: row.totalTokens,
    cost: row.cost.toFixed(6),
    dedupeKey: usageEventKey(row),
  }));
}

export async function GET() {
  try {
    const workspace = await getCurrentWorkspace();
    if (!workspace) return NextResponse.json({ error: "Workspace membership required" }, { status: 403 });
    const rows = await db.select({ id: imports.id, filename: imports.filename, status: imports.status, isSynthetic: imports.isSynthetic, recordCount: imports.recordCount, duplicateCount: imports.duplicateCount, rejectedCount: imports.rejectedCount, createdAt: imports.createdAt }).from(imports).where(eq(imports.workspaceId, workspace.id)).orderBy(sql`${imports.createdAt} desc`);
    return NextResponse.json(rows);
  } catch (error) { logDatabaseError("list imports", error); return NextResponse.json({ error: "Could not load import history" }, { status: 503 }); }
}

export async function POST(request: Request) {
  try {
    const workspace = await getCurrentWorkspace();
    if (!workspace) return NextResponse.json({ error: "Workspace membership required" }, { status: 403 });
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File) || !file.name.toLowerCase().endsWith(".csv")) return NextResponse.json({ error: "Choose a CSV file" }, { status: 400 });
    if (file.size > MAX_FILE_BYTES) return NextResponse.json({ error: "CSV must be 5 MB or smaller" }, { status: 413 });
    const parsed = parseUsageCsv(await file.text());
    if (parsed.issues.some((issue) => issue.row === 1)) return NextResponse.json({ error: parsed.issues[0].message, issues: parsed.issues }, { status: 422 });

    const importId = randomUUID();
    const insert = db.insert(imports).values({
      id: importId,
      workspaceId: workspace.id,
      filename: file.name,
      status: parsed.issues.length ? "completed_with_errors" : "completed",
      isSynthetic: parsed.syntheticSample ?? false,
      rejectedCount: parsed.issues.length,
    });
    const statements: BatchItem<"pg">[] = [insert];
    const values = toEventValues(parsed.rows, workspace.id, importId);
    for (let offset = 0; offset < values.length; offset += EVENT_BATCH_SIZE) {
      statements.push(db.insert(usageEvents).values(values.slice(offset, offset + EVENT_BATCH_SIZE)).onConflictDoNothing());
    }
    const accepted = sql`(SELECT count(*)::int FROM ${usageEvents} WHERE ${usageEvents.importId} = ${importId})`;
    statements.push(db.update(imports).set({
      recordCount: accepted,
      duplicateCount: sql`${parsed.rows.length} - ${accepted}`,
    }).where(eq(imports.id, importId)).returning({ recordCount: imports.recordCount, duplicateCount: imports.duplicateCount }));

    // Neon HTTP's batch API runs these statements in one transaction. A failed
    // event insert rolls back the import row and every earlier batch insert.
    const results = await db.batch(statements as [BatchItem<"pg">, ...BatchItem<"pg">[]]);
    const counts = results.at(-1) as { recordCount: number; duplicateCount: number }[] | undefined;
    const acceptedCount = counts?.[0]?.recordCount ?? 0;
    const duplicateCount = counts?.[0]?.duplicateCount ?? parsed.rows.length;
    const dates = parsed.rows.map((row) => row.occurredAt.slice(0, 10)).sort();
    return NextResponse.json({
      importId,
      accepted: acceptedCount,
      duplicates: duplicateCount,
      issues: parsed.issues,
      from: dates[0] ?? null,
      to: dates.at(-1) ?? null,
    }, { status: 201 });
  } catch (error) { logDatabaseError("store CSV import", error); return NextResponse.json({ error: "Import failed while storing records. Check server logs for a sanitized diagnostic." }, { status: 503 }); }
}
