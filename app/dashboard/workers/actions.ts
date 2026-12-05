"use server";

import { randomUUID } from "node:crypto";
import { MongoServerError } from "mongodb";
import { revalidatePath } from "next/cache";
import { completeMutation } from "@/lib/mutation-result";
import { ensureUsernameIndex } from "@/lib/account-index";
import { authCollections } from "@/lib/database";
import { hashPassword, initialDirectorUsername, isValidUsername, normalizeUsername } from "@/lib/director.mjs";
import { type MessageKey } from "@/lib/messages";
import { isEmploymentDate, isWorkerId, isWorkerRole, parseWorkerQuery, workerListUrl } from "@/lib/workers";
import { requireDirector, workerFilter } from "@/lib/worker-data";

const listUrl = workerListUrl();
type Result = { error?: MessageKey };

function field(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}

function returnQuery(form: FormData) {
  return parseWorkerQuery({
    page: form.get("page"), q: form.get("q"), role: form.get("filterRole"), status: form.get("status"), order: form.get("order"),
  });
}

function workerTarget(form: FormData) {
  const id = field(form, "id");
  const rawRevision = field(form, "revision");
  const revision = Number(rawRevision);
  if (!isWorkerId(id) || !/^\d+$/.test(rawRevision) || !Number.isSafeInteger(revision)) return null;
  // Older provisioned workers may have no revision. The first update initializes it.
  return revision === 0
    ? { _id: id, ...workerFilter, $or: [{ revision: 0 }, { revision: { $exists: false } }] }
    : { _id: id, revision, ...workerFilter };
}

export async function saveWorker(_previous: Result, form: FormData): Promise<Result> {
  await requireDirector();
  const editing = form.has("id");
  const target = editing ? workerTarget(form) : null;
  if (editing && !target) return { error: "checkFields" };

  const fullName = field(form, "fullName").trim().replace(/\s+/gu, " ");
  const username = normalizeUsername(field(form, "username"));
  const password = field(form, "password");
  const role = field(form, "role");
  const startDate = field(form, "startDate");
  const endDate = form.get("ongoing") === "on" ? null : field(form, "endDate");

  if (fullName.length < 2 || fullName.length > 120) return { error: "invalidName" };
  if (!isValidUsername(username)) return { error: "invalidUsername" };
  if (username === initialDirectorUsername) return { error: "duplicateUsername" };
  if ((!editing || password) && (password.length < 12 || password.length > 256)) {
    return { error: "passwordLength" };
  }
  if (!isWorkerRole(role)) return { error: "checkFields" };
  if (!isEmploymentDate(startDate) || (endDate !== null && (!isEmploymentDate(endDate) || endDate < startDate))) {
    return { error: "invalidDates" };
  }

  try {
    await ensureUsernameIndex();
    const { accounts } = authCollections();
    const profile = { fullName, username, role, startDate, endDate };
    if (target) {
      const current = await accounts.findOne(target, { projection: { username: 1, role: 1, startDate: 1, endDate: 1 } });
      if (!current) return { error: "workerChanged" };
      const accessChanged = password || current.username !== username || current.role !== role ||
        current.startDate !== startDate || (current.endDate ?? null) !== endDate;
      const result = await accounts.updateOne(target, {
        $set: {
          ...profile,
          ...(password ? { passwordHash: await hashPassword(password) } : {}),
          ...(accessChanged ? { sessionVersion: randomUUID() } : {}),
        },
        $inc: { revision: 1 },
      });
      if (!result.matchedCount) return { error: "workerChanged" };
    } else {
      await accounts.insertOne({
        _id: randomUUID(), ...profile, blocked: false, revision: 0,
        passwordHash: await hashPassword(password), sessionVersion: randomUUID(),
      });
    }
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) return { error: "duplicateUsername" };
    console.error("Worker save failed", error instanceof Error ? error.name : "Unknown error");
    return { error: "saveError" };
  }

  revalidatePath(listUrl);
  completeMutation(workerListUrl(returnQuery(form)));
}

export async function manageWorker(_previous: Result, form: FormData): Promise<Result> {
  await requireDirector();
  const target = workerTarget(form);
  const operation = field(form, "operation");
  if (!target || !["block", "unblock", "delete"].includes(operation)) return { error: "checkFields" };

  try {
    const { accounts } = authCollections();
    if (operation === "delete") {
      if (!(await accounts.deleteOne(target)).deletedCount) return { error: "workerChanged" };
    } else {
      const result = await accounts.updateOne(target, {
        $set: { blocked: operation === "block", sessionVersion: randomUUID() },
        $inc: { revision: 1 },
      });
      if (!result.matchedCount) return { error: "workerChanged" };
    }
  } catch (error) {
    console.error("Worker access update failed", error instanceof Error ? error.name : "Unknown error");
    return { error: "saveError" };
  }

  revalidatePath(listUrl);
  completeMutation(workerListUrl(returnQuery(form), operation === "delete" ? undefined : target._id));
}
