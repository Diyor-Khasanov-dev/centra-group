"use server";

import { randomUUID } from "node:crypto";
import { MongoServerError } from "mongodb";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ensureUsernameIndex } from "@/lib/account-index";
import { allowAuthAttempt } from "@/lib/auth-attempts";
import { authCollections } from "@/lib/database";
import { hashPassword, initialDirectorUsername, isValidUsername, normalizeUsername, verifyPassword } from "@/lib/director.mjs";
import type { MessageKey } from "@/lib/messages";
import { createSession } from "@/lib/session";
import { requireDirector } from "@/lib/worker-data";

type ProfileState = { error?: MessageKey; saved?: boolean; credentialsChanged?: boolean };

export async function updateProfile(
  revision: number | null,
  _previous: ProfileState,
  form: FormData,
): Promise<ProfileState> {
  const session = await requireDirector();
  const requestedName = form.get("fullName");
  const requestedUsername = form.get("username");
  const currentPassword = form.get("currentPassword");
  const password = form.get("password");
  const confirmation = form.get("confirmation");

  if (typeof requestedName !== "string" || requestedName.length > 120 ||
      typeof requestedUsername !== "string" || typeof currentPassword !== "string" ||
      !currentPassword || currentPassword.length > 256 ||
      typeof password !== "string" || typeof confirmation !== "string") {
    return { error: "checkFields" };
  }

  const fullName = requestedName.trim();
  const currentName = session.fullName ?? "";
  if (!fullName && currentName) return { error: "checkFields" };

  const username = normalizeUsername(requestedUsername);
  if (!isValidUsername(username)) return { error: "invalidUsername" };
  if (password && (password.length < 12 || password.length > 256)) return { error: "passwordLength" };
  if (password !== confirmation) return { error: "passwordMismatch" };
  if (revision !== (session.revision ?? null)) return { error: "profileConflict" };

  const usernameChanged = username !== (session.username ?? initialDirectorUsername);
  const passwordChanged = Boolean(password && password !== currentPassword);
  const credentialsChanged = usernameChanged || passwordChanged;
  const sessionVersion = credentialsChanged ? randomUUID() : session.sessionVersion;
  let saved = false;

  try {
    if (!(await allowAuthAttempt("credentials", session._id))) return { error: "attempts" };

    const { accounts } = authCollections();
    const filter = {
      _id: session._id,
      sessionVersion: session.sessionVersion,
      revision: revision ?? { $exists: false },
    };
    const account = await accounts.findOne(filter, { projection: { passwordHash: 1 } });
    if (!account) return { error: "profileConflict" };
    if (!(await verifyPassword(currentPassword, account.passwordHash))) return { error: "incorrectPassword" };
    if (fullName === currentName && !credentialsChanged) return { error: "noChange" };

    if (usernameChanged) await ensureUsernameIndex();
    const result = await accounts.updateOne(filter, {
      $set: {
        ...(fullName !== currentName && { fullName }),
        ...(usernameChanged && { username }),
        ...(passwordChanged && { passwordHash: await hashPassword(password) }),
        ...(credentialsChanged && { sessionVersion }),
      },
      $inc: { revision: 1 },
    });
    if (result.matchedCount !== 1) return { error: "profileConflict" };
    saved = true;
    if (credentialsChanged) await createSession(session._id, sessionVersion);
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) return { error: "duplicateUsername" };
    console.error("Director profile update failed", error instanceof Error ? error.name : "Unknown error");
    if (saved) redirect("/");
    return { error: "saveError" };
  }

  revalidatePath("/dashboard/settings");
  return { saved: true, credentialsChanged };
}
