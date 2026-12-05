export type TableParams = Readonly<Record<string, string | number | undefined | null>>;

export function tableUrl(path: string, values: TableParams) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value && !(key === "page" && value === 1)) params.set(key, String(value));
  }
  return `${path}${params.size ? `?${params}` : ""}`;
}

export function tableOrder<const T extends string>(values: readonly T[], input: unknown) {
  return values.find((value) => value === input);
}

export function tablePage(input: unknown) {
  return typeof input === "string" && /^\d{1,5}$/.test(input) ? Math.max(1, Number(input)) : 1;
}
