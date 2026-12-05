import "server-only";

import type { Decimal128, Filter, Sort } from "mongodb";
import { getDatabase } from "./database";
import { financeEntries, financeVisible } from "./finance-data";
import type { DebtQuery, DebtStatus } from "./debts";

export type DebtRecord = {
  _id: string;
  creditor: string;
  purpose: string;
  date: string;
  amount: Decimal128;
  paid: Decimal128;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  revision: number;
  deletedAt?: Date;
};

export const activeDebt = { deletedAt: { $exists: false } } as const;

export function debts() {
  return getDatabase().collection<DebtRecord>("debts");
}

const categoryFilters: Record<DebtStatus, Filter<DebtRecord>> = {
  debtUnpaid: { $expr: { $eq: ["$paid", 0] } },
  debtPartial: { $expr: { $and: [{ $gt: ["$paid", 0] }, { $lt: ["$paid", "$amount"] }] } },
  debtSettled: { $expr: { $eq: ["$paid", "$amount"] } },
  debtOverpaid: { $expr: { $gt: ["$paid", "$amount"] } },
};

export function findDebts(query: DebtQuery) {
  const filter: Filter<DebtRecord> = { ...activeDebt, ...(query.status ? categoryFilters[query.status] : {}) };
  if (query.q) {
    const literal = new RegExp(query.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ creditor: literal }, { purpose: literal }];
  }
  const order: Sort = query.order === "largest" ? { amount: -1, date: -1, _id: -1 }
    : query.order === "oldest" ? { date: 1, _id: 1 } : { date: -1, _id: -1 };
  return debts().find(filter).sort(order);
}

export function listDebts(query: DebtQuery, size: number) {
  return findDebts(query).skip((query.page - 1) * size).limit(size + 1).toArray();
}

export function findDebtPayments(id: string) {
  return financeEntries().find({ debtId: id, ...financeVisible },
    { projection: { amount: 1, date: 1, method: 1 } }).sort({ date: -1, _id: -1 });
}

export function debtPayments(id: string) {
  return findDebtPayments(id).limit(25).toArray();
}
