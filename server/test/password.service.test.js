import test from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import {
  hashPassword,
  verifyPassword,
  identifyPasswordFormat,
  needsPasswordRehash,
  validatePasswordPolicy,
} from "../src/services/password.service.js";

test("new passwords use Argon2id", async () => {
  const hash = await hashPassword("a secure passphrase 123");
  assert.equal(identifyPasswordFormat(hash), "argon2");
  assert.equal(hash.startsWith("$argon2id$"), true);
  assert.equal(await verifyPassword("a secure passphrase 123", hash), true);
  assert.equal(await verifyPassword("wrong passphrase", hash), false);
});

test("legacy bcrypt passwords remain verifiable", async () => {
  const bcryptHash = await bcrypt.hash("legacy-password", 10);
  assert.equal(identifyPasswordFormat(bcryptHash), "bcrypt");
  assert.equal(await verifyPassword("legacy-password", bcryptHash), true);
  assert.equal(await needsPasswordRehash(bcryptHash), true);
});

test("password policy permits passphrases and Unicode", () => {
  assert.equal(validatePasswordPolicy("correct horse battery staple"), null);
  assert.equal(validatePasswordPolicy("كلمة مرور تعليمية ١٢٣"), null);
  assert.ok(validatePasswordPolicy("too short"));
  assert.ok(validatePasswordPolicy("x".repeat(129)));
});
