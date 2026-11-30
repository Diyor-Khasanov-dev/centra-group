export const workerRoles = ["accountant", "supplier", "warehouseman"] as const;
export type WorkerRole = typeof workerRoles[number];
export type Role = "director" | WorkerRole;

export function isWorkerRole(value: unknown): value is WorkerRole {
  return workerRoles.some((role) => role === value);
}

export function employmentToday() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tashkent" }).format(new Date());
}

export function isEmploymentDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < "1900-01-01") return false;
  const date = new Date(value);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

export function workerStatus(
  worker: { blocked?: boolean; startDate?: string; endDate?: string | null },
  today = employmentToday(),
) {
  if (worker.blocked) return "blocked";
  if (!worker.startDate || worker.startDate > today) return "scheduled";
  if (worker.endDate && worker.endDate < today) return "ended";
  return "active";
}

export function parseWorkerPage(value: unknown) {
  return typeof value === "string" && /^\d{1,5}$/.test(value) ? Math.max(1, Number(value)) : 1;
}

export function workerListUrl(page = 1, worker?: string) {
  const params = new URLSearchParams();
  if (page !== 1) params.set("page", String(page));
  if (worker) params.set("worker", worker);
  return `/dashboard/workers${params.size ? `?${params}` : ""}`;
}
