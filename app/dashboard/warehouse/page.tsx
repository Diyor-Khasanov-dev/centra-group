import { randomUUID } from "node:crypto";
import { ChevronRight, PackageOpen, Plus } from "lucide-react";
import Link from "next/link";
import { RouteDialog } from "@/app/ui/route-dialog";
import { getLocale } from "@/lib/locale";
import { messages } from "@/lib/messages";
import { getProducts, requireWarehouseAccess } from "@/lib/warehouse-data";
import { productUrl, stockStatus, warehouseMoney, warehouseOverviewPath, warehousePath, warehouseViews } from "@/lib/warehouse";
import { ProductForm } from "./forms";

export async function generateMetadata() {
  return { title: messages[await getLocale()].warehouse };
}

export default async function WarehousePage({ searchParams }: PageProps<"/dashboard/warehouse">) {
  const session = await requireWarehouseAccess();
  const canEdit = session.role === "warehouseman";
  const [locale, params, products] = await Promise.all([getLocale(), searchParams, getProducts()]);
  const t = messages[locale];
  const numberLocale = locale === "ru" ? "ru-RU" : "uz-Latn-UZ";
  const collator = new Intl.Collator(numberLocale, { numeric: true, sensitivity: "base" });
  const number = new Intl.NumberFormat(numberLocale);
  const view = warehouseViews.find((item) => item === params.view) ?? null;
  const url = view ? `${warehousePath}?view=${view}` : warehousePath;
  const visible = products.filter((product) => view === "lowStock" || view === "outOfStock"
    ? stockStatus(product) === view : view === "inventoryValue" ? product.quantity > 0 : true);
  visible.sort((a, b) => collator.compare(a.name, b.name) || a._id.localeCompare(b._id));
  const explanations = { products: t.productsExplanation, inventoryValue: t.valueExplanation, lowStock: t.lowExplanation, outOfStock: t.outExplanation };
  const columns = [t.productName, t.category, t.onHand, t.lowThreshold, t.inventoryValue, t.status];

  return (
    <section aria-labelledby="warehouse-heading">
      <header className="dashboard-heading workers-heading">
        <div>
          <h1 id="warehouse-heading">{view ? t[view] : t.warehouse}</h1>
          <p className="intro">{view ? explanations[view] : t.warehouseDescription}</p>
        </div>
        <div className="finance-toolbar">
          {view && <Link href={warehousePath} className="button-link button-secondary">{t.warehouse}</Link>}
          <Link href={warehouseOverviewPath} className="button-link button-secondary">{t.warehouseOverview}</Link>
          {canEdit && <Link id="product-new" href={`${url}${view ? "&" : "?"}item=new`} scroll={false} className="button-link button-primary">
            <Plus size={17} aria-hidden="true" /> {t.addProduct}
          </Link>}
        </div>
      </header>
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
                    <td role="cell"><span className="record-mobile-label" aria-hidden="true">{t.category}</span>{product.category}</td>
                    <td role="cell"><span className="record-mobile-label" aria-hidden="true">{t.onHand}</span>{number.format(product.quantity)}</td>
                    <td role="cell"><span className="record-mobile-label" aria-hidden="true">{t.lowThreshold}</span>{number.format(product.threshold)}</td>
                    <td role="cell"><span className="record-mobile-label" aria-hidden="true">{t.inventoryValue}</span>{warehouseMoney(product.value, numberLocale)}</td>
                    <td role="cell"><span className="record-mobile-label" aria-hidden="true">{t.status}</span><span className="worker-status" data-status={status}>{t[status]}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : <div className="workers-empty"><span className="workers-empty-icon"><PackageOpen aria-hidden="true" /></span><p>{view ? t.warehouseNoMatches : t.warehouseEmpty}</p></div>}
      {canEdit && params.item === "new" && (
        <RouteDialog title={t.addProduct} closeLabel={t.close} closeUrl={url} queryParam="item" triggerId="product-new" fallbackTriggerId="product-new">
          <ProductForm id={randomUUID()} locale={locale} closeUrl={url} />
        </RouteDialog>
      )}
    </section>
  );
}
