import type { Role } from "./workers";

export const entryKinds = ["income", "expense"] as const;
export const paymentMethods = ["cash", "transfer"] as const;
export const financeSorts = ["newest", "oldest", "largest", "smallest", "name"] as const;
export type EntryKind = typeof entryKinds[number];
export type PaymentMethod = typeof paymentMethods[number];
export type FinanceSort = typeof financeSorts[number];

export type FinanceQuery = { page: number; sort: FinanceSort; kind?: EntryKind; method?: PaymentMethod };

export function canManageFinance(role: Role) {
  return role === "director" || role === "accountant";
}

export function parseFinanceQuery(values: { page?: unknown; sort?: unknown; kind?: unknown; method?: unknown }): FinanceQuery {
  return {
    page: typeof values.page === "string" && /^\d{1,5}$/.test(values.page) ? Math.max(1, Number(values.page)) : 1,
    sort: financeSorts.find((value) => value === values.sort) ?? "newest",
    kind: entryKinds.find((value) => value === values.kind),
    method: paymentMethods.find((value) => value === values.method),
  };
}

export const financePath = "/dashboard/finance";

export function financeUrl(query?: FinanceQuery, entry?: string) {
  const params = new URLSearchParams();
  if (query && query.page !== 1) params.set("page", String(query.page));
  if (query && query.sort !== "newest") params.set("sort", query.sort);
  if (query?.kind) params.set("kind", query.kind);
  if (query?.method) params.set("method", query.method);
  if (entry) params.set("entry", entry);
  return params.size ? `${financePath}?${params}` : financePath;
}

export function parseAmount(value: string) {
  const match = /^(\d{1,12})(?:[.,](\d{1,2}))?$/.exec(value.trim());
  if (!match) return null;

  const minorUnits = BigInt(match[1]) * BigInt(100) + BigInt((match[2] ?? "").padEnd(2, "0"));
  return minorUnits > BigInt(0) ? minorUnits : null;
}

export function amountField(minorUnits: string) {
  const value = BigInt(minorUnits);
  return `${value / BigInt(100)}.${(value % BigInt(100)).toString().padStart(2, "0")}`;
}
