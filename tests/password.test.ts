import assert from "node:assert/strict";
import { test } from "node:test";
import { hashPassword, verifyPassword } from "../app/lib/password";

test("passwords are salted, hashed, and verified without storing plaintext", async () => {
  const password = "a long test password";
  const first = await hashPassword(password);
  const second = await hashPassword(password);
  assert.notEqual(first, second);
  assert.equal(first.includes(password), false);
  assert.equal(await verifyPassword(password, first), true);
  assert.equal(await verifyPassword("wrong password", first), false);
});

test("password policy rejects short passwords", async () => {
  await assert.rejects(() => hashPassword("short"));
});
