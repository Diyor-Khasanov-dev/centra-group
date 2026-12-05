import { notFound } from "next/navigation";
import { getLocale } from "@/lib/locale";
import { messages } from "@/lib/messages";
import { unitScale } from "@/lib/quantity";
import { tableWorkbook, workbookRows } from "@/lib/table-export";
import { isWarehouseId, movementQuery, visibleMovements } from "@/lib/warehouse";
import { getProduct, requireWarehouseAccess } from "@/lib/warehouse-data";

export async function GET(request: Request, { params }: RouteContext<"/dashboard/warehouse/[id]/excel">) {
  await requireWarehouseAccess();
  const { id } = await params;
  if (!isWarehouseId(id)) notFound();
  const product = await getProduct(id);
  if (!product) notFound();
  const t = messages[await getLocale()];
  const unit = product.unit ?? "pieces";
  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tashkent" });
  const entries = visibleMovements(product.movements, movementQuery(Object.fromEntries(new URL(request.url).searchParams)));
  return tableWorkbook(request, "dargoh-warehouse-movements", t.stockMovement, [
    { header: t.productName, width: 32 }, { header: t.movementKind, width: 16 }, { header: t.date, width: 16 },
    { header: t.quantity, width: 18 }, { header: t.unit, width: 18 }, { header: t.destinationRecipient, width: 28 },
    { header: t.destinationBlock, width: 15 }, { header: t.destinationFloor, width: 15 },
    { header: t.conversionFactor, width: 24 },
  ], workbookRows(entries, (entry) => [
    product.name, t[entry.kind], date.format(entry.createdAt), (entry.kind === "issue" ? -1 : 1) * entry.quantity / unitScale(unit), t[unit],
    entry.destination?.recipient, entry.destination?.block, entry.destination?.floor,
    entry.entered ? `${entry.entered.quantity / unitScale(entry.entered.unit)} ${t[entry.entered.unit]} × ${entry.entered.factor}` : "",
  ]));
}
