import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

export const directorUsername = "director";
const deriveKey = promisify(scrypt);
const options = { N: 2 ** 17, r: 8, p: 1, maxmem: 160 * 1024 ** 2 };

/** @param {string} password */
export async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const key = await deriveKey(password, salt, 64, options);
  return `scrypt:${salt}:${key.toString("hex")}`;
}

/** @param {string} password @param {string} hash */
export async function verifyPassword(password, hash) {
  const match = /^scrypt:([a-f0-9]{32}):([a-f0-9]{128})$/.exec(hash);
  if (!match) return false;

  const key = await deriveKey(password, match[1], 64, options);
  return timingSafeEqual(key, Buffer.from(match[2], "hex"));
}
