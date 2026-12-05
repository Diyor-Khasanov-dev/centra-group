import "server-only";

import { redirect } from "next/navigation";
import { apiSession } from "./session";

export class MutationCompleted extends Error {
  constructor(readonly portalPath: string) {
    super("Mutation completed");
  }
}

export function completeMutation(portalPath: string): never {
  if (apiSession.getStore()) throw new MutationCompleted(portalPath);
  redirect(portalPath);
}
