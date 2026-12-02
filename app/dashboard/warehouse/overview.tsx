import { Boxes, CircleAlert, PackageCheck } from "lucide-react";
import Link from "next/link";
import { formatQuantity, units } from "@/lib/quantity";
import { messages, type Locale } from "@/lib/messages";
import { getMovementCounts, getProducts } from "@/lib/warehouse-data";
import { stockStatus, warehousePath } from "@/lib/warehouse";
import { employmentToday } from "@/lib/workers";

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
  const low = products.filter((product) => stockStatus(product) === "lowStock").length;
  const out = products.filter((product) => stockStatus(product) === "outOfStock").length;
  const chartUnits = units.filter((unit) => activity.some((entry) => entry._id.unit === unit));
  if (!chartUnits.length) chartUnits.push("pieces");
  const date = new Intl.DateTimeFormat(numberLocale, { day: "numeric", month: "short", timeZone: "UTC" });
  const number = new Intl.NumberFormat(numberLocale);
  const metrics = [
    { key: "products", icon: Boxes, amount: number.format(products.length) },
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
        {chartUnits.map((unit) => {
          const movements = days.map((day) => {
            const count = (kind: "receipt" | "issue") => activity.find((entry) =>
              entry._id.day === day && entry._id.kind === kind && entry._id.unit === unit)?.quantity ?? 0;
            return { day, receipt: count("receipt"), issue: count("issue") };
          });
          const maximum = Math.max(1, ...movements.flatMap(({ receipt, issue }) => [receipt, issue]));
          return (
        <section key={unit} className="finance-card stock-chart" aria-labelledby={`movement-chart-${unit}`}>
          <h2 id={`movement-chart-${unit}`}>{t.stockMovement} · {t[unit]}</h2>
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
                <span className="stock-bar-count"><span className="sr-only">{t.receipt} </span>{formatQuantity(receipt, unit, numberLocale)}
                  <span aria-hidden="true"> / </span><span className="sr-only">{t.issue} </span>{formatQuantity(issue, unit, numberLocale)}</span>
              </li>
            ))}
          </ol>
        </section>
          );
        })}

      </div>
    </section>
  );
}
