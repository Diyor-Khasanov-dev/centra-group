import { getLocale } from "@/lib/locale";
import { messages } from "@/lib/messages";
import { unitScale } from "@/lib/quantity";
import { tableWorkbook, workbookRows } from "@/lib/table-export";
import { tableOrder } from "@/lib/table-query";
import { stockStatus, warehouseOrders, warehouseView } from "@/lib/warehouse";
import { getProducts, requireWarehouseAccess, warehouseRows } from "@/lib/warehouse-data";

export async function GET(request: Request) {
  const actor = await requireWarehouseAccess();
  const [locale, products] = await Promise.all([getLocale(), getProducts()]);
  const t = messages[locale];
  const params = new URL(request.url).searchParams;
  const view = warehouseView(actor.role, params.get("view"));
  const order = tableOrder(warehouseOrders, params.get("order"));
  const entries = warehouseRows(products, locale === "ru" ? "ru-RU" : "uz-Latn-UZ", view, order);
  return tableWorkbook(request, "dargoh-warehouse", t.warehouse, [
    { header: t.productName, width: 36 }, { header: t.onHand, width: 18 },
    { header: t.lowThreshold, width: 22 }, { header: t.unit, width: 22 }, { header: t.status, width: 22 },
  ], workbookRows(entries, (product) => {
    const unit = product.unit ?? "pieces";
    const scale = unitScale(unit);
    return [product.name, product.quantity / scale, product.threshold === undefined ? null : product.threshold / scale, t[unit], t[stockStatus(product)]];
  }));
}
