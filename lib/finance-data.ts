import "server-only";

import { Decimal128, type Filter, type Sort } from "mongodb";
import { notFound, redirect } from "next/navigation";
import { getDatabase } from "./database";
import { canManageFinance, type EntryKind, type FinanceQuery, type FinanceSort, type PaymentMethod } from "./finance";
import { getSession } from "./session";

type FinanceRecord = {
  _id: string;
  name: string;
  kind: EntryKind;
  method: PaymentMethod;
  amount: Decimal128;
  date: string;
  revision: number;
  createdAt: Date;
  createdBy: string;
  updatedAt: Date;
  updatedBy: string;
  deletedAt?: Date;
  deletedBy?: string;
};

export type FinanceEntry = Pick<FinanceRecord, "_id" | "name" | "kind" | "method" | "date" | "revision"> & { amount: string };
const projection = { name: 1, kind: 1, method: 1, amount: 1, date: 1, revision: 1 } as const;
const sortOrders: Record<FinanceSort, Sort> = {
  newest: { date: -1, _id: -1 },
  oldest: { date: 1, _id: 1 },
  largest: { amount: -1, date: -1, _id: -1 },
  smallest: { amount: 1, date: -1, _id: -1 },
  name: { name: 1, _id: 1 },
};

export const financeVisible = { deletedAt: { $exists: false } } as const;

export function financeEntries() {
  return getDatabase().collection<FinanceRecord>("finance_entries");
}

export async function requireFinance() {
  const session = await getSession();
  if (!session) redirect("/");
  if (!canManageFinance(session.role)) notFound();
  return session;
}

function toEntry({ _id, name, kind, method, amount, date, revision }: Pick<FinanceRecord, keyof FinanceEntry>): FinanceEntry {
  return { _id, name, kind, method, amount: amount.toString(), date, revision };
}

export async function listFinance(query: FinanceQuery, size: number, locale: string) {
  const filter: Filter<FinanceRecord> = {
    ...financeVisible, ...(query.kind ? { kind: query.kind } : {}), ...(query.method ? { method: query.method } : {}),
  };
  const cursor = financeEntries().find(filter, { projection })
    .sort(sortOrders[query.sort]).skip((query.page - 1) * size).limit(size + 1);
  if (query.sort === "name") cursor.collation({ locale, strength: 2 });
  return (await cursor.toArray()).map(toEntry);
}

export async function findFinance(id: string) {
  const entry = await financeEntries().findOne({ _id: id, ...financeVisible }, { projection });
  return entry ? toEntry(entry) : null;
}

export async function financeTotals() {
  const totals = await financeEntries().aggregate<{ _id: { kind: EntryKind; method: PaymentMethod }; total: Decimal128 }>([
    { $match: financeVisible },
    { $group: { _id: { kind: "$kind", method: "$method" }, total: { $sum: "$amount" } } },
  ]).toArray();

  const result = { cash: { income: BigInt(0), expense: BigInt(0) }, transfer: { income: BigInt(0), expense: BigInt(0) } };
  for (const { _id, total } of totals) result[_id.method][_id.kind] = BigInt(total.toString());
  return result;
}
