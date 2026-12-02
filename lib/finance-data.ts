import "server-only";

import { Decimal128, type Filter, type Sort } from "mongodb";
import { notFound, redirect } from "next/navigation";
import { getDatabase } from "./database";
import { canViewFinance, rateScale, type Currency, type EntryKind, type FinanceQuery, type FinanceSort, type PaymentMethod } from "./finance";
import { getSession } from "./session";

type FinanceRecord = {
  _id: string;
  name: string;
  kind: EntryKind;
  method: PaymentMethod;
  amount: Decimal128;
  currency?: Currency;
  counterparty?: string;
  usdtRate?: number | null;
  date: string;
  revision: number;
  createdAt: Date;
  createdBy: string;
  updatedAt: Date;
  updatedBy: string;
  deletedAt?: Date;
  deletedBy?: string;
};

export type FinanceEntry = Pick<FinanceRecord, "_id" | "name" | "kind" | "method" | "date" | "revision" | "counterparty" | "usdtRate"> & { amount: string; currency: Currency };
const projection = { name: 1, kind: 1, method: 1, amount: 1, currency: 1, counterparty: 1, usdtRate: 1, date: 1, revision: 1 } as const;
const sortOrders: Record<FinanceSort, Sort> = {
  newest: { date: -1, _id: -1 },
  oldest: { date: 1, _id: 1 },
  largest: { amount: -1, date: -1, _id: -1 },
  smallest: { amount: 1, currency: 1, counterparty: 1, usdtRate: 1, date: -1, _id: -1 },
  name: { name: 1, _id: 1 },
};

export const financeVisible = { deletedAt: { $exists: false } } as const;

export function financeEntries() {
  return getDatabase().collection<FinanceRecord>("finance_entries");
}

export async function requireFinance() {
  const session = await getSession();
  if (!session) redirect("/");
  if (!canViewFinance(session.role)) notFound();
  return session;
}

function toEntry({ _id, name, kind, method, amount, currency, counterparty, usdtRate, date, revision }: Pick<FinanceRecord, keyof FinanceEntry>): FinanceEntry {
  return { _id, name, kind, method, amount: amount.toString(), currency: currency ?? "UZS", counterparty, usdtRate, date, revision };
}

export function financeRates() {
  return getDatabase().collection<{ _id: "USD_UZS"; rate: number; revision: number; updatedBy: string; updatedAt: Date }>("finance_settings");
}

export function getFinanceRate() {
  return financeRates().findOne({ _id: "USD_UZS" });
}

export async function requireAccountant() {
  const session = await requireFinance();
  if (session.role !== "accountant") notFound();
  return session;
}

function financeFilter(query: FinanceQuery): Filter<FinanceRecord> {
  const date = query.start && !query.end ? query.start : query.start || query.end
    ? { ...(query.start ? { $gte: query.start } : {}), ...(query.end ? { $lte: query.end } : {}) }
    : undefined;
  return {
    ...financeVisible, ...(query.kind ? { kind: query.kind } : {}),
    ...(query.method ? { method: query.method } : {}), ...(date ? { date } : {}),
  };
}

export async function listFinance(query: FinanceQuery, size: number, locale: string, rate: number | null) {
  const filter = financeFilter(query);
  const skip = (query.page - 1) * size;
  if (query.sort === "largest" || query.sort === "smallest") {
    const direction = query.sort === "largest" ? -1 : 1;
    const isUsd = { $eq: ["$currency", "USD"] };
    const sortKey = { $multiply: ["$amount", {
      $switch: {
        branches: [
          { case: { $eq: ["$currency", "USDT"] }, then: "$usdtRate" },
          { case: isUsd, then: rate ?? rateScale },
        ],
        default: rateScale,
      },
    }] };
    const entries = await financeEntries().aggregate<FinanceRecord>([
      { $match: filter },
      { $set: { sortAmount: sortKey, ...(rate === null ? { sortCurrency: { $cond: [isUsd, 1, 0] } } : {}) } },
      { $sort: { ...(rate === null ? { sortCurrency: 1 } : {}), sortAmount: direction, date: -1, _id: -1 } },
      { $skip: skip }, { $limit: size + 1 }, { $project: projection },
    ]).toArray();
    return entries.map(toEntry);
  }
  const cursor = financeEntries().find(filter, { projection }).sort(sortOrders[query.sort]).skip(skip).limit(size + 1);
  if (query.sort === "name") cursor.collation({ locale, strength: 2 });
  return (await cursor.toArray()).map(toEntry);
}

export async function findFinance(id: string) {
  const entry = await financeEntries().findOne({ _id: id, ...financeVisible }, { projection });
  return entry ? toEntry(entry) : null;
}

export async function financeTotals(bounds: { start: string; end: string } | null) {
  const totals = await financeEntries().aggregate<{ _id: { kind: EntryKind; method: PaymentMethod; currency: Currency }; total: Decimal128 }>([
    { $match: { ...financeVisible, ...(bounds ? { date: { $gte: bounds.start, $lt: bounds.end } } : {}) } },
    { $group: { _id: { kind: "$kind", method: "$method", currency: { $ifNull: ["$currency", "UZS"] } }, total: { $sum: { $cond: [{ $eq: ["$currency", "USDT"] }, { $multiply: ["$amount", "$usdtRate"] }, "$amount"] } } } },
  ]).toArray();

  const zero = () => ({ UZS: BigInt(0), USD: BigInt(0), USDT: BigInt(0) });
  const result = { cash: { income: zero(), expense: zero() }, transfer: { income: zero(), expense: zero() } };
  for (const { _id, total } of totals) result[_id.method][_id.kind][_id.currency] = BigInt(total.toString());
  return result;
}
