import { getFinanceRate, listFinance, requireAccountant } from "@/lib/finance-data";
import { excelRows, makeWorkbook } from "@/lib/finance-excel";
import { parseFinanceQuery } from "@/lib/finance";
import { getLocale } from "@/lib/locale";
import { messages } from "@/lib/messages";

export async function GET(request: Request) {
  await requireAccountant();
  const locale = await getLocale();
  const params = new URL(request.url).searchParams;
  const template = params.get("template") === "1";
  const query = parseFinanceQuery(Object.fromEntries(params));
  const rate = template ? null : await getFinanceRate();
  const entries = template ? [] : await listFinance({ ...query, page: 1 }, excelRows, locale, rate?.rate ?? null);
  if (entries.length > excelRows) {
    return new Response(messages[locale].excelLimit, { status: 413, headers: { "Cache-Control": "private, no-store" } });
  }

  return new Response(new Uint8Array(await makeWorkbook(entries, locale)), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="dargoh-finance${template ? "-template" : ""}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
