import "server-only";

import { authCollections } from "./database";
import { directorAccountId, initialDirectorUsername, isValidUsername, normalizeUsername, verifyPassword } from "./director.mjs";
import { allowAuthAttempt } from "./auth-attempts";
import { isWorkerRole, workerStatus } from "./workers";

export async function authenticate(rawUsername: unknown, password: unknown) {
  if (
    typeof rawUsername !== "string" || !isValidUsername(normalizeUsername(rawUsername)) ||
    typeof password !== "string" || !password || password.length > 256
  ) return null;

  const username = normalizeUsername(rawUsername);
  const { accounts } = authCollections();
  const account = await accounts.findOne(username === initialDirectorUsername
    ? { _id: directorAccountId, $or: [{ username }, { username: { $exists: false } }] }
    : { username });
  if (!account || !(await allowAuthAttempt("signin", account._id))) return null;
  if (!(await verifyPassword(password, account.passwordHash))) return null;
  if (account._id !== directorAccountId &&
    (!isWorkerRole(account.role) || workerStatus(account) !== "active")) return null;
  return account;
}
