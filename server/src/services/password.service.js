import argon2 from "argon2";
import bcrypt from "bcryptjs";

export const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
};

const legacyArgon2Options = {
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
};

export const validatePasswordPolicy = (password) => {
  if (typeof password !== "string") return "Password must be a string.";
  if (password.length < 15) return "Password must be at least 15 characters.";
  if (password.length > 128) return "Password must not exceed 128 characters.";
  return null;
};

export const hashPassword = (password) => argon2.hash(password, ARGON2_OPTIONS);

export const identifyPasswordFormat = (hash = "") => {
  if (typeof hash !== "string") return "unknown";
  if (hash.startsWith("$argon2")) return "argon2";
  if (hash.startsWith("$2")) return "bcrypt";
  return "unknown";
};

export const verifyPassword = async (password, hash) => {
  const format = identifyPasswordFormat(hash);
  if (format === "argon2") return argon2.verify(hash, password);
  if (format === "bcrypt") {
    const compatiblePassword =
      Buffer.byteLength(password, "utf8") > 72
        ? Buffer.from(password, "utf8").subarray(0, 72).toString("utf8")
        : password;
    return bcrypt.compare(compatiblePassword, hash);
  }
  return false;
};

export const needsPasswordRehash = async (hash) => {
  if (identifyPasswordFormat(hash) === "bcrypt") return true;
  if (identifyPasswordFormat(hash) !== "argon2") return true;
  const match = String(hash).match(/m=(\d+),t=(\d+),p=(\d+)/);
  if (!match) return true;
  const [, memoryCost, timeCost, parallelism] = match.map(Number);
  return (
    memoryCost < ARGON2_OPTIONS.memoryCost ||
    timeCost < ARGON2_OPTIONS.timeCost ||
    parallelism < ARGON2_OPTIONS.parallelism
  );
};
