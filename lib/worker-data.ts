import "server-only";

import { notFound, redirect } from "next/navigation";
import { authCollections } from "./database";
import { getSession } from "./session";
import { workerRoles, type WorkerRole } from "./workers";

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
}

export async function listWorkers(page: number, size: number) {
  const { accounts } = authCollections();
  return accounts.find<WorkerRecord>(workerFilter, { projection: workerProjection })
    .sort({ fullName: 1, _id: 1 }).skip((page - 1) * size).limit(size + 1).toArray();
}

export async function findWorker(id: string) {
  const { accounts } = authCollections();
  return accounts.findOne<WorkerRecord>({ _id: id, ...workerFilter }, { projection: workerProjection });
}
