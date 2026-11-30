"use server";

import { redirect } from "next/navigation";
import { authCollections } from "@/lib/database";
import { directorAccountId, initialDirectorUsername, isValidUsername, normalizeUsername, verifyPassword } from "@/lib/director.mjs";
import { allowAuthAttempt } from "@/lib/auth-attempts";
import { createSession } from "@/lib/session";
import { isWorkerRole, workerStatus } from "@/lib/workers";
import { type MessageKey } from "@/lib/messages";

export async function signIn(_previous: MessageKey | "", form: FormData): Promise<MessageKey> {
  const rawUsername = form.get("username");
  const password = form.get("password");
  if (
    typeof rawUsername !== "string" || !isValidUsername(normalizeUsername(rawUsername)) ||
    typeof password !== "string" || !password || password.length > 256
  ) return "invalidLogin";

  const username = normalizeUsername(rawUsername);
  try {
    const { accounts } = authCollections();
    const account = await accounts.findOne(username === initialDirectorUsername
      ? { _id: directorAccountId, $or: [{ username }, { username: { $exists: false } }] }
      : { username });
    if (!account || !(await allowAuthAttempt("signin", account._id))) return "invalidLogin";
    if (!(await verifyPassword(password, account.passwordHash))) return "invalidLogin";
    if (account._id !== directorAccountId &&
      (!isWorkerRole(account.role) || workerStatus(account) !== "active")) return "invalidLogin";

    await createSession(account._id, account.sessionVersion);
  } catch (error) {
    console.error("Sign-in failed", error instanceof Error ? error.name : "Unknown error");
    return "signInUnavailable";
  }

  redirect("/dashboard");
}
