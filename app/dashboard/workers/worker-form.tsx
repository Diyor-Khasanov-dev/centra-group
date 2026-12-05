"use client";

import Link from "next/link";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import { messages, type Locale } from "@/lib/messages";
import { workerRoles, type WorkerQuery } from "@/lib/workers";
import type { WorkerRecord } from "@/lib/worker-data";
import { Dropdown } from "@/app/ui/dropdown";
import { manageWorker, saveWorker } from "./actions";

function DirectoryContext({ query }: { query: WorkerQuery }) {
  return (
    <>
      <input type="hidden" name="page" value={query.page} />
      <input type="hidden" name="q" value={query.q} />
      <input type="hidden" name="filterRole" value={query.role ?? ""} />
      <input type="hidden" name="order" value={query.order ?? ""} />
      <input type="hidden" name="status" value={query.status ?? ""} />
    </>
  );
}

export function WorkerForm({ locale, worker, today, query, closeUrl }: {
  locale: Locale; worker?: WorkerRecord; today: string; query: WorkerQuery; closeUrl: string;
}) {
  const t = messages[locale];
  const [state, action, pending] = useActionState(saveWorker, {});
  const [ongoing, setOngoing] = useState(!worker?.endDate);
  const [start, setStart] = useState(worker?.startDate ?? today);
  const [end, setEnd] = useState(worker?.endDate ?? "");
  const [fullName, setFullName] = useState(worker?.fullName ?? "");
  const [username, setUsername] = useState(worker?.username ?? "");
  const [role, setRole] = useState<string>(worker?.role ?? "");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    form.set("role", role);
    startTransition(() => action(form));
  }

  return (
    <form action={action} onSubmit={submit} className="account-panel worker-form" aria-busy={pending}>
      <DirectoryContext query={query} />
      {worker && <><input type="hidden" name="id" value={worker._id} /><input type="hidden" name="revision" value={worker.revision ?? 0} /></>}
      <div className="setting-row">
        <label htmlFor="full-name">{t.fullName}</label>
        <input id="full-name" name="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)}
          required minLength={2} maxLength={120} />
      </div>
      <div className="setting-row">
        <label htmlFor="worker-role">{t.role}</label>
        <Dropdown id="worker-role" name="role" value={role} required onChange={setRole}
          placeholder={t.role} options={workerRoles.map((option) => ({ value: option, label: t[option] }))} />
      </div>
      <div className="setting-row">
        <label htmlFor="worker-username">{t.username}</label>
        <input id="worker-username" name="username" autoComplete="off" autoCapitalize="none" spellCheck={false}
          value={username} onChange={(e) => setUsername(e.target.value)} required minLength={3} maxLength={64} />
      </div>
      <div className="setting-row">
        <label htmlFor="worker-password">{worker ? t.newPassword : t.initialPassword}</label>
        <div className="field">
          <input id="worker-password" name="password" type="password" required={!worker} minLength={12}
            maxLength={256} autoComplete="new-password"
            aria-describedby={worker ? "worker-password-hint" : undefined} />
          {worker && <p id="worker-password-hint" className="field-help">{t.resetHint}</p>}
        </div>
      </div>
      <div className="setting-row">
        <label htmlFor="start-date">{t.startDate}</label>
        <input id="start-date" name="startDate" type="date" value={start} onChange={(e) => setStart(e.target.value)} required />
      </div>
      <div className="setting-row">
        <span className="worker-label">{t.endDate}</span>
        <div className="field">
          <label className="worker-checkbox">
            <input name="ongoing" type="checkbox" checked={ongoing} onChange={(e) => setOngoing(e.target.checked)} /> {t.ongoing}
          </label>
          {!ongoing && <input name="endDate" type="date" aria-label={t.endDate} min={start} value={end} onChange={(e) => setEnd(e.target.value)} required />}
          <p className="field-help">{t.employmentHint}</p>
        </div>
      </div>
      {state.error && <p className="form-error worker-form-error" role="alert">{t[state.error]}</p>}
      <div className="account-actions">
        <Link href={closeUrl} replace scroll={false} className="button-link button-secondary">{t.cancel}</Link>
        <button type="submit" className="button-primary" disabled={pending || !role}>{pending ? t.saving : t.save}</button>
      </div>
    </form>
  );
}

export function WorkerAccess({ locale, worker, query }: { locale: Locale; worker: WorkerRecord; query: WorkerQuery }) {
  const t = messages[locale];
  const [state, action, pending] = useActionState(manageWorker, {});
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  return (
    <form action={action} className="account-panel worker-access" aria-busy={pending}>
      <DirectoryContext query={query} />
      <input type="hidden" name="id" value={worker._id} />
      <input type="hidden" name="revision" value={worker.revision ?? 0} />
      {confirmingDelete && <p className="worker-confirm" id="delete-warning" role="status">{t.confirmDelete}</p>}
      <div className="account-actions">
        {confirmingDelete ? (
          <>
            <button key="cancel-delete" type="button" className="button-secondary" disabled={pending}
              onClick={(event) => {
                event.preventDefault();
                setConfirmingDelete(false);
              }}>{t.cancel}</button>
            <button key="confirm-delete" type="submit" name="operation" value="delete" className="button-secondary button-danger"
              disabled={pending} aria-describedby="delete-warning">{t.deleteWorker}</button>
          </>
        ) : (
          <>
            <button key="toggle-access" type="submit" name="operation" value={worker.blocked ? "unblock" : "block"} className="button-secondary" disabled={pending}>
              {worker.blocked ? t.unblock : t.block}
            </button>
            <button key="ask-delete" type="button" className="button-secondary button-danger" disabled={pending}
              onClick={(event) => {
                event.preventDefault();
                setConfirmingDelete(true);
              }}>{t.deleteWorker}</button>
          </>
        )}
      </div>
      {state.error && <p className="form-error worker-form-error" role="alert">{t[state.error]}</p>}
    </form>
  );
}
