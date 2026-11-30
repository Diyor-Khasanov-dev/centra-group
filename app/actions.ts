"use server";

import { redirect } from "next/navigation";
import { authCollections } from "@/lib/database";
import { directorAccountId, initialDirectorUsername, isValidUsername, normalizeUsername, verifyPassword } from "@/lib/director.mjs";
import { allowAuthAttempt } from "@/lib/auth-attempts";
import { createSession } from "@/lib/session";

const invalidCredentials = "The username or password is incorrect.";

export async function signIn(_previous: string, form: FormData): Promise<string> {
  const username = form.get("username");
  const password = form.get("password");
  if (
    typeof username !== "string" ||
    !isValidUsername(normalizeUsername(username)) ||
    typeof password !== "string" ||
    password.length === 0 ||
    password.length > 256
  ) {
    return invalidCredentials;
  }

  try {
    const { accounts } = authCollections();
    const account = await accounts.findOne({ _id: directorAccountId });
    if (!account || (account.username ?? initialDirectorUsername) !== normalizeUsername(username)) {
      return invalidCredentials;
    }

    if (!(await allowAuthAttempt("signin"))) {
      return "Too many sign-in attempts. Try again in a few minutes.";
    }

    if (!(await verifyPassword(password, account.passwordHash))) {
      return invalidCredentials;
    }

    await createSession(account.sessionVersion);
  } catch (error) {
    console.error("Director sign-in failed", error instanceof Error ? error.name : "Unknown error");
    return "Sign-in is temporarily unavailable. Try again later.";
  }

  redirect("/dashboard");
}
