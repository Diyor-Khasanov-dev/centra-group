import ExcelJS from "exceljs";
import { listDebts } from "@/lib/debt-data";
import { debtAmounts, parseDebtQuery } from "@/lib/debts";
import { requireAccountant } from "@/lib/finance-data";
import { excelMoney, excelRows } from "@/lib/finance-excel";
import { getLocale } from "@/lib/locale";
import { messages } from "@/lib/messages";

export async function GET(request: Request) {
  await requireAccountant();
  const locale = await getLocale();
  const t = messages[locale];
  const query = parseDebtQuery(Object.fromEntries(new URL(request.url).searchParams));
  const entries = await listDebts({ ...query, page: 1 }, excelRows);
  if (entries.length > excelRows) {
    return new Response(t.debtExportLimit, { status: 413, headers: { "Cache-Control": "private, no-store" } });
  }

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(t.debts);
  sheet.columns = [
    { header: t.creditor, width: 28 }, { header: t.debtPurpose, width: 35 }, { header: t.date, width: 14 },
    ...[t.debtAmount, t.debtPaid, t.debtOutstanding, t.debtExcess].map((header) => ({
      header: `${header} (UZS)`, width: 23, style: { numFmt: "#,##0.00" },
    })),
    { header: t.status, width: 20 },
  ];
  sheet.getRow(1).font = { bold: true };
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  for (const entry of entries) {
    const amount = BigInt(entry.amount.toString());
    const paid = BigInt(entry.paid.toString());
    const { outstanding, overpayment, status } = debtAmounts(amount, paid);
    sheet.addRow([entry.creditor, entry.purpose, entry.date, excelMoney(amount), excelMoney(paid),
      excelMoney(outstanding), excelMoney(overpayment), t[status]]);
  }
  return new Response(new Uint8Array(await workbook.xlsx.writeBuffer()), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="dargoh-debts.xlsx"',
      "Cache-Control": "private, no-store",
    },
  });
}
