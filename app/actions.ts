"use server";

import { redirect } from "next/navigation";
import { authenticate } from "@/lib/sign-in";
import { createSession } from "@/lib/session";
import { type MessageKey } from "@/lib/messages";

export async function signIn(_previous: MessageKey | "", form: FormData): Promise<MessageKey> {
  try {
    const account = await authenticate(form.get("username"), form.get("password"));
    if (!account) return "invalidLogin";
    await createSession(account._id, account.sessionVersion);
  } catch (error) {
    console.error("Sign-in failed", error instanceof Error ? error.name : "Unknown error");
    return "signInUnavailable";
  }

  redirect("/dashboard");
}
