import ExcelJS from "exceljs";
import { requireAccountant } from "@/lib/finance-data";
import { getLocale } from "@/lib/locale";
import { messages } from "@/lib/messages";
import { unitScale } from "@/lib/quantity";
import { stockStatus } from "@/lib/warehouse";
import { getProducts, sortProducts } from "@/lib/warehouse-data";

export async function GET() {
  await requireAccountant();
  const [locale, products] = await Promise.all([getLocale(), getProducts()]);
  const t = messages[locale];
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(t.warehouse);
  sheet.columns = [
    { header: t.productName, width: 36 }, { header: t.onHand, width: 18 },
    { header: t.lowThreshold, width: 22 }, { header: t.unit, width: 22 }, { header: t.status, width: 22 },
  ];
  sheet.getRow(1).font = { bold: true };
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  for (const product of sortProducts(products, locale === "ru" ? "ru-RU" : "uz-Latn-UZ")) {
    const unit = product.unit ?? "pieces";
    const scale = unitScale(unit);
    sheet.addRow([product.name, product.quantity / scale, product.threshold === undefined ? null : product.threshold / scale, t[unit], t[stockStatus(product)]]);
  }
  return new Response(new Uint8Array(await workbook.xlsx.writeBuffer()), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="dargoh-warehouse.xlsx"',
      "Cache-Control": "private, no-store",
    },
  });
}
