import { randomUUID } from "node:crypto";
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Plus, WalletCards } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RouteDialog } from "@/app/ui/route-dialog";
import { financeTotals, findFinance, listFinance, requireFinance } from "@/lib/finance-data";
import { financeUrl, parseFinanceQuery, paymentMethods } from "@/lib/finance";
import { getLocale } from "@/lib/locale";
import { messages } from "@/lib/messages";
import { employmentToday } from "@/lib/workers";
import { EntryDelete, EntryForm } from "./entry-form";
import { FinanceFilters } from "./finance-filters";

const pageSize = 25;

export async function generateMetadata() {
  return { title: messages[await getLocale()].finance };
}

export default async function FinancePage({ searchParams }: PageProps<"/dashboard/finance">) {
  await requireFinance();
  const [locale, params] = await Promise.all([getLocale(), searchParams]);
  const t = messages[locale];
  const query = parseFinanceQuery(params);
  const numberLocale = locale === "uz" ? "uz-Latn-UZ" : "ru-RU";
  const selection = typeof params.entry === "string" ? params.entry : null;
  const closeUrl = financeUrl(query);
  const [entries, totals, entry] = await Promise.all([
    listFinance(query, pageSize, locale),
    financeTotals(),
    selection && /^[0-9a-f-]{36}$/.test(selection) ? findFinance(selection) : null,
  ]);
  if (selection && selection !== "new" && !entry) redirect(closeUrl);

  const dateFormat = new Intl.DateTimeFormat(numberLocale, { dateStyle: "medium", timeZone: "UTC" });
  const currency = new Intl.NumberFormat(numberLocale, {
    style: "currency", currency: "UZS", minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
  function money(minor: bigint) {
    const hundred = BigInt(100);
    const whole = minor / hundred;
    const remainder = minor % hundred;
    return currency.formatToParts(whole === BigInt(0) && minor < BigInt(0) ? -0 : whole)
      .map((part) => part.type === "fraction" ? (remainder < BigInt(0) ? -remainder : remainder).toString().padStart(2, "0") : part.value)
      .join("");
  }
  const summaries = [
    { key: "income", icon: ArrowDownLeft, cash: totals.cash.income, transfer: totals.transfer.income },
    { key: "expense", icon: ArrowUpRight, cash: totals.cash.expense, transfer: totals.transfer.expense },
    { key: "balance", icon: WalletCards, cash: totals.cash.income - totals.cash.expense, transfer: totals.transfer.income - totals.transfer.expense },
  ] as const;

  return (
    <section aria-labelledby="finance-heading">
      <header className="dashboard-heading workers-heading">
        <div>
          <h1 id="finance-heading">{t.finance}</h1>
          <p className="intro">{t.financeDescription}</p>
        </div>
        <Link id="finance-trigger-new" href={financeUrl(query, "new")} scroll={false} className="button-link button-primary">
          <Plus size={17} aria-hidden="true" /> {t.addEntry}
        </Link>
      </header>
      <section className="finance-summary" aria-labelledby="finance-summary-heading">
        <h2 id="finance-summary-heading">{t.financeTotals}</h2>
        <div className="finance-cards">
          {summaries.map(({ key, icon: Icon, cash, transfer }) => (
            <div key={key} className="finance-card" data-summary={key}>
              <div className="finance-card-heading"><Icon size={19} aria-hidden="true" /><h3>{t[key]}</h3></div>
              <p className="finance-total">{money(cash + transfer)}</p>
              <dl>
                {paymentMethods.map((method) => (
                  <div key={method}><dt>{t[method]}</dt><dd>{money(method === "cash" ? cash : transfer)}</dd></div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </section>
      <section aria-labelledby="finance-entries-heading">
        <h2 id="finance-entries-heading" className="finance-section-title">{t.entries}</h2>
        <FinanceFilters key={financeUrl({ ...query, page: 1 })} query={query} locale={locale} />
        {entries.length ? (
          <div className="records-table-wrap" role="region" aria-label={t.entries} tabIndex={0}>
            <table className="records-table finance-table" role="table">
              <thead role="rowgroup"><tr role="row">
                {([t.entryName, t.entryKind, t.paymentMethod, t.date, t.amount]).map((label) =>
                  <th key={label} scope="col" role="columnheader">{label}</th>)}
              </tr></thead>
              <tbody role="rowgroup">
                {entries.slice(0, pageSize).map((item) => (
                  <tr key={item._id} role="row">
                    <th scope="row" role="rowheader">
                      <Link id={`finance-trigger-${item._id}`} href={financeUrl(query, item._id)} scroll={false} className="worker-name-link">
                        <span className="worker-name">{item.name}</span><ChevronRight size={15} aria-hidden="true" />
                      </Link>
                    </th>
                    <td role="cell"><span className="record-mobile-label" aria-hidden="true">{t.entryKind}</span>{t[item.kind]}</td>
                    <td role="cell"><span className="record-mobile-label" aria-hidden="true">{t.paymentMethod}</span>{t[item.method]}</td>
                    <td role="cell"><span className="record-mobile-label" aria-hidden="true">{t.date}</span>{dateFormat.format(new Date(item.date))}</td>
                    <td role="cell" className="finance-amount" data-kind={item.kind}>
                      <span className="record-mobile-label" aria-hidden="true">{t.amount}</span>
                      <span>{item.kind === "income" ? "+" : "−"}{money(BigInt(item.amount))}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="workers-empty"><span className="workers-empty-icon"><WalletCards aria-hidden="true" /></span><p>{t.emptyFinance}</p></div>}
        {(query.page > 1 || entries.length > pageSize) && (
          <nav className="records-pagination" aria-label={t.page}>
            {query.page > 1 && <Link className="button-link button-secondary" href={financeUrl({ ...query, page: query.page - 1 })}>{t.previous}</Link>}
            <span>{t.page} {query.page}</span>
            {entries.length > pageSize && <Link className="button-link button-secondary" href={financeUrl({ ...query, page: query.page + 1 })}>{t.next}</Link>}
          </nav>
        )}
      </section>
      {(selection === "new" || entry) && (
        <RouteDialog key={selection} title={entry ? t.editEntry : t.addEntry} closeLabel={t.close} closeUrl={closeUrl}
          queryParam="entry" triggerId={`finance-trigger-${selection}`} fallbackTriggerId="finance-trigger-new">
          <EntryForm key={`edit-${entry?.revision ?? "new"}`} locale={locale} id={entry?._id ?? randomUUID()}
            entry={entry ?? undefined} closeUrl={closeUrl} query={query} today={employmentToday()} />
          {entry && <EntryDelete key={`delete-${entry.revision}`} locale={locale} entry={entry} query={query} />}
        </RouteDialog>
      )}
    </section>
  );
}
