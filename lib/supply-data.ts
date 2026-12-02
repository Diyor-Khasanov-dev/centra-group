import "server-only";

import { notFound, redirect } from "next/navigation";
import { authCollections, getDatabase } from "./database";
import { getSession } from "./session";
import { canViewSupply, type SupplyExpense } from "./supply";
import { employmentToday, type Role } from "./workers";

export function supplyExpenses() {
  return getDatabase().collection<SupplyExpense>("supply_expenses");
}

export function visibleSupply(actor: { _id: string; role: Role }) {
  return {
    deletedAt: { $exists: false },
    ...(actor.role === "supplier" ? { supplierId: actor._id } : {}),
    ...(actor.role === "warehouseman" ? { recipientId: actor._id } : {}),
  };
}

export async function requireSupplyAccess() {
  const session = await getSession();
  if (!session) redirect("/");
  if (!canViewSupply(session.role)) notFound();
  return session;
}

export async function requireSupplier() {
  const session = await requireSupplyAccess();
  if (session.role !== "supplier") notFound();
  return session;
}

export async function nextSupplyNumber() {
  const sequence = await getDatabase().collection<{ _id: string; number: number }>("supply_sequences")
    .findOneAndUpdate({ _id: "expenses" }, { $inc: { number: 1 } }, { upsert: true, returnDocument: "after" });
  if (!sequence) throw new Error("Supply expense sequence unavailable");
  return sequence.number;
}

export function availableWarehousemen() {
  const today = employmentToday();
  return { role: "warehouseman" as const, blocked: { $ne: true }, startDate: { $lte: today },
    $or: [{ endDate: null }, { endDate: { $gte: today } }] };
}

export async function getRecipient(id: string) {
  return authCollections().accounts.findOne({ _id: id, ...availableWarehousemen() }, { projection: { fullName: 1 } });
}
