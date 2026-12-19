import assert from "node:assert/strict";
import { test } from "node:test";
import { parseUsageCsv, usageEventKey } from "../app/lib/usage-csv";

test("parses common usage columns and derives total tokens", () => {
  const result = parseUsageCsv("timestamp,user,team,provider,model,input_tokens,output_tokens,cost_usd\n2025-01-01T00:00:00Z,a@x,eng,openai,gpt-4,12,8,0.04");
  assert.equal(result.issues.length, 0);
  assert.equal(result.rows[0].totalTokens, 20);
  assert.equal(result.rows[0].userId, "a@x");
});

test("reports invalid rows and duplicate keys are stable", () => {
  const result = parseUsageCsv("timestamp,provider,model,prompt_tokens,completion_tokens,cost\nbad,openai,gpt,1,2,-1\n2025-01-01T00:00:00Z,openai,gpt,1,2,0.1");
  assert.deepEqual(result.issues.map((issue) => issue.row), [2]);
  assert.equal(result.rows.length, 1);
  assert.equal(usageEventKey(result.rows[0]), usageEventKey(result.rows[0]));
});

test("parses quoted commas, escaped quotes, and newlines in optional fields", () => {
  const result = parseUsageCsv(
    'timestamp,user_id,team,provider,model,prompt_tokens,completion_tokens,cost\n' +
      '2025-01-01T00:00:00Z,a@example.test,"Product, ""AI""\nInsights",openai,gpt-4o,4,6,0.123456',
  );
  assert.equal(result.issues.length, 0);
  assert.equal(result.rows[0].team, 'Product, "AI"\nInsights');
  assert.equal(result.rows[0].totalTokens, 10);
});

test("rejects rows with the wrong number of columns and invalid token precision", () => {
  const result = parseUsageCsv(
    "timestamp,provider,model,prompt_tokens,completion_tokens,cost\n" +
      "2025-01-01T00:00:00Z,openai,gpt,1,2,0.1,unexpected\n" +
      "2025-01-02T00:00:00Z,openai,gpt,1.5,2,0.1",
  );
  assert.equal(result.rows.length, 0);
  assert.match(result.issues[0].message, /Expected 6 columns/);
  assert.match(result.issues[1].message, /promptTokens must be a whole number/);
});

test("accepts quoted multiline fields and requires timestamps with a timezone", () => {
  const result = parseUsageCsv(
    'timestamp,team,provider,model,prompt_tokens,completion_tokens,cost\n' +
      '2025-01-01T00:00:00Z,"Data,\nScience",openai,gpt,1,2,0.1\n' +
      '2025-01-02,Data,openai,gpt,1,2,0.1',
  );
  assert.equal(result.rows.length, 1);
  assert.equal(result.rows[0].team, "Data,\nScience");
  assert.match(result.issues[0].message, /timezone/);
});

test("dedupe keys distinguish events assigned to different teams", () => {
  const [row] = parseUsageCsv(
    "timestamp,team,provider,model,prompt_tokens,completion_tokens,cost\n2025-01-01T00:00:00Z,Product,openai,gpt,1,2,0.1",
  ).rows;
  assert.notEqual(usageEventKey(row), usageEventKey({ ...row, team: "Research" }));
});

test("recognizes and validates the explicit synthetic sample marker", () => {
  const valid = parseUsageCsv(
    "timestamp,provider,model,prompt_tokens,completion_tokens,cost,heatrace_data_type\n2025-01-01T00:00:00Z,openai,gpt,1,2,0.1,synthetic",
  );
  assert.equal(valid.syntheticSample, true);
  assert.equal(valid.issues.length, 0);
  const invalid = parseUsageCsv(
    "timestamp,provider,model,prompt_tokens,completion_tokens,cost,heatrace_data_type\n2025-01-01T00:00:00Z,openai,gpt,1,2,0.1,real",
  );
  assert.equal(invalid.rows.length, 0);
  assert.match(invalid.issues[0].message, /must be synthetic/);
});
