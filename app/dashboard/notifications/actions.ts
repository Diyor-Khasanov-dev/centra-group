"use server";

import { activity } from "@/lib/activity";
import { requireDirector } from "@/lib/worker-data";
import { revalidatePath } from "next/cache";

export async function markActivityRead(form: FormData) {
  await requireDirector();
  const through = form.get("through");
  if (typeof through !== "string") return;
  const until = new Date(through);
  if (!Number.isFinite(until.valueOf()) || until > new Date()) return;
  await activity().updateMany({ readAt: { $exists: false }, createdAt: { $lte: until } }, { $set: { readAt: new Date() } });
  revalidatePath("/dashboard/notifications");
}
