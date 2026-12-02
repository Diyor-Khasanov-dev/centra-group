"use server";

import { approvedMutation } from "@/lib/approval-data";
import { MongoServerError } from "mongodb";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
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
  const id = text(form, "id");
  const name = text(form, "name").trim().replace(/\s+/gu, " ");
  const threshold = fieldInt(text(form, "threshold"), 0, 1_000_000);
  const editing = form.has("revision");
  const target = editing ? productTarget(form) : null;
  if (!isWarehouseId(id) || (editing && !target) || !name || name.length > 120 ||
      threshold === null) return { error: "checkFields" };

  const changes = { name, nameKey: name.normalize("NFKC").toLowerCase(), threshold };
  try {
    await ensureProductIndex();
    const products = warehouseProducts();
    if (target) {
      const error = await approvedMutation(account._id, { scope: "product", id, revision: target.revision, operation: "edit" }, async (dbSession) => {
        const { matchedCount } = await products.updateOne(target, { $set: changes, $inc: { revision: 1 } }, { session: dbSession });
        if (!matchedCount) return "warehouseChanged";
      });
      if (error) return { error };
    } else {
      const result = await products.updateOne({ _id: id }, {
        $setOnInsert: { ...changes, revision: 0, quantity: 0, movements: [] },
      }, { upsert: true });
      if (result.matchedCount && !await products.findOne({ _id: id, ...changes })) return { error: "warehouseChanged" };
    }
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) return { error: "duplicateProduct" };
    console.error("Product save failed", error instanceof Error ? error.name : "Unknown error");
    return { error: "saveError" };
  }

  updateViews();
  redirect(productUrl(id));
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

export async function changeMovement(_previous: State, form: FormData): Promise<State> {
  const session = await requireWarehouseman();
  const target = productTarget(form);
  const movementId = text(form, "movementId");
  const operation = text(form, "operation");
  if (!target || !isWarehouseId(movementId) || !["create", "update", "remove"].includes(operation)) {
    return { error: "checkFields" };
  }
  const kind = movementKinds.find((value) => value === form.get("kind"));
  const quantity = fieldInt(text(form, "quantity"), 1, 1_000_000);
  if (operation !== "remove" && (!kind || quantity === null)) return { error: "checkFields" };

  try {
    const products = warehouseProducts();
    const product = await products.findOne({ _id: target._id });
    if (!product) return { error: "warehouseChanged" };
    const entries = product.movements;
    const position = entries.findIndex((entry) => entry.id === movementId);
    if (operation === "create" && position !== -1) {
      const existing = entries[position];
      if (existing.kind !== kind || existing.quantity !== quantity ||
          existing.createdBy !== session._id) return { error: "warehouseChanged" };
    } else {
      if (product.revision !== target.revision || (operation !== "create" && position < 0)) return { error: "warehouseChanged" };
      if (operation === "remove") {
        entries.splice(position, 1);
      } else if (kind && quantity !== null) {
        const changes = { kind, quantity };
        if (operation === "create") {
          if (entries.length >= 10_000) return { error: "movementLimit" };
          entries.push({ id: movementId, ...changes, day: employmentToday(), createdAt: new Date(), createdBy: session._id });
        } else {
          entries[position] = { ...entries[position], ...changes };
        }
      }
      const onHand = inventoryQuantity(entries);
      if (onHand === null) return { error: "negativeStock" };
      const update = { $set: { movements: entries, quantity: onHand }, $inc: { revision: 1 } };
      if (operation === "create") {
        const result = await products.updateOne(target, update);
        if (!result.matchedCount) return { error: "warehouseChanged" };
      } else {
        const error = await approvedMutation(session._id, {
          scope: "movement", id: movementId, productId: target._id, revision: target.revision,
          operation: operation === "remove" ? "delete" : "edit",
        }, async (dbSession) => {
          const result = await products.updateOne(target, update, { session: dbSession });
          if (!result.matchedCount) return "warehouseChanged";
        });
        if (error) return { error };
      }
    }
  } catch (error) {
    console.error("Stock movement save failed", error instanceof Error ? error.name : "Unknown error");
    return { error: "saveError" };
  }

  updateViews();
  const page = fieldInt(text(form, "page"), 1, 1000) ?? 1;
  redirect(productUrl(target._id, undefined, operation === "create" ? 1 : page));
}
