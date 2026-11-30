import "server-only";

import { authCollections } from "./database";

let index: Promise<string> | undefined;

export function ensureUsernameIndex() {
  index ??= authCollections().accounts.createIndex({ username: 1 }, {
    unique: true,
    partialFilterExpression: { username: { $type: "string" } },
  }).catch((error: unknown) => {
    index = undefined;
    throw error;
  });
  return index;
}
