"use client";

import { Search } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { useState } from "react";
import { Dropdown } from "@/app/ui/dropdown";
import { messages, type Locale } from "@/lib/messages";
import { workerListUrl, workerRoles, workerStatuses, type WorkerQuery } from "@/lib/workers";

export function WorkerFilters({ locale, query }: { locale: Locale; query: WorkerQuery }) {
  const t = messages[locale];
  const [role, setRole] = useState<string>(query.role ?? "all");
  const [status, setStatus] = useState<string>(query.status ?? "all");

  return (
    <Form action={workerListUrl()} className="worker-filters">
      <div className="worker-search">
        <Search size={17} aria-hidden="true" />
        <input name="q" type="search" aria-label={t.searchWorkers} placeholder={t.searchWorkers}
          defaultValue={query.q} maxLength={80} />
      </div>
      {query.order && <input type="hidden" name="order" value={query.order} />}
      <Dropdown name="role" label={t.role} value={role} onChange={setRole}
        options={[{ value: "all", label: t.allRoles }, ...workerRoles.map((value) => ({ value, label: t[value] }))]} />
      <Dropdown name="status" label={t.status} value={status} onChange={setStatus}
        options={[{ value: "all", label: t.allStatuses }, ...workerStatuses.map((value) => ({ value, label: t[value] }))]} />
      <div className="worker-filter-actions">
        <button className="button-primary" type="submit">{t.applyFilters}</button>
        {(query.q || query.role || query.status) &&
          <Link className="button-link button-secondary" href={workerListUrl()}>{t.clearFilters}</Link>}
      </div>
    </Form>
  );
}
