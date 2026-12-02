"use server";

import { MongoServerError } from "mongodb";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { approvedMutation } from "@/lib/approval-data";
import { parseAmount } from "@/lib/finance";
import type { MessageKey } from "@/lib/messages";
import { parseQuantity, units } from "@/lib/quantity";
import { getRecipient, nextSupplyNumber, requireSupplier, requireSupplyAccess, supplyExpenses } from "@/lib/supply-data";
import { supplyPath, supplyUrl } from "@/lib/supply";
import { isWarehouseId } from "@/lib/warehouse";
import { isEmploymentDate } from "@/lib/workers";

type State = { error?: MessageKey };
const active = { deletedAt: { $exists: false } };

function text(form: FormData, field: string) {
  const value = form.get(field);
  return typeof value === "string" ? value.trim() : "";
}

function submittedRevision(form: FormData) {
  const revision = text(form, "revision");
  return /^\d{1,12}$/.test(revision) ? Number(revision) : null;
}

function complete(form: FormData): never {
  revalidatePath(supplyPath);
  const page = text(form, "page");
  redirect(supplyUrl(/^\d{1,5}$/.test(page) ? Math.max(1, Number(page)) : 1));
}

export async function saveSupply(_previous: State, form: FormData): Promise<State> {
  const actor = await requireSupplier();
  const _id = text(form, "id");
  const editing = form.has("revision");
  const revision = submittedRevision(form);
  const date = text(form, "date");
  const product = text(form, "product").replace(/\s+/gu, " ");
  const from = text(form, "from").replace(/\s+/gu, " ");
  const recipientId = text(form, "recipient");
  const unit = units.find((value) => value === form.get("unit"));
  const quantity = unit ? parseQuantity(text(form, "quantity"), unit) : null;
  const price = parseAmount(text(form, "price"));
  if (!isWarehouseId(_id) || (editing && revision === null) || !isWarehouseId(recipientId) || !isEmploymentDate(date) ||
    !product || product.length > 120 || !from || from.length > 120 || !unit || quantity === null || price === null) return { error: "checkFields" };

  try {
    const recipient = await getRecipient(recipientId);
    if (!recipient?.fullName) return { error: "warehouseRecipientUnavailable" };

    const records = supplyExpenses();
    const now = new Date();
    const fields = { date, product, from, recipientId, recipientName: recipient.fullName, unit, quantity, price: price.toString() };
    if (revision !== null) {
      const error = await approvedMutation(actor._id, { scope: "supply", id: _id, revision, operation: "edit" }, async (session) => {
        const result = await records.updateOne({ _id, revision, supplierId: actor._id, ...active }, {
          $set: { ...fields, updatedAt: now }, $unset: { verifiedAt: "" }, $inc: { revision: 1 },
        }, { session });
        if (!result.matchedCount) return "approvalStale";
      });
      if (error) return { error };
    } else if (!await records.findOne({ _id, supplierId: actor._id, revision: 0, ...fields, ...active }, { projection: { _id: 1 } })) {
      await records.insertOne({
        ...fields, _id, number: await nextSupplyNumber(), supplierId: actor._id,
        revision: 0, createdAt: now, updatedAt: now,
      }).catch(async (error: unknown) => {
        if (!(error instanceof MongoServerError) || error.code !== 11000 ||
            !await records.findOne({ _id, supplierId: actor._id, revision: 0, ...fields, ...active }, { projection: { _id: 1 } })) throw error;
      });
    }
  } catch (error) {
    console.error("Supply expense save failed", error instanceof Error ? error.name : "Unknown error");
    return { error: "saveError" };
  }
  complete(form);
}

export async function deleteSupply(_previous: State, form: FormData): Promise<State> {
  const actor = await requireSupplier();
  const _id = text(form, "id");
  const revision = submittedRevision(form);
  if (!isWarehouseId(_id) || revision === null) return { error: "checkFields" };
  try {
    const error = await approvedMutation(actor._id, { scope: "supply", id: _id, revision, operation: "delete" }, async (session) => {
      const result = await supplyExpenses().updateOne({ _id, revision, supplierId: actor._id, ...active }, {
        $set: { deletedAt: new Date(), updatedAt: new Date() }, $inc: { revision: 1 },
      }, { session });
      if (!result.matchedCount) return "approvalStale";
    });
    if (error) return { error };
  } catch (error) {
    console.error("Supply expense deletion failed", error instanceof Error ? error.name : "Unknown error");
    return { error: "saveError" };
  }
  complete(form);
}

export async function verifySupply(_previous: State, form: FormData): Promise<State> {
  const actor = await requireSupplyAccess();
  const _id = text(form, "id");
  const revision = submittedRevision(form);
  if (actor.role !== "warehouseman" || !isWarehouseId(_id) || revision === null) return { error: "checkFields" };

  try {
    const now = new Date();
    const updated = await supplyExpenses().updateOne({
      _id, revision, recipientId: actor._id, verifiedAt: { $exists: false }, ...active,
    }, { $set: { verifiedAt: now, updatedAt: now }, $inc: { revision: 1 } });
    if (!updated.matchedCount) return { error: "approvalStale" };
  } catch (error) {
    console.error("Supply verification failed", error instanceof Error ? error.name : "Unknown error");
    return { error: "saveError" };
  }
  complete(form);
}
