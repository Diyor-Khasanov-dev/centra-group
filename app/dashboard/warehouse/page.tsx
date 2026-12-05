import { ExcelLink, TableChoices } from "@/app/ui/table-controls";
import { tableOrder, tableUrl } from "@/lib/table-query";
import { randomUUID } from "node:crypto";
import { ChevronRight, PackageOpen, Plus } from "lucide-react";
import Link from "next/link";
import { RouteDialog } from "@/app/ui/route-dialog";
import { getLocale } from "@/lib/locale";
import { formatQuantity } from "@/lib/quantity";
import { messages } from "@/lib/messages";
import { getProducts, requireWarehouseAccess, warehouseRows } from "@/lib/warehouse-data";
import { canViewWarehouseOverview, productUrl, stockStatus, warehouseOverviewPath, warehousePath, warehouseOrders, warehouseView } from "@/lib/warehouse";
import { MovementForm } from "./forms";

export async function generateMetadata() {
  return { title: messages[await getLocale()].warehouse };
}

export default async function WarehousePage({ searchParams }: PageProps<"/dashboard/warehouse">) {
  const session = await requireWarehouseAccess();
  const canEdit = session.role === "warehouseman";
  const [locale, params, products] = await Promise.all([getLocale(), searchParams, getProducts()]);
  const t = messages[locale];
  const numberLocale = locale === "ru" ? "ru-RU" : "uz-Latn-UZ";
  const canSeeOverview = canViewWarehouseOverview(session.role);
  const director = session.role === "director";
  const view = warehouseView(session.role, params.view);
  const order = tableOrder(warehouseOrders, params.order);
  const url = tableUrl(warehousePath, { view, order });
  const visible = warehouseRows(products, numberLocale, view, order);
  const pendingCount = director ? products.filter(({ threshold }) => threshold === undefined).length : 0;
  const explanations = { products: t.productsExplanation, lowStock: t.lowExplanation, outOfStock: t.outExplanation, minimumPending: t.minimumPendingDescription };
  const columns = [t.productName, t.onHand, t.lowThreshold, t.status];

  return (
    <section aria-labelledby="warehouse-heading">
      <header className="dashboard-heading workers-heading">
        <div>
          <h1 id="warehouse-heading">{view ? t[view] : t.warehouse}</h1>
          <p className="intro">{view ? explanations[view] : t.warehouseDescription}</p>
        </div>
        <div className="finance-toolbar">
          <ExcelLink href={tableUrl(`${warehousePath}/excel`, { view, order })} label={t.excelExport} />
          {director && pendingCount > 0 && !view && <Link href={tableUrl(warehousePath, { view: "minimumPending", order })} className="button-link button-secondary">
            {t.minimumPending} · {pendingCount}
          </Link>}
          {view && <Link href={tableUrl(warehousePath, { order })} className="button-link button-secondary">{t.warehouse}</Link>}
          {canSeeOverview && <Link href={warehouseOverviewPath} className="button-link button-secondary">{t.warehouseOverview}</Link>}
          {canEdit && <Link id="movement-create" href={tableUrl(warehousePath, { view, order, operation: "new" })} scroll={false} className="button-link button-primary">
            <Plus size={17} aria-hidden="true" /> {t.addMovement}
          </Link>}
        </div>
      </header>
      <TableChoices label={t.sort} options={warehouseOrders.map((value) => ({
        label: t[value], href: tableUrl(warehousePath, { view, order: value }), active: (order ?? "name") === value,
      }))} />
      {visible.length ? (
        <div className="records-table-wrap" role="region" aria-label={t.warehouse} tabIndex={0}>
          <table className="records-table" role="table">
            <thead role="rowgroup"><tr role="row">{columns.map((column) => <th key={column} scope="col" role="columnheader">{column}</th>)}</tr></thead>
            <tbody role="rowgroup">
              {visible.map((product) => {
                const status = stockStatus(product);
                return (
                  <tr key={product._id} role="row">
                    <th scope="row" role="rowheader"><Link href={productUrl(product._id)} className="worker-name-link">
                      <span className="worker-name">{product.name}</span><ChevronRight size={15} aria-hidden="true" />
                    </Link></th>
                    <td role="cell"><span className="record-mobile-label" aria-hidden="true">{t.onHand}</span>{formatQuantity(product.quantity, product.unit ?? "pieces", numberLocale)} {t[product.unit ?? "pieces"]}</td>
                    <td role="cell">
                      <span className="record-mobile-label" aria-hidden="true">{t.lowThreshold}</span>
                      {product.threshold === undefined
                        ? director ? <Link className="text-link" href={productUrl(product._id, "minimum")}>{t.setMinimum}</Link> : t.minimumPending
                        : `${formatQuantity(product.threshold, product.unit ?? "pieces", numberLocale)} ${t[product.unit ?? "pieces"]}`}
                    </td>
                    <td role="cell"><span className="record-mobile-label" aria-hidden="true">{t.status}</span><span className="worker-status" data-status={status}>{t[status]}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : <div className="workers-empty"><span className="workers-empty-icon"><PackageOpen aria-hidden="true" /></span><p>{view ? t.warehouseNoMatches : t.warehouseEmpty}</p></div>}
      {canEdit && (params.operation === "new" || params.item === "new") && (
        <RouteDialog title={t.addMovement} closeLabel={t.close} closeUrl={url} queryParam="operation" triggerId="movement-create" fallbackTriggerId="movement-create">
          <MovementForm id={randomUUID()} locale={locale} closeUrl={url} suggestedProducts={products.map(({ name, unit }) => ({ name, unit }))} />
        </RouteDialog>
      )}
    </section>
  );
}
