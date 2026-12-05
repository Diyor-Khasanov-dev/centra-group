import { exportFinance, getLegacyUsdRate, requireAccountant, requireFinance } from "@/lib/finance-data";
import { financeWorkbook } from "@/lib/finance-excel";
import { parseFinanceQuery } from "@/lib/finance";
import { getLocale } from "@/lib/locale";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const template = params.get("template") === "1";
  if (template) await requireAccountant();
  else await requireFinance();
  const locale = await getLocale();
  const entries = template ? null : exportFinance(parseFinanceQuery(Object.fromEntries(params)), locale, await getLegacyUsdRate());
  return financeWorkbook(request, entries, locale);
}
