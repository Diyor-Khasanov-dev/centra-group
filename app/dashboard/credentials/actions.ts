"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { allowAuthAttempt } from "@/lib/auth-attempts";
import { authCollections } from "@/lib/database";
import { hashPassword, initialDirectorUsername, isValidUsername, normalizeUsername, verifyPassword } from "@/lib/director.mjs";
import { createSession, getDirectorSession } from "@/lib/session";

type CredentialsState = { error?: string; savedUsername?: string };

export async function updateCredentials(
  _previous: CredentialsState,
  form: FormData,
): Promise<CredentialsState> {
  const session = await getDirectorSession();
  if (!session) redirect("/");

  const currentPassword = form.get("currentPassword");
  const requestedUsername = form.get("username");
  const password = form.get("password");
  const confirmation = form.get("confirmation");

  if (typeof currentPassword !== "string" || !currentPassword || currentPassword.length > 256 ||
      typeof requestedUsername !== "string" || typeof password !== "string" ||
      typeof confirmation !== "string") {
    return { error: "Enter your current password and check the form fields." };
  }

  const currentUsername = session.username ?? initialDirectorUsername;
  const username = normalizeUsername(requestedUsername) || currentUsername;
  if (!isValidUsername(username)) {
    return { error: "Use 3–64 letters, numbers, periods, underscores, or hyphens for the username. Start with a letter or number." };
  }
  if (password && (password.length < 12 || password.length > 256)) {
    return { error: "Choose a password between 12 and 256 characters." };
  }
  if (password !== confirmation) {
    return { error: "The new passwords do not match." };
  }
  if (username === currentUsername && (!password || password === currentPassword)) {
    return { error: "Enter a different username or password." };
  }

  const sessionVersion = randomUUID();
  let accountChanged = false;
  try {
    if (!(await allowAuthAttempt("credentials"))) {
      return { error: "Too many attempts. Try again in a few minutes." };
    }

    const { accounts } = authCollections();
    const filter = { _id: session._id, sessionVersion: session.sessionVersion };
    const account = await accounts.findOne(filter);
    if (!account) {
      return { error: "Your session changed. Sign in again to continue." };
    }
    if (!(await verifyPassword(currentPassword, account.passwordHash))) {
      return { error: "The current password is incorrect." };
    }

    const passwordHash = password && password !== currentPassword
      ? await hashPassword(password)
      : account.passwordHash;
    const result = await accounts.updateOne(filter, {
      $set: { username, passwordHash, sessionVersion },
    });
    accountChanged = result.matchedCount === 1;
    if (!accountChanged) {
      return { error: "Your session changed. Sign in again to continue." };
    }

    await createSession(sessionVersion);
  } catch (error) {
    console.error("Director credential update failed", error instanceof Error ? error.name : "Unknown error");
    if (accountChanged) redirect("/");
    return { error: "Credentials couldn’t be updated. Try again later." };
  }

  return { savedUsername: username };
}
