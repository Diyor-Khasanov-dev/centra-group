"use client";

import Form from "next/form";
import Link from "next/link";
import { useState } from "react";
import { Dropdown } from "@/app/ui/dropdown";
import { entryKinds, financeSorts, financeUrl, paymentMethods, type FinanceQuery } from "@/lib/finance";
import { messages, type Locale } from "@/lib/messages";

export function FinanceFilters({ locale, query }: { locale: Locale; query: FinanceQuery }) {
  const t = messages[locale];
  const [kind, setKind] = useState<string>(query.kind ?? "all");
  const [method, setMethod] = useState<string>(query.method ?? "all");
  const [sort, setSort] = useState<string>(query.sort);

  return (
    <Form action={financeUrl()} className="worker-filters finance-filters">
      <Dropdown name="kind" label={t.entryKind} value={kind} onChange={setKind}
        options={[{ value: "all", label: t.allKinds }, ...entryKinds.map((value) => ({ value, label: t[value] }))]} />
      <Dropdown name="method" label={t.paymentMethod} value={method} onChange={setMethod}
        options={[{ value: "all", label: t.allMethods }, ...paymentMethods.map((value) => ({ value, label: t[value] }))]} />
      <Dropdown name="sort" label={t.sort} value={sort} onChange={setSort}
        options={financeSorts.map((value) => ({ value, label: t[value] }))} />
      <div className="worker-filter-actions">
        <button type="submit" className="button-primary">{t.apply}</button>
        {(query.kind || query.method || query.sort !== "newest") &&
          <Link className="button-link button-secondary" href={financeUrl()}>{t.clearFilters}</Link>}
      </div>
    </Form>
  );
}
