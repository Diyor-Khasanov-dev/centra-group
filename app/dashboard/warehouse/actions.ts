"use server";

import { randomUUID } from "node:crypto";
import { approvedMutation } from "@/lib/approval-data";
import { MongoServerError } from "mongodb";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { parseQuantity, units, unitScale } from "@/lib/quantity";
import type { MessageKey } from "@/lib/messages";
import { ensureProductIndex, requireWarehouseman, warehouseProducts } from "@/lib/warehouse-data";
import { inventoryQuantity, isWarehouseId, movementKinds, productUrl, warehousePath } from "@/lib/warehouse";
import { employmentToday } from "@/lib/workers";

type State = { error?: MessageKey };

function text(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

function fieldInt(value: string, min: number, max: number) {
  if (!/^\d{1,10}$/.test(value)) return null;
  const number = Number(value);
  return number >= min && number <= max ? number : null;
}

function productTarget(form: FormData) {
  const id = text(form, "id");
  const revision = fieldInt(text(form, "revision"), 0, 9_999_999_999);
  return isWarehouseId(id) && revision !== null ? { _id: id, revision } : null;
}

function updateViews() {
  revalidatePath(warehousePath, "layout");
  revalidatePath("/dashboard");
}

export async function saveProduct(_previous: State, form: FormData): Promise<State> {
  const account = await requireWarehouseman();
  const target = productTarget(form);
  const name = productName(text(form, "name"));
  if (!target || !name) return { error: "checkFields" };
  try {
    await ensureProductIndex();
    const product = await warehouseProducts().findOne(target, { projection: { unit: 1 } });
    if (!product) return { error: "warehouseChanged" };
    const threshold = parseQuantity(text(form, "threshold"), product.unit ?? "pieces", true);
    if (threshold === null) return { error: "checkFields" };
    const changes = { ...name, threshold };
    const error = await approvedMutation(account._id,
      { scope: "product", id: target._id, revision: target.revision, operation: "edit" }, async (dbSession) => {
        const { matchedCount } = await warehouseProducts().updateOne(target, { $set: changes, $inc: { revision: 1 } }, { session: dbSession });
        if (!matchedCount) return "warehouseChanged";
      });
    if (error) return { error };
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) return { error: "duplicateProduct" };
    console.error("Product save failed", error instanceof Error ? error.name : "Unknown error");
    return { error: "saveError" };
  }

  updateViews();
  redirect(productUrl(target._id));
}

export async function deleteProduct(_previous: State, form: FormData): Promise<State> {
  const account = await requireWarehouseman();
  const target = productTarget(form);
  if (!target) return { error: "checkFields" };

  try {
    const error = await approvedMutation(account._id,
      { scope: "product", id: target._id, revision: target.revision, operation: "delete" }, async (dbSession) => {
        const result = await warehouseProducts().deleteOne({ ...target, movements: { $size: 0 } }, { session: dbSession });
        if (!result.deletedCount) return "warehouseChanged";
      });
    if (error) return { error };
  } catch (error) {
    console.error("Product deletion failed", error instanceof Error ? error.name : "Unknown error");
    return { error: "saveError" };
  }

  updateViews();
  redirect(warehousePath);
}

function productName(value: string) {
  const name = value.trim().replace(/\s+/gu, " ");
  return name && name.length <= 120 ? { name, nameKey: name.normalize("NFKC").toLowerCase() } : null;
}

