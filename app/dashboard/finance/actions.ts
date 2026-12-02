"use server";

import { approvedMutation } from "@/lib/approval-data";
import { Decimal128, MongoServerError } from "mongodb";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { financeEntries, financeRates, financeVisible, requireAccountant } from "@/lib/finance-data";
import { currencies, entryKinds, financePath, financeUrl, parseAmount, parseFinanceQuery, parseRate, paymentMethods } from "@/lib/finance";
import type { MessageKey } from "@/lib/messages";
import { isEmploymentDate } from "@/lib/workers";

type State = { error?: MessageKey };

function text(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}

function returnUrl(form: FormData) {
  return financeUrl(parseFinanceQuery({
    page: form.get("page"), sort: form.get("sort"), kind: form.get("filterKind"), method: form.get("filterMethod"),
    display: form.get("display"), period: form.get("period"), start: form.get("start"), end: form.get("end"),
  }));
}

function target(form: FormData) {
  const id = text(form, "id");
  const revision = text(form, "revision");
  if (!/^[0-9a-f-]{36}$/.test(id) || !/^\d{1,12}$/.test(revision)) return null;
  return { _id: id, revision: Number(revision), ...financeVisible };
}

export async function saveEntry(_previous: State, form: FormData): Promise<State> {
  const session = await requireAccountant();
  const editing = form.has("revision");
  const id = text(form, "id");
  const existing = editing ? target(form) : null;
  if (!/^[0-9a-f-]{36}$/.test(id) || (editing && !existing)) return { error: "checkFields" };

  const name = text(form, "name").trim().replace(/\s+/gu, " ");
  const value = parseAmount(text(form, "amount"));
  const date = text(form, "date");
  const kind = entryKinds.find((item) => item === form.get("kind"));
  const method = paymentMethods.find((item) => item === form.get("method"));
  const currency = currencies.find((item) => item === form.get("currency"));
  const counterparty = text(form, "counterparty").trim().replace(/\s+/gu, " ");
  const usdtRate = currency === "USDT" ? parseRate(text(form, "usdtRate")) : null;
  if (currency === "USDT" && usdtRate === null) return { error: "invalidRate" };
  if (!counterparty || counterparty.length > 120) return { error: "checkFields" };
  if (!value) return { error: "invalidAmount" };
  if (!name || name.length > 120 || !isEmploymentDate(date) || !kind || !method || !currency) return { error: "checkFields" };

  const entries = financeEntries();
  const now = new Date();
  const amount = Decimal128.fromString(value.toString());
  const changes = { name, amount, currency, counterparty, usdtRate, date, kind, method, updatedAt: now, updatedBy: session._id };
  try {
    if (existing) {
      const error = await approvedMutation(session._id, { scope: "finance", id, revision: existing.revision, operation: "edit" }, async (dbSession) => {
        const result = await entries.updateOne(existing, { $set: changes, $inc: { revision: 1 } }, { session: dbSession });
        if (!result.matchedCount) return "financeChanged";
      });
      if (error) return { error };
    } else {
      await entries.insertOne({ _id: id, ...changes, revision: 0, createdAt: now, createdBy: session._id });
    }
  } catch (error) {
    if (!editing && error instanceof MongoServerError && error.code === 11000) {
      const retry = await entries.findOne({ _id: id, revision: 0, createdBy: session._id, name, amount, currency, counterparty, usdtRate, date, kind, method, ...financeVisible });
      if (!retry) return { error: "financeChanged" };
    } else {
      console.error("Finance save failed", error instanceof Error ? error.name : "Unknown error");
      return { error: "saveError" };
    }
  }

  revalidatePath(financePath);
  redirect(returnUrl(form));
}

export async function deleteEntry(_previous: State, form: FormData): Promise<State> {
  const session = await requireAccountant();
  const existing = target(form);
  if (!existing) return { error: "checkFields" };

  try {
    const error = await approvedMutation(session._id,
      { scope: "finance", id: existing._id, revision: existing.revision, operation: "delete" }, async (dbSession) => {
        const result = await financeEntries().updateOne(existing, {
          $set: { deletedAt: new Date(), deletedBy: session._id },
          $inc: { revision: 1 },
        }, { session: dbSession });
        if (!result.matchedCount) return "financeChanged";
      });
    if (error) return { error };
  } catch (error) {
    console.error("Finance removal failed", error instanceof Error ? error.name : "Unknown error");
    return { error: "saveError" };
  }

  revalidatePath(financePath);
  redirect(returnUrl(form));
}

export async function saveRate(_previous: State, form: FormData): Promise<State> {
  const session = await requireAccountant();
  const rate = parseRate(text(form, "rate"));
  const revision = text(form, "rateRevision");
  if (rate === null || (revision !== "" && !/^\d{1,12}$/.test(revision))) return { error: "invalidRate" };

  const changes = { rate, updatedAt: new Date(), updatedBy: session._id };
  try {
    if (revision === "") {
      await financeRates().insertOne({ _id: "USD_UZS", revision: 0, ...changes });
    } else {
      const result = await financeRates().updateOne({ _id: "USD_UZS", revision: Number(revision) },
        { $set: changes, $inc: { revision: 1 } });
      if (!result.matchedCount) return { error: "financeChanged" };
    }
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) return { error: "financeChanged" };
    console.error("Finance rate update failed", error instanceof Error ? error.name : "Unknown error");
    return { error: "saveError" };
  }

  revalidatePath(financePath);
  redirect(returnUrl(form));
}
