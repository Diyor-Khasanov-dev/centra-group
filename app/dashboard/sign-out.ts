"use server";

import { redirect } from "next/navigation";
import { endSession } from "@/lib/session";

export async function signOut(): Promise<"signOutError"> {
  try {
    await endSession();
  } catch (error) {
    console.error("Sign-out failed", error instanceof Error ? error.name : "Unknown error");
    return "signOutError";
  }

  redirect("/");
}
