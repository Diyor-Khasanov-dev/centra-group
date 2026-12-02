export const units = ["kg", "liter", "pieces"] as const;
export type Unit = typeof units[number];

export function unitScale(unit: Unit) {
  return unit === "pieces" ? 1 : 1000;
}

export function parseQuantity(value: string, unit: Unit, allowZero = false) {
  const match = /^(\d{1,7})(?:[.,](\d{1,3}))?$/.exec(value.trim());
  if (!match || (unit === "pieces" && match[2])) return null;
  const scale = unitScale(unit);
  const number = Number(match[1]) * scale + Number((match[2] ?? "").padEnd(3, "0"));
  return number >= (allowZero ? 0 : 1) && number <= 1_000_000 * scale ? number : null;
}

export function quantityField(value: number, unit: Unit = "pieces") {
  return String(value / unitScale(unit));
}

export function formatQuantity(value: number, unit: Unit, locale: string) {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 3 }).format(value / unitScale(unit));
}
