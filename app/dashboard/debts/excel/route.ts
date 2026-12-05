import { findDebts } from "@/lib/debt-data";
import { debtAmounts, parseDebtQuery } from "@/lib/debts";
import { requireFinance } from "@/lib/finance-data";
import { excelMoney } from "@/lib/finance-excel";
import { getLocale } from "@/lib/locale";
import { messages } from "@/lib/messages";
import { tableWorkbook, workbookRows } from "@/lib/table-export";

export async function GET(request: Request) {
  await requireFinance();
  const t = messages[await getLocale()];
  const query = parseDebtQuery(Object.fromEntries(new URL(request.url).searchParams));
  return tableWorkbook(request, "dargoh-debts", t.debts, [
    { header: t.creditor, width: 28 }, { header: t.debtPurpose, width: 35 }, { header: t.date, width: 14 },
    ...[t.debtAmount, t.debtPaid, t.debtOutstanding, t.debtExcess].map((header) => ({
      header: `${header} (UZS)`, width: 23, style: { numFmt: "#,##0.00" },
    })),
    { header: t.status, width: 20 },
  ], workbookRows(findDebts(query), (entry) => {
    const amount = BigInt(entry.amount.toString());
    const paid = BigInt(entry.paid.toString());
    const { outstanding, overpayment, status } = debtAmounts(amount, paid);
    return [entry.creditor, entry.purpose, entry.date, excelMoney(amount), excelMoney(paid),
      excelMoney(outstanding), excelMoney(overpayment), t[status]];
  }));
}
