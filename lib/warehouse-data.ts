import "server-only";

import { notFound, redirect } from "next/navigation";
import { getDatabase } from "./database";
import { getSession } from "./session";
import { canViewWarehouse, type MovementKind, type Product, type ProductSummary } from "./warehouse";

export async function requireWarehouseAccess() {
  const session = await getSession();
  if (!session) redirect("/");
  if (!canViewWarehouse(session.role)) notFound();
  return session;
}

export async function requireWarehouseman() {
  const session = await requireWarehouseAccess();
  if (session.role !== "warehouseman") notFound();
  return session;
}

export function warehouseProducts() {
  return getDatabase().collection<Product>("warehouse_products");
}

let index: Promise<string> | undefined;
export function ensureProductIndex() {
  index ??= warehouseProducts().createIndex({ nameKey: 1 }, { unique: true }).catch((error: unknown) => {
    index = undefined;
    throw error;
  });
  return index;
}

export function getProducts() {
  return warehouseProducts().find<ProductSummary>({}, {
    projection: { name: 1, category: 1, threshold: 1, quantity: 1, value: 1 },
  }).toArray();
}

export function getMovementCounts(start: string, end: string) {
  const range = { $gte: start, $lte: end };
  return warehouseProducts().aggregate<{ _id: { day: string; kind: MovementKind }; quantity: number }>([
    { $match: { movements: { $elemMatch: { day: range } } } },
    { $unwind: "$movements" },
    { $match: { "movements.day": range } },
    { $group: { _id: { day: "$movements.day", kind: "$movements.kind" }, quantity: { $sum: "$movements.quantity" } } },
  ]).toArray();
}
