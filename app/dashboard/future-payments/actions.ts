"use server";

import { Decimal128, MongoServerError } from "mongodb";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { activePayments, futurePayments } from "@/lib/future-payment-data";
import { futurePaymentsPath, parsePaymentQuery, paymentUrl, type PaymentQuery } from "@/lib/future-payments";
import { parseAmount } from "@/lib/finance";
import { requireAccountant } from "@/lib/finance-data";
import type { MessageKey } from "@/lib/messages";
import { isWarehouseId } from "@/lib/warehouse";
import { employmentToday, isEmploymentDate } from "@/lib/workers";

type State = { error?: MessageKey };

function text(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === "string" ? value.trim().replace(/\s+/gu, " ") : "";
}

function complete(query: PaymentQuery, id?: string): never {
  revalidatePath(futurePaymentsPath);
  revalidatePath("/dashboard/notifications");
  redirect(paymentUrl(parsePaymentQuery({ ...query, page: String(query.page) }), id));
}

export async function saveFuturePayment(query: PaymentQuery, _previous: State, form: FormData): Promise<State> {
  const actor = await requireAccountant();
  const id = text(form, "id");
  const rawRevision = text(form, "revision");
  const editing = form.has("revision");
  const purpose = text(form, "purpose");
  const payee = text(form, "payee");
  const category = text(form, "category");
  const dueDate = text(form, "dueDate");
  const amount = parseAmount(text(form, "amount"));
  if (!isWarehouseId(id) || (editing && !/^\d{1,12}$/.test(rawRevision)) || !isEmploymentDate(dueDate) ||
      !purpose || purpose.length > 120 || !payee || payee.length > 120 || !category || category.length > 80) return { error: "checkFields" };
  if (amount === null) return { error: "invalidAmount" };

  const fields = { purpose, payee, category, dueDate, amount: Decimal128.fromString(amount.toString()) };
  const identity = { _id: id, owner: actor._id, ...activePayments };
  const now = new Date();
  try {
    if (editing) {
      const update = await futurePayments().updateOne({ ...identity, revision: Number(rawRevision) }, {
        $set: { ...fields, updatedAt: now }, $inc: { revision: 1 },
      });
      if (!update.matchedCount) return { error: "paymentChanged" };
    } else {
      await futurePayments().insertOne({ _id: id, ...fields, owner: actor._id, revision: 0, createdAt: now, updatedAt: now });
    }
  } catch (error) {
    if (!editing && error instanceof MongoServerError && error.code === 11000) {
      if (!await futurePayments().findOne({ ...identity, ...fields, revision: 0 })) return { error: "paymentChanged" };
    } else {
      console.error("Future payment save failed", error instanceof Error ? error.name : "Unknown error");
      return { error: "saveError" };
    }
  }
  complete(query, id);
}

export async function manageFuturePayment(query: PaymentQuery, operation: "register" | "delete", _previous: State, form: FormData): Promise<State> {
  const actor = await requireAccountant();
  const id = text(form, "id");
  const revision = text(form, "revision");
  if (!isWarehouseId(id) || !/^\d{1,12}$/.test(revision) || !["register", "delete"].includes(operation)) return { error: "checkFields" };

  const registeredDate = text(form, "registeredDate");
  if (operation === "register" && (!isEmploymentDate(registeredDate) || registeredDate > employmentToday())) return { error: "checkFields" };
  const now = new Date();
  try {
    const result = await futurePayments().updateOne({
      _id: id, owner: actor._id, revision: Number(revision), ...activePayments,
      ...(operation === "register" ? { registeredDate: { $exists: false } } : {}),
    }, { $set: { updatedAt: now, ...(operation === "delete" ? { deletedAt: now } : { registeredDate }) }, $inc: { revision: 1 } });
    if (!result.matchedCount) return { error: "paymentChanged" };
  } catch (error) {
    console.error("Future payment update failed", error instanceof Error ? error.name : "Unknown error");
    return { error: "saveError" };
  }
  complete(query, operation === "register" ? id : undefined);
}
