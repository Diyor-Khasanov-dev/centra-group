export const debtsPath = "/dashboard/debts";
export const debtStatuses = ["debtUnpaid", "debtPartial", "debtSettled", "debtOverpaid"] as const;
export type DebtStatus = typeof debtStatuses[number];
export type DebtQuery = { page: number; status?: DebtStatus; q: string };

export function parseDebtQuery(values: { page?: unknown; status?: unknown; q?: unknown }): DebtQuery {
  return {
    page: typeof values.page === "string" && /^\d{1,5}$/.test(values.page) ? Math.max(1, Number(values.page)) : 1,
    status: debtStatuses.find((status) => status === values.status),
    q: typeof values.q === "string" ? values.q.trim().slice(0, 80) : "",
  };
}

export function debtUrl(query?: DebtQuery, selection?: string) {
  const params = new URLSearchParams();
  if (query && query.page > 1) params.set("page", String(query.page));
  if (query?.status) params.set("status", query.status);
  if (query?.q) params.set("q", query.q);
  if (selection) params.set("debt", selection);
  return params.size ? `${debtsPath}?${params}` : debtsPath;
}

export function debtAmounts(amount: bigint, paid: bigint) {
  const delta = amount - paid;
  const zero = BigInt(0);
  return {
    outstanding: delta > zero ? delta : zero,
    overpayment: delta < zero ? -delta : zero,
    status: delta < zero ? "debtOverpaid" : delta === zero ? "debtSettled" : paid === zero ? "debtUnpaid" : "debtPartial",
  } as const;
}
