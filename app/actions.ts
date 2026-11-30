"use server";

import { MongoServerError } from "mongodb";
import { redirect } from "next/navigation";
import { authCollections } from "@/lib/database";
import { directorUsername, verifyPassword } from "@/lib/director.mjs";
import { createSession } from "@/lib/session";

const windowDuration = 10 * 60 * 1000;
const maxAttempts = 10;
const invalidCredentials = "The username or password is incorrect.";

export async function signIn(_previous: string, form: FormData): Promise<string> {
  const username = form.get("username");
  const password = form.get("password");
  if (
    typeof username !== "string" ||
    username.trim().toLowerCase() !== directorUsername ||
    typeof password !== "string" ||
    password.length === 0 ||
    password.length > 256
  ) {
    return invalidCredentials;
  }

  try {
    const { accounts, loginWindows } = authCollections();
    const windowStart = Math.floor(Date.now() / windowDuration) * windowDuration;
    const filter = { _id: windowStart };
    const update = {
      $inc: { attempts: 1 },
      $setOnInsert: { expiresAt: new Date(windowStart + windowDuration) },
    };
    const options = { returnDocument: "after" } as const;
    const window = await loginWindows.findOneAndUpdate(filter, update, {
      ...options,
      upsert: true,
    }).catch((error: unknown) => {
      if (!(error instanceof MongoServerError) || error.code !== 11000) throw error;
      return loginWindows.findOneAndUpdate(filter, update, options);
    });

    if (!window || window.attempts > maxAttempts) {
      return "Too many sign-in attempts. Try again in a few minutes.";
    }

    const account = await accounts.findOne({ _id: directorUsername });
    if (!account || !(await verifyPassword(password, account.passwordHash))) {
      return invalidCredentials;
    }

    await createSession(account.sessionVersion);
  } catch (error) {
    console.error("Director sign-in failed", error instanceof Error ? error.name : "Unknown error");
    return "Sign-in is temporarily unavailable. Try again later.";
  }

  redirect("/dashboard");
}
