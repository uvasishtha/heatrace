import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeUsageFilters } from "../app/lib/usage-filter";
import { selectWorkspaceMembership } from "../app/lib/workspace-selection";

test("usage filters default to the latest 30 UTC dates", () => {
  assert.deepEqual(normalizeUsageFilters({}, new Date("2026-12-19T15:00:00Z")), {
    from: "2026-11-20", to: "2026-12-19", team: "", provider: "", model: "",
  });
});

test("usage filters normalize reversed dates and retain dimensions", () => {
  assert.deepEqual(normalizeUsageFilters({ from: "2025-12-04", to: "2025-12-01", team: "qa", provider: "openai", model: "gpt-test" }), {
    from: "2025-12-01", to: "2025-12-04", team: "qa", provider: "openai", model: "gpt-test",
  });
});

test("invalid dates safely fall back to the default window", () => {
  assert.equal(normalizeUsageFilters({ from: "yesterday" }, new Date("2026-12-19T00:00:00Z")).from, "2026-11-20");
  assert.equal(normalizeUsageFilters({ from: "2025-02-31" }, new Date("2026-12-19T00:00:00Z")).from, "2026-11-20");
});

test("date filters cap a single query to 366 inclusive UTC dates", () => {
  assert.deepEqual(normalizeUsageFilters({ from: "2020-01-01", to: "2026-12-19" }, new Date("2026-12-19T00:00:00Z")), {
    from: "2025-12-19", to: "2026-12-19", team: "", provider: "", model: "",
  });
});

test("workspace cookie values are only selectors; authorization must come from memberships", () => {
  const memberships = [{ id: "workspace-a", name: "A", role: "owner" as const }, { id: "workspace-b", name: "B", role: "member" as const }];
  assert.equal(selectWorkspaceMembership(memberships, "workspace-b")?.role, "member");
  assert.equal(selectWorkspaceMembership(memberships, "workspace-secret")?.id, "workspace-a");
  assert.equal(selectWorkspaceMembership([], "workspace-secret"), null);
});
