"use client";

import Form from "next/form";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dropdown } from "@/app/ui/dropdown";
import { reportingCurrencies, entryKinds, financeSorts, financeUrl, paymentMethods, type FinanceQuery } from "@/lib/finance";
import { messages, type Locale } from "@/lib/messages";

export function FinanceFilters({ locale, query }: { locale: Locale; query: FinanceQuery }) {
  const t = messages[locale];
  const [kind, setKind] = useState<string>(query.kind ?? "all");
  const [method, setMethod] = useState<string>(query.method ?? "all");
  const [sort, setSort] = useState<string>(query.sort);
  const [start, setStart] = useState(query.start ?? "");

  return (
    <Form action={financeUrl()} className="worker-filters finance-filters">
      <input type="hidden" name="period" value={query.period} />
      <input type="hidden" name="display" value={query.display} />
      <Dropdown name="kind" label={t.entryKind} value={kind} onChange={setKind}
        options={[{ value: "all", label: t.allKinds }, ...entryKinds.map((value) => ({ value, label: t[value] }))]} />
      <Dropdown name="method" label={t.paymentMethod} value={method} onChange={setMethod}
        options={[{ value: "all", label: t.allMethods }, ...paymentMethods.map((value) => ({ value, label: t[value] }))]} />
      <Dropdown name="sort" label={t.sort} value={sort} onChange={setSort}
        options={financeSorts.map((value) => ({ value, label: t[value] }))} />
      <div className="finance-date-filters">
        <label className="field" htmlFor="finance-start">{t.dateFrom}
          <input id="finance-start" type="date" name="start" value={start} onChange={(event) => setStart(event.target.value)} />
        </label>
        <label className="field" htmlFor="finance-end">{t.dateTo}
          <input id="finance-end" type="date" name="end" defaultValue={query.end ?? ""} min={start || undefined} />
        </label>
        <p className="field-help">{t.sameDayHint}</p>
      </div>
      <div className="worker-filter-actions finance-filter-actions">
        <button type="submit" className="button-primary">{t.apply}</button>
        {(query.kind || query.method || query.sort !== "newest" || query.start || query.end) &&
          <Link className="button-link button-secondary" href={financeUrl({ page: 1, sort: "newest", display: query.display, period: query.period })}>{t.clearFilters}</Link>}
      </div>
    </Form>
  );
}

export function ReportCurrency({ locale, query }: { locale: Locale; query: FinanceQuery }) {
  const router = useRouter();
  return (
    <Dropdown label={messages[locale].displayCurrency} value={query.display} compact
      options={reportingCurrencies.map((value) => ({ value, label: value }))}
      onChange={(value) => router.push(financeUrl({ ...query, display: value === "USD" ? "USD" : "UZS" }), { scroll: false })} />
  );
}
