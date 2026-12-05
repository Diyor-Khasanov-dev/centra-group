import { PassThrough, Readable } from "node:stream";
import ExcelJS from "exceljs";
import { findPayments } from "@/lib/future-payment-data";
import { requireAccountant } from "@/lib/finance-data";
import { excelMoney } from "@/lib/finance-excel";
import { parsePaymentQuery, paymentStatus } from "@/lib/future-payments";
import { getLocale } from "@/lib/locale";
import { messages } from "@/lib/messages";
import { employmentToday } from "@/lib/workers";

export async function GET(request: Request) {
  await requireAccountant();
  const t = messages[await getLocale()];
  const today = employmentToday();
  const query = parsePaymentQuery(Object.fromEntries(new URL(request.url).searchParams));
  const cursor = findPayments(query, today);
  const output = new PassThrough();
  const body = Readable.toWeb(output) as ReadableStream<Uint8Array>;
  const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({ stream: output, useStyles: true });
  const sheet = workbook.addWorksheet(t.futurePayments, { views: [{ state: "frozen", ySplit: 1 }] });
  sheet.columns = [
    { header: t.paymentPurpose, width: 38 }, { header: t.paymentPayee, width: 28 },
    { header: t.paymentCategory, width: 22 }, { header: t.paymentDeadline, width: 18 },
    { header: `${t.amount} (UZS)`, width: 22, style: { numFmt: "#,##0.00" } },
    { header: t.paymentMethod, width: 23 }, { header: t.status, width: 18 }, { header: t.paymentActualDate, width: 20 },
  ];
  const header = sheet.getRow(1);
  header.font = { bold: true };
  header.commit();
  output.once("close", () => { void cursor.close().catch(() => {}); });
  void (async () => {
    try {
      for await (const payment of cursor) {
        if (output.destroyed || request.signal.aborted) break;
        sheet.addRow([payment.purpose, payment.payee, payment.category, payment.dueDate,
          excelMoney(BigInt(payment.amount.toString())), payment.method ? t[payment.method] : t.paymentMethodUnspecified, t[paymentStatus(payment, today)], payment.registeredDate ?? ""]).commit();
        if (output.writableNeedDrain) await new Promise<void>((resolve) => {
          const resume = () => { output.off("drain", resume); output.off("close", resume); resolve(); };
          output.once("drain", resume);
          output.once("close", resume);
        });
      }
      if (!output.destroyed) await workbook.commit();
    } catch (error) {
      output.destroy(error instanceof Error ? error : new Error("Future payment export failed"));
    }
  })();

  return new Response(body, { headers: {
    "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "Content-Disposition": 'attachment; filename="dargoh-future-payments.xlsx"',
    "Cache-Control": "private, no-store",
  } });
}
