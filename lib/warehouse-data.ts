import "server-only";

import { notFound, redirect } from "next/navigation";
import type { Unit } from "./quantity";
import { getDatabase } from "./database";
import { getSession } from "./session";
import { canViewWarehouse, type Movement, type MovementKind, type Product, type ProductSummary } from "./warehouse";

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
    projection: { name: 1, unit: 1, threshold: 1, quantity: 1 },
  }).toArray();
}

export function sortProducts(products: ProductSummary[], locale: string) {
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
  return products.sort((a, b) => collator.compare(a.name, b.name) || a._id.localeCompare(b._id));
}

type ProductDetails = ProductSummary & {
  revision: number;
  movements: Array<Pick<Movement, "id" | "kind" | "quantity" | "createdAt" | "supplyId" | "destination" | "entered">>;
};

export function getProduct(id: string) {
  return warehouseProducts().findOne<ProductDetails>({ _id: id }, {
    projection: {
      name: 1, unit: 1, revision: 1, threshold: 1, quantity: 1,
      "movements.id": 1, "movements.kind": 1, "movements.quantity": 1, "movements.createdAt": 1, "movements.supplyId": 1, "movements.destination": 1, "movements.entered": 1,
    },
  });
}

export function getMovementCounts(start: string, end: string) {
  const range = { $gte: start, $lte: end };
  return warehouseProducts().aggregate<{ _id: { day: string; kind: MovementKind; unit: Unit }; quantity: number }>([
    { $match: { movements: { $elemMatch: { day: range } } } },
    { $unwind: "$movements" },
    { $match: { "movements.day": range } },
    { $group: { _id: { day: "$movements.day", kind: "$movements.kind", unit: { $ifNull: ["$unit", "pieces"] } }, quantity: { $sum: "$movements.quantity" } } },
  ]).toArray();
}

export async function getStockUnits(nameKeys: string[]) {
  const products = await warehouseProducts().find<Pick<Product, "nameKey" | "unit">>({ nameKey: { $in: nameKeys } }, {
    projection: { nameKey: 1, unit: 1 },
  }).toArray();
  return new Map(products.map(({ nameKey, unit }) => [nameKey, unit ?? "pieces"] as const));
}
