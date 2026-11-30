"use server";

import { randomUUID } from "node:crypto";
import { MongoServerError } from "mongodb";
import { redirect } from "next/navigation";
import { allowAuthAttempt } from "@/lib/auth-attempts";
import { ensureUsernameIndex } from "@/lib/account-index";
import { type MessageKey } from "@/lib/messages";
import { authCollections } from "@/lib/database";
import { hashPassword, initialDirectorUsername, isValidUsername, normalizeUsername, verifyPassword } from "@/lib/director.mjs";
import { createSession, getSession } from "@/lib/session";

type CredentialsState = { error?: MessageKey; saved?: boolean };

export async function updateCredentials(
  _previous: CredentialsState,
  form: FormData,
): Promise<CredentialsState> {
  const session = await getSession();
  if (!session) redirect("/");

  const currentPassword = form.get("currentPassword");
  const requestedUsername = form.get("username");
  const password = form.get("password");
  const confirmation = form.get("confirmation");

  if (typeof currentPassword !== "string" || !currentPassword || currentPassword.length > 256 ||
      typeof requestedUsername !== "string" || typeof password !== "string" ||
      typeof confirmation !== "string") {
    return { error: "checkFields" };
  }

  const currentUsername = session.username ?? initialDirectorUsername;
  const username = normalizeUsername(requestedUsername) || currentUsername;
  if (!isValidUsername(username)) {
    return { error: "invalidUsername" };
  }
  if (session.role !== "director" && username === initialDirectorUsername) {
    return { error: "duplicateUsername" };
  }
  if (password && (password.length < 12 || password.length > 256)) {
    return { error: "passwordLength" };
  }
  if (password !== confirmation) {
    return { error: "passwordMismatch" };
  }
  if (username === currentUsername && (!password || password === currentPassword)) {
    return { error: "noChange" };
  }

  const sessionVersion = randomUUID();
  let accountChanged = false;
  try {
    if (!(await allowAuthAttempt("credentials", session._id))) {
      return { error: "attempts" };
    }

    await ensureUsernameIndex();
    const { accounts } = authCollections();
    const filter = { _id: session._id, sessionVersion: session.sessionVersion };
    const account = await accounts.findOne(filter);
    if (!account) {
      return { error: "sessionChanged" };
    }
    if (!(await verifyPassword(currentPassword, account.passwordHash))) {
      return { error: "incorrectPassword" };
    }

    const passwordHash = password && password !== currentPassword
      ? await hashPassword(password)
      : account.passwordHash;
    const result = await accounts.updateOne(filter, {
      $set: { username, passwordHash, sessionVersion },
      $inc: { revision: 1 },
    });
    accountChanged = result.matchedCount === 1;
    if (!accountChanged) {
      return { error: "sessionChanged" };
    }

    await createSession(session._id, sessionVersion);
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) return { error: "duplicateUsername" };
    console.error("Director credential update failed", error instanceof Error ? error.name : "Unknown error");
    if (accountChanged) redirect("/");
    return { error: "saveError" };
  }

  return { saved: true };
}
