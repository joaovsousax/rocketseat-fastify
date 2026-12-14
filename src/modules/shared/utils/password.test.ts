import { test } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword } from "./password";

test("hashPassword creates a valid Argon2id hash", async () => {
  const password = "my-secret-password";
  const hash = await hashPassword(password);

  assert.match(
    hash,
    /^\$argon2id\$v=\d+\$m=\d+,t=\d+,p=\d+\$[A-Za-z0-9+/]+\$[A-Za-z0-9+/]+$/,
  );
});

test("verifyPassword returns true for correct password", async () => {
  const password = "my-secret-password";
  const hash = await hashPassword(password);

  const result = await verifyPassword(hash, password);

  assert.equal(result, true);
});

test("verifyPassword returns false for incorrect password", async () => {
  const password = "my-secret-password";
  const wrongPassword = "wrong-password";
  const hash = await hashPassword(password);

  const result = await verifyPassword(hash, wrongPassword);

  assert.equal(result, false);
});

test("different hashes are generated for the same password", async () => {
  const password = "my-secret-password";
  const hash1 = await hashPassword(password);
  const hash2 = await hashPassword(password);

  assert.notEqual(hash1, hash2);
});