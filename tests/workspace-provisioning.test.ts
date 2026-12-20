import assert from "node:assert/strict";
import { test } from "node:test";
import { createInitialWorkspace } from "../app/lib/workspace-provisioning";

test("each new user gets a distinct personal workspace as its owner", () => {
  const first = createInitialWorkspace("user-one", "First User");
  const second = createInitialWorkspace("user-two", "Second User");

  assert.notEqual(first.id, second.id);
  assert.equal(first.name, "First User's workspace");
  assert.equal(first.userId, "user-one");
  assert.equal(first.role, "owner");
  assert.equal(second.userId, "user-two");
  assert.equal(second.role, "owner");
});
