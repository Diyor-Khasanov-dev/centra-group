import "server-only";

import type { ClientSession } from "mongodb";
import { getDatabase } from "./database";

type Actor = { fullName?: string; username?: string; role: "accountant" | "supplier" | "warehouseman" | "director" };

export type Activity = {
  area: "finance" | "warehouse";
  change: "activityCreated" | "activityEdited" | "activityDeleted" | "activityImported" | "activityReceived" | "activityReversed" | "activityMinimumRequired";
  title: string;
  actorName?: string;
  actorRole: Actor["role"];
  productId?: string;
  count?: number;
  createdAt: Date;
  readAt?: Date;
};

export function activity() {
  return getDatabase().collection<Activity>("director_activity");
}

export async function recordActivity(actor: Actor, event: Omit<Activity, "createdAt" | "actorName" | "actorRole" | "readAt">, session: ClientSession) {
  await activity().insertOne({
    ...event, actorName: actor.fullName ?? actor.username, actorRole: actor.role, createdAt: new Date(),
  }, { session });
}
