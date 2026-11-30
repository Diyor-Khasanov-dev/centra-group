"use server";

import { redirect } from "next/navigation";
import { endDirectorSession } from "@/lib/session";

export async function signOut(): Promise<string> {
  try {
    await endDirectorSession();
  } catch (error) {
    console.error("Director sign-out failed", error instanceof Error ? error.name : "Unknown error");
    return "Couldn’t sign out. Try again.";
  }

  redirect("/");
}
