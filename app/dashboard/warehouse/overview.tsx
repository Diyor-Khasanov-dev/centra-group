import { Boxes, CircleAlert, PackageCheck, WalletCards } from "lucide-react";
import Link from "next/link";
import { messages, type Locale } from "@/lib/messages";
import { getMovementCounts, getProducts } from "@/lib/warehouse-data";
import { stockStatus, warehouseMoney, warehousePath } from "@/lib/warehouse";
import { employmentToday } from "@/lib/workers";

const pieColors = ["--ink", "--gold", "--chart-bronze", "--chart-slate", "--chart-sand", "--chart-stone"]
  .map((color) => `var(${color})`);

export async function WarehouseOverview({ locale }: { locale: Locale }) {
  const t = messages[locale];
  const numberLocale = locale === "ru" ? "ru-RU" : "uz-Latn-UZ";
  const today = new Date(`${employmentToday()}T00:00:00Z`);
  const days = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(today);
    day.setUTCDate(day.getUTCDate() + index - 6);
    return day.toISOString().slice(0, 10);
  });
  const [products, activity] = await Promise.all([getProducts(), getMovementCounts(days[0], days[6])]);
  const categories = new Map<string, bigint>();
  let value = BigInt(0);
  let low = 0;
  let out = 0;
  for (const product of products) {
    const status = stockStatus(product);
    if (status === "lowStock") low++;
    if (status === "outOfStock") out++;
    const cost = BigInt(product.value);
    value += cost;
    if (cost > BigInt(0)) categories.set(product.category, (categories.get(product.category) ?? BigInt(0)) + cost);
  }
  const sortedCategories = [...categories].sort((a, b) => a[1] === b[1] ? a[0].localeCompare(b[0]) : a[1] > b[1] ? -1 : 1);
  const slices = sortedCategories.slice(0, 5);
  if (sortedCategories.length > 5) {
    slices.push([t.otherCategories, sortedCategories.slice(5).reduce((total, [, cost]) => total + cost, BigInt(0))]);
  }
  const stops: string[] = [];
  let cumulative = BigInt(0);
  for (const [index, [, cost]] of slices.entries()) {
    const start = Number(cumulative * BigInt(36000) / value) / 100;
    cumulative += cost;
    const end = Number(cumulative * BigInt(36000) / value) / 100;
    stops.push(`${pieColors[index]} ${start}deg ${end}deg`);
  }
  const pie = stops.join(", ");
  const movements = days.map((day) => {
    const count = (kind: "receipt" | "issue") => activity.find((entry) => entry._id.day === day && entry._id.kind === kind)?.quantity ?? 0;
    return { day, receipt: count("receipt"), issue: count("issue") };
  });
  const maximum = Math.max(1, ...movements.flatMap(({ receipt, issue }) => [receipt, issue]));
  const date = new Intl.DateTimeFormat(numberLocale, { day: "numeric", month: "short", timeZone: "UTC" });
  const number = new Intl.NumberFormat(numberLocale);
  const metrics = [
    { key: "products", icon: Boxes, amount: number.format(products.length) },
    { key: "inventoryValue", icon: WalletCards, amount: warehouseMoney(value, numberLocale) },
    { key: "lowStock", icon: CircleAlert, amount: number.format(low) },
    { key: "outOfStock", icon: PackageCheck, amount: number.format(out) },
  ] as const;

  return (
    <section aria-labelledby="warehouse-overview-heading">
      <header className="dashboard-heading workers-heading">
        <div><h1 id="warehouse-overview-heading">{t.warehouse}</h1><p className="intro">{t.warehouseDescription}</p></div>
        <Link href={warehousePath} className="button-link button-primary">{t.warehouse}</Link>
      </header>
      <div className="stock-metrics">
        {metrics.map(({ key, icon: Icon, amount }) => (
          <Link key={key} href={`${warehousePath}?view=${key}`} className="finance-card stock-metric" data-metric={key}>
            <div className="finance-card-heading"><Icon size={19} aria-hidden="true" /><span>{t[key]}</span></div>
            <p className="finance-total">{amount}</p>
          </Link>
        ))}
      </div>
      <div className="stock-charts">
        <section className="finance-card stock-chart" aria-labelledby="movement-chart-heading">
          <h2 id="movement-chart-heading">{t.stockMovement}</h2>
          <p className="field-help">{t.lastSevenDays}</p>
          <div className="stock-legend" aria-hidden="true"><span>{t.receipt}</span><span>{t.issue}</span></div>
          <ol className="stock-bars">
            {movements.map(({ day, receipt, issue }) => (
              <li key={day}>
                <div className="stock-bar-pair" aria-hidden="true">
                  <div><i style={{ height: `${receipt / maximum * 100}%` }} /></div>
                  <div><i style={{ height: `${issue / maximum * 100}%` }} /></div>
                </div>
                <time dateTime={day}>{date.format(new Date(day))}</time>
                <span className="stock-bar-count"><span className="sr-only">{t.receipt} </span>{number.format(receipt)}
                  <span aria-hidden="true"> / </span><span className="sr-only">{t.issue} </span>{number.format(issue)}</span>
              </li>
            ))}
          </ol>
        </section>
        <section className="finance-card stock-chart" aria-labelledby="category-chart-heading">
          <h2 id="category-chart-heading">{t.inventoryByCategory}</h2>
          <p className="field-help">{t.valueByCategory}</p>
          {slices.length ? (
            <div className="stock-category-content">
              <div className="stock-pie" style={{ background: `conic-gradient(${pie})` }} aria-hidden="true" />
              <ul className="stock-pie-legend">
                {slices.map(([category, cost], index) => (
                  <li key={index}><span style={{ background: pieColors[index] }} aria-hidden="true" /><div>{category}<strong>{warehouseMoney(cost, numberLocale)}</strong></div></li>
                ))}
              </ul>
            </div>
          ) : <p className="stock-chart-empty">{t.noStockValue}</p>}
        </section>
      </div>
    </section>
  );
}
