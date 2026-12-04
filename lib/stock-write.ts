import "server-only";

import { randomUUID } from "node:crypto";
import { MongoServerError, type ClientSession } from "mongodb";
import { databaseTransaction } from "./database";
import type { MessageKey } from "./messages";
import type { Unit } from "./quantity";
import { inventoryQuantity, type Movement } from "./warehouse";
import { ensureProductIndex, warehouseProducts } from "./warehouse-data";

// Two transactions can both try to create the first receipt for the same product.
export async function stockTransaction<T>(work: (session: ClientSession) => Promise<T>) {
  await ensureProductIndex();
  for (let attempt = 0; ; attempt++) {
    try {
      return await databaseTransaction(work);
    } catch (error) {
      if (attempt >= 4 || !(error instanceof MongoServerError) || error.code !== 11000 || !error.keyPattern?.nameKey) throw error;
    }
  }
}

export async function appendStock(name: { name: string; nameKey: string }, unit: Unit, movement: Movement, session: ClientSession):
  Promise<{ error: MessageKey } | { productId: string; added: boolean; created: boolean; name: string }> {
  const products = warehouseProducts();
  const product = await products.findOne({ nameKey: name.nameKey }, { session });
  if (!product) {
    if (movement.kind === "issue") return { error: "unknownStockProduct" };
    const { insertedId } = await products.insertOne({
      _id: randomUUID(), ...name, unit, quantity: movement.quantity,
      revision: 0, movements: [movement],
    }, { session });
    return { productId: insertedId, added: true, created: true, name: name.name };
  }

  if ((product.unit ?? "pieces") !== unit) return { error: "unitMismatch" };
  const existing = product.movements.find((entry) => entry.id === movement.id);
  if (existing) {
    if (existing.kind !== movement.kind || existing.quantity !== movement.quantity ||
        existing.createdBy !== movement.createdBy || existing.supplyId !== movement.supplyId) {
      return { error: "warehouseChanged" };
    }
    return { productId: product._id, added: false, created: false, name: product.name };
  }
  if (product.movements.length >= 10_000) return { error: "movementLimit" };
  if (movement.kind === "issue" && movement.quantity > product.quantity) return { error: "negativeStock" };

  await products.updateOne({ _id: product._id }, {
    $push: { movements: movement },
    $inc: { revision: 1, quantity: movement.kind === "receipt" ? movement.quantity : -movement.quantity },
  }, { session });
  return { productId: product._id, added: true, created: false, name: product.name };
}

export async function removeSupplyStock(productId: string, supplyId: string, session: ClientSession) {
  const products = warehouseProducts();
  const product = await products.findOne({ _id: productId, "movements.supplyId": supplyId }, { session });
  if (!product) return { error: "warehouseChanged" as const };
  const movements = product.movements.filter((entry) => entry.supplyId !== supplyId);
  const quantity = inventoryQuantity(movements);
  if (quantity === null) return { error: "negativeStock" as const };
  await products.updateOne({ _id: productId }, {
    $set: { movements, quantity }, $inc: { revision: 1 },
  }, { session });
  return { name: product.name };
}