export async function createMovement(_previous: State, form: FormData): Promise<State> {
  const account = await requireWarehouseman();
  const movementId = text(form, "movementId");
  const name = productName(text(form, "name"));
  const kind = movementKinds.find((value) => value === form.get("kind"));
  const unit = units.find((value) => value === form.get("unit"));
  const quantity = unit ? parseQuantity(text(form, "quantity"), unit) : null;
  if (!isWarehouseId(movementId) || !name || !kind || !unit || quantity === null) return { error: "checkFields" };

  const movement = {
    id: movementId, kind, quantity, day: employmentToday(), createdAt: new Date(), createdBy: account._id,
  };
  let productId: string | undefined;

  try {
    await ensureProductIndex();
    const products = warehouseProducts();
    // Retry competing receipts/issues against the latest quantity. Each write updates the balance and journal together.
    for (let attempt = 0; attempt < 5; attempt++) {
      const product = await products.findOne({ nameKey: name.nameKey }, {
        projection: { quantity: 1, unit: 1, revision: 1, "movements.id": 1, "movements.kind": 1, "movements.quantity": 1, "movements.createdBy": 1 },
      });
      if (!product) {
        if (kind === "issue") return { error: "unknownStockProduct" };
        try {
          const { insertedId } = await products.insertOne({
            _id: randomUUID(), ...name, unit, threshold: 5 * unitScale(unit), quantity, revision: 0, movements: [movement],
          });
          productId = insertedId;
          break;
        } catch (error) {
          if (!(error instanceof MongoServerError) || error.code !== 11000) throw error;
          continue;
        }
      }

      if ((product.unit ?? "pieces") !== unit) return { error: "unitMismatch" };
      const existing = product.movements.find((entry) => entry.id === movementId);
      if (existing) {
        if (existing.kind !== kind || existing.quantity !== quantity || existing.createdBy !== account._id) {
          return { error: "warehouseChanged" };
        }
        productId = product._id;
        break;
      }
      if (product.movements.length >= 10_000) return { error: "movementLimit" };
      if (kind === "issue" && quantity > product.quantity) return { error: "negativeStock" };

      const result = await products.updateOne({ _id: product._id, revision: product.revision }, {
        $push: { movements: movement },
        $inc: { revision: 1, quantity: kind === "receipt" ? quantity : -quantity },
      });
      if (result.matchedCount) {
        productId = product._id;
        break;
      }
    }
  } catch (error) {
    console.error("Stock movement creation failed", error instanceof Error ? error.name : "Unknown error");
    return { error: "saveError" };
  }

  if (!productId) return { error: "warehouseChanged" };
  updateViews();
  redirect(productUrl(productId));
}

export async function changeMovement(_previous: State, form: FormData): Promise<State> {
  const session = await requireWarehouseman();
  const target = productTarget(form);
  const movementId = text(form, "movementId");
  const operation = text(form, "operation");
  if (!target || !isWarehouseId(movementId) || (operation !== "update" && operation !== "remove")) {
    return { error: "checkFields" };
  }
  const kind = movementKinds.find((value) => value === form.get("kind"));
  if (operation === "update" && !kind) return { error: "checkFields" };

  try {
    const products = warehouseProducts();
    const product = await products.findOne(target);
    const position = product?.movements.findIndex((entry) => entry.id === movementId) ?? -1;
    if (!product || position < 0) return { error: "warehouseChanged" };

    const quantity = parseQuantity(text(form, "quantity"), product.unit ?? "pieces");
    if (operation === "update" && quantity === null) return { error: "checkFields" };
    const entries = product.movements;
    if (operation === "remove") entries.splice(position, 1);
    else if (kind && quantity !== null) entries[position] = { ...entries[position], kind, quantity };

    const onHand = inventoryQuantity(entries);
    if (onHand === null) return { error: "negativeStock" };

    const error = await approvedMutation(session._id, {
      scope: "movement", id: movementId, productId: target._id, revision: target.revision,
      operation: operation === "remove" ? "delete" : "edit",
    }, async (dbSession) => {
      const result = await products.updateOne(target, {
        $set: { movements: entries, quantity: onHand }, $inc: { revision: 1 },
      }, { session: dbSession });
      if (!result.matchedCount) return "warehouseChanged";
    });
    if (error) return { error };
  } catch (error) {
    console.error("Stock movement update failed", error instanceof Error ? error.name : "Unknown error");
    return { error: "saveError" };
  }

  updateViews();
  const page = fieldInt(text(form, "page"), 1, 1000) ?? 1;
  redirect(productUrl(target._id, undefined, page));
}
