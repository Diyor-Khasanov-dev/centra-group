import { randomUUID } from "node:crypto";
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Download, Plus, Upload, WalletCards } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ApprovalGate } from "../approvals/approval-gate";
import { approvalStatus } from "@/lib/approval-data";
import { RouteDialog } from "@/app/ui/route-dialog";
import { financeTotals, findFinance, getFinanceRate, listFinance, requireFinance } from "@/lib/finance-data";
import { convertTotals, financePeriodBounds, financePeriods, financeUrl, parseFinanceQuery, paymentMethods, rateField, type Currency } from "@/lib/finance";
import { getLocale } from "@/lib/locale";
import { messages } from "@/lib/messages";
import { employmentToday } from "@/lib/workers";
import { EntryDelete, EntryForm, RateForm } from "./entry-form";
import { ExcelImport } from "./excel-tools";
import { FinanceFilters, ReportCurrency } from "./finance-filters";

const pageSize = 25;

export async function generateMetadata() {
  return { title: messages[await getLocale()].finance };
}

export default async function FinancePage({ searchParams }: PageProps<"/dashboard/finance">) {
  const account = await requireFinance();
  const canEdit = account.role === "accountant";
  const [locale, params] = await Promise.all([getLocale(), searchParams]);
  const t = messages[locale];
  const query = parseFinanceQuery(params);
  const today = employmentToday();
  const bounds = financePeriodBounds(query.period, today);
  const numberLocale = locale === "uz" ? "uz-Latn-UZ" : "ru-RU";
  const selection = canEdit && typeof params.entry === "string" ? params.entry : null;
  const closeUrl = financeUrl(query);
  const rateRecord = await getFinanceRate();
  const rate = rateRecord?.rate ?? null;
  const importOpen = selection === "import";
  const [entries, totals, entry] = await Promise.all([
    listFinance(query, pageSize, locale, rate),
    financeTotals(bounds),
    selection && /^[0-9a-f-]{36}$/.test(selection) ? findFinance(selection) : null,
  ]);
  if (selection && selection !== "new" && selection !== "rate" && !importOpen && !entry) redirect(closeUrl);
  const editTarget = entry ? { scope: "finance" as const, id: entry._id, revision: entry.revision, operation: "edit" as const } : null;
  const deleteTarget = editTarget && { ...editTarget, operation: "delete" as const };
  const [editApproval, deleteApproval] = await Promise.all([
    editTarget ? approvalStatus(account._id, editTarget) : undefined,
    deleteTarget ? approvalStatus(account._id, deleteTarget) : undefined,
  ]);
  const exportQuery = financeUrl({ ...query, page: 1, period: "all" }).split("?")[1];
  const exportUrl = `/dashboard/finance/excel${exportQuery ? `?${exportQuery}` : ""}`;

  const dateFormat = new Intl.DateTimeFormat(numberLocale, { dateStyle: "medium", timeZone: "UTC" });
  const periodLabel = bounds && dateFormat.formatRange(new Date(bounds.start), new Date(new Date(bounds.end).valueOf() - 86_400_000));
  const formatters = {
    UZS: new Intl.NumberFormat(numberLocale, { style: "currency", currency: "UZS", minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    USDT: new Intl.NumberFormat(numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    USD: new Intl.NumberFormat(numberLocale, { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  };
  function money(minor: bigint | null, currency: Currency = query.display) {
    if (minor === null) return "—";
    const hundred = BigInt(100);
    const whole = minor / hundred;
    const remainder = minor % hundred;
    return formatters[currency].formatToParts(whole === BigInt(0) && minor < BigInt(0) ? -0 : whole)
      .map((part) => part.type === "fraction" ? (remainder < BigInt(0) ? -remainder : remainder).toString().padStart(2, "0") : part.value)
      .join("") + (currency === "USDT" ? " USDT" : "");
  }
  const summaries = [
    { key: "income", icon: ArrowDownLeft },
    { key: "expense", icon: ArrowUpRight },
    { key: "balance", icon: WalletCards },
  ] as const;
  function summary(key: typeof summaries[number]["key"], methods: readonly typeof paymentMethods[number][]) {
    const sum = (currency: Currency) => methods.reduce((total, method) => {
      const parts = totals[method];
      return total + (key === "balance" ? parts.income[currency] - parts.expense[currency] : parts[key][currency]);
    }, BigInt(0));
    return money(convertTotals(sum("UZS"), sum("USD"), query.display, rate, sum("USDT")));
  }

  return (
    <section aria-labelledby="finance-heading">
      <header className="dashboard-heading workers-heading">
        <div>
          <h1 id="finance-heading">{t.finance}</h1>
          <p className="intro">{t.financeDescription}</p>
        </div>
        {canEdit && (
          <div className="finance-toolbar">
            <Link id="finance-trigger-import" href={financeUrl(query, "import")} scroll={false} className="button-link button-secondary">
              <Upload size={17} aria-hidden="true" /> {t.excelImport}
            </Link>
            <a href={exportUrl} className="button-link button-secondary"><Download size={17} aria-hidden="true" /> {t.excelExport}</a>
            <Link id="finance-trigger-new" href={financeUrl(query, "new")} scroll={false} className="button-link button-primary">
              <Plus size={17} aria-hidden="true" /> {t.addEntry}
            </Link>
          </div>
        )}
      </header>
      <section className="finance-summary" aria-labelledby="finance-summary-heading">
        <div className="finance-summary-header">
          <div>
            <h2 id="finance-summary-heading">{query.period === "all" ? t.financeTotals : t.financePeriodTotals}</h2>
            {periodLabel && <p className="field-help">{periodLabel}</p>}
          </div>
          <div className="finance-toolbar">
            {canEdit ? <Link id="finance-trigger-rate" href={financeUrl(query, "rate")} scroll={false} className="button-link button-secondary">
              {rate === null ? t.editRate : `1 USD = ${rateField(rate)} UZS`}
            </Link> : rate !== null && <span className="finance-read-rate">1 USD = {rateField(rate)} UZS</span>}
            <ReportCurrency locale={locale} query={query} />
          </div>
        </div>
        <nav className="finance-periods" aria-label={t.financePeriod}>
          {financePeriods.map((period) => (
            <Link key={period} href={financeUrl({ ...query, period })} scroll={false}
              aria-current={query.period === period ? "true" : undefined}>
              {t[period]}
            </Link>
          ))}
        </nav>
        <p className="finance-rate-note field-help">{rate === null ? t.noRate : t.rateHint}</p>
        <div className="finance-cards">
          {summaries.map(({ key, icon: Icon }) => (
            <div key={key} className="finance-card" data-summary={key}>
              <div className="finance-card-heading"><Icon size={19} aria-hidden="true" /><h3>{t[key]}</h3></div>
              <p className="finance-total">{summary(key, paymentMethods)}</p>
              <dl>
                {paymentMethods.map((method) => (
                  <div key={method}><dt>{t[method]}</dt><dd>{summary(key, [method])}</dd></div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </section>
      <section aria-labelledby="finance-entries-heading">
        <h2 id="finance-entries-heading" className="finance-section-title">{t.filterEntries}</h2>
        <FinanceFilters key={financeUrl({ ...query, page: 1, period: "all" })} query={query} locale={locale} />
        {query.start && query.end && query.start > query.end && <p className="form-error" role="alert">{t.invalidDateRange}</p>}
        {rate === null && (query.sort === "largest" || query.sort === "smallest") &&
          <p className="finance-rate-note field-help">{t.rateSortHint}</p>}
        <h2 className="finance-section-title">{t.operationHistory}</h2>
        {entries.length ? (
          <div className="records-table-wrap" role="region" aria-label={t.entries} tabIndex={0}>
            <table className="records-table finance-table" role="table">
              <thead role="rowgroup"><tr role="row">
                {([t.entryName, t.entryKind, t.counterparty, t.paymentMethod, t.date, t.amount]).map((label) =>
                  <th key={label} scope="col" role="columnheader">{label}</th>)}
              </tr></thead>
              <tbody role="rowgroup">
                {entries.slice(0, pageSize).map((item) => (
                  <tr key={item._id} role="row">
                    <th scope="row" role="rowheader">
                      {canEdit ? <Link id={`finance-trigger-${item._id}`} href={financeUrl(query, item._id)} scroll={false} className="worker-name-link">
                        <span className="worker-name">{item.name}</span><ChevronRight size={15} aria-hidden="true" />
                      </Link> : item.name}
                    </th>
                    <td role="cell"><span className="record-mobile-label" aria-hidden="true">{t.entryKind}</span>{t[item.kind]}</td>
                    <td role="cell"><span className="record-mobile-label" aria-hidden="true">{t.counterparty}</span>{item.counterparty ?? "—"}</td>
                    <td role="cell"><span className="record-mobile-label" aria-hidden="true">{t.paymentMethod}</span>{t[item.method]}</td>
                    <td role="cell"><span className="record-mobile-label" aria-hidden="true">{t.date}</span>{dateFormat.format(new Date(item.date))}</td>
                    <td role="cell" className="finance-amount" data-kind={item.kind}>
                      <span className="record-mobile-label" aria-hidden="true">{t.amount}</span>
                      <span>{item.kind === "income" ? "+" : "−"}{money(BigInt(item.amount), item.currency)}</span>
                      {item.usdtRate && item.currency === "USDT" ? <small className="field-help finance-entry-rate">1 USDT = {rateField(item.usdtRate)} UZS</small> : null}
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
      {selection === "rate" && (
        <RouteDialog title={t.exchangeRate} closeLabel={t.close} closeUrl={closeUrl} queryParam="entry"
          triggerId="finance-trigger-rate" fallbackTriggerId="finance-trigger-new">
          <RateForm locale={locale} query={query} closeUrl={closeUrl} current={rateRecord ? { rate: rateRecord.rate, revision: rateRecord.revision } : null} />
        </RouteDialog>
      )}
      {importOpen && (
        <RouteDialog title={t.excelImport} closeLabel={t.close} closeUrl={closeUrl} queryParam="entry"
          triggerId="finance-trigger-import" fallbackTriggerId="finance-trigger-new">
          <ExcelImport locale={locale} />
        </RouteDialog>
      )}
      {(selection === "new" || entry) && (
        <RouteDialog key={selection} title={entry ? t.editEntry : t.addEntry} closeLabel={t.close} closeUrl={closeUrl}
          queryParam="entry" triggerId={`finance-trigger-${selection}`} fallbackTriggerId="finance-trigger-new">
          {entry && editTarget && deleteTarget ? (
            <>
              <ApprovalGate key={`edit-${entry.revision}`} status={editApproval} target={editTarget} locale={locale}>
                <EntryForm locale={locale} id={entry._id} entry={entry} closeUrl={closeUrl} query={query} today={today} />
              </ApprovalGate>
              <ApprovalGate key={`delete-${entry.revision}`} status={deleteApproval} target={deleteTarget} locale={locale}>
                <EntryDelete locale={locale} entry={entry} query={query} />
              </ApprovalGate>
            </>
          ) : <EntryForm locale={locale} id={randomUUID()} closeUrl={closeUrl} query={query} today={today} />}
        </RouteDialog>
      )}
    </section>
  );
}
