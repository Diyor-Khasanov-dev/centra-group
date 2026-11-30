import "server-only";

import { MongoServerError } from "mongodb";
import { authCollections } from "./database";

const windowDuration = 10 * 60 * 1000;
const maxAttempts = 10;

export async function allowAuthAttempt(scope: "signin" | "credentials") {
  const { loginWindows } = authCollections();
  const windowStart = Math.floor(Date.now() / windowDuration) * windowDuration;
  const filter = { _id: scope === "signin" ? windowStart : `credentials:${windowStart}` };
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

  return Boolean(window && window.attempts <= maxAttempts);
}
