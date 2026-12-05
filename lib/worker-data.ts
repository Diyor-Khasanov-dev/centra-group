import "server-only";

import type { Filter, Sort } from "mongodb";
import { notFound, redirect } from "next/navigation";
import { authCollections, type Account } from "./database";
import { getSession } from "./session";
import { employmentToday, workerRoles, type WorkerQuery, type WorkerRole } from "./workers";

export const workerFilter = { role: { $in: [...workerRoles] } };
const workerProjection = { fullName: 1, username: 1, role: 1, startDate: 1, endDate: 1, blocked: 1, revision: 1 } as const;

export type WorkerRecord = {
  _id: string;
  fullName: string;
  username: string;
  role: WorkerRole;
  startDate: string;
  endDate: string | null;
  blocked: boolean;
  revision: number;
};

export async function requireDirector() {
  const session = await getSession();
  if (!session) redirect("/");
  if (session.role !== "director") notFound();
  return session;
}

export function findWorkers(query: WorkerQuery) {
  const { accounts } = authCollections();
  const filters: Filter<Account>[] = [query.role ? { role: query.role } : workerFilter];

  if (query.q) {
    const literal = new RegExp(query.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filters.push({ $or: [{ fullName: literal }, { username: literal }] });
  }

  if (query.status === "blocked") {
    filters.push({ blocked: true });
  } else if (query.status) {
    const today = employmentToday();
    filters.push({ blocked: { $ne: true } });
    if (query.status === "scheduled") {
      filters.push({ $or: [{ startDate: { $gt: today } }, { startDate: { $exists: false } }] });
    } else {
      filters.push({ startDate: { $lte: today } });
      filters.push(query.status === "ended"
        ? { endDate: { $lt: today } }
        : { $or: [{ endDate: null }, { endDate: { $gte: today } }] });
    }
  }

  const sort: Sort = query.order === "newest" ? { startDate: -1, _id: 1 } : { fullName: query.order === "nameDescending" ? -1 : 1, _id: 1 };
  return accounts.find<WorkerRecord>({ $and: filters }, { projection: workerProjection })
    .sort(sort);
}

export function listWorkers(query: WorkerQuery, size: number) {
  return findWorkers(query).skip((query.page - 1) * size).limit(size + 1).toArray();
}

export async function findWorker(id: string) {
  const { accounts } = authCollections();
  return accounts.findOne<WorkerRecord>({ _id: id, ...workerFilter }, { projection: workerProjection });
}
