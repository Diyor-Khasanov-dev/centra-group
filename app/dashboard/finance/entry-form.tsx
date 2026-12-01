"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Dropdown } from "@/app/ui/dropdown";
import type { FinanceEntry } from "@/lib/finance-data";
import { amountField, entryKinds, paymentMethods, type FinanceQuery } from "@/lib/finance";
import { messages, type Locale } from "@/lib/messages";
import { deleteEntry, saveEntry } from "./actions";

function EntryContext({ id, revision, query }: { id: string; revision?: number; query: FinanceQuery }) {
  return (
    <>
      <input type="hidden" name="id" value={id} />
      {revision !== undefined && <input type="hidden" name="revision" value={revision} />}
      <input type="hidden" name="page" value={query.page} />
      <input type="hidden" name="sort" value={query.sort} />
      <input type="hidden" name="filterKind" value={query.kind ?? ""} />
      <input type="hidden" name="filterMethod" value={query.method ?? ""} />
    </>
  );
}

export function EntryForm({ locale, id, entry, query, closeUrl, today }: {
  locale: Locale; id: string; entry?: FinanceEntry; query: FinanceQuery; closeUrl: string; today: string;
}) {
  const t = messages[locale];
  const [state, action, pending] = useActionState(saveEntry, {});
  const [entryId] = useState(id);
  const [kind, setKind] = useState<string>(entry?.kind ?? query.kind ?? "income");
  const [method, setMethod] = useState<string>(entry?.method ?? query.method ?? "cash");
  const [name, setName] = useState(entry?.name ?? "");
  const [amount, setAmount] = useState(entry ? amountField(entry.amount) : "");
  const [date, setDate] = useState(entry?.date ?? today);

  return (
    <form action={action} className="account-panel worker-form" aria-busy={pending}>
      <EntryContext id={entryId} revision={entry?.revision} query={query} />
      <div className="setting-row">
        <label htmlFor="entry-kind">{t.entryKind}</label>
        <Dropdown id="entry-kind" name="kind" value={kind} onChange={setKind}
          options={entryKinds.map((value) => ({ value, label: t[value] }))} />
      </div>
      <div className="setting-row">
        <label htmlFor="entry-name">{t.entryName}</label>
        <input id="entry-name" name="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} required />
      </div>
      <div className="setting-row">
        <label htmlFor="entry-amount">{t.amount} (UZS)</label>
        <input id="entry-amount" name="amount" inputMode="decimal" value={amount}
          onChange={(e) => setAmount(e.target.value)} maxLength={15} required />
      </div>
      <div className="setting-row">
        <label htmlFor="entry-date">{t.date}</label>
        <input id="entry-date" name="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
      </div>
      <div className="setting-row">
        <label htmlFor="entry-method">{t.paymentMethod}</label>
        <Dropdown id="entry-method" name="method" value={method} onChange={setMethod}
          options={paymentMethods.map((value) => ({ value, label: t[value] }))} />
      </div>
      {state.error && <p className="form-error worker-form-error" role="alert">{t[state.error]}</p>}
      <div className="account-actions">
        <Link className="button-link button-secondary" href={closeUrl} replace scroll={false}>{t.cancel}</Link>
        <button type="submit" className="button-primary" disabled={pending}>{pending ? t.saving : t.save}</button>
      </div>
    </form>
  );
}

export function EntryDelete({ entry, query, locale }: { entry: FinanceEntry; query: FinanceQuery; locale: Locale }) {
  const t = messages[locale];
  const [confirm, setConfirm] = useState(false);
  const [state, action, pending] = useActionState(deleteEntry, {});

  return (
    <form action={action} className="account-panel worker-access" aria-busy={pending}>
      <EntryContext id={entry._id} revision={entry.revision} query={query} />
      {confirm ? (
        <>
          <p className="worker-confirm" id="entry-delete-warning">{t.confirmEntryDelete}</p>
          <div className="account-actions">
            <button type="button" className="button-secondary" disabled={pending}
              onClick={() => setConfirm(false)}>{t.cancel}</button>
            <button type="submit" className="button-secondary button-danger" aria-describedby="entry-delete-warning"
              disabled={pending}>{t.deleteEntry}</button>
          </div>
        </>
      ) : (
        <div className="account-actions">
          <button type="button" className="button-secondary button-danger" onClick={() => setConfirm(true)}>{t.deleteEntry}</button>
        </div>
      )}
      {state.error && <p className="form-error worker-form-error" role="alert">{t[state.error]}</p>}
    </form>
  );
}
