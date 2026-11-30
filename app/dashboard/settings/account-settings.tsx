"use client";

import { useActionState, useRef, useState } from "react";
import { messages, type Locale } from "@/lib/messages";
import { updateCredentials } from "./actions";

export function AccountSettings({ username, locale }: { username: string; locale: Locale }) {
  const t = messages[locale];
  const [editing, setEditing] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);

  function closeEditor() {
    setEditing(false);
    requestAnimationFrame(() => editButton.current?.focus());
  }

  return (
    <section className="account-panel" aria-labelledby="account-heading">
      <header className="account-header">
        <div>
          <h2 id="account-heading">{t.account}</h2>
          <p>{t.accountDescription}</p>
        </div>
        {!editing && (
          <button ref={editButton} className="button-secondary" type="button"
            onClick={() => setEditing(true)}>{t.edit}</button>
        )}
      </header>
      {editing ? <AccountEditor username={username} locale={locale} onClose={closeEditor} /> : (
        <dl className="account-summary">
          <div><dt>{t.username}</dt><dd>{username}</dd></div>
          <div><dt>{t.password}</dt><dd>••••••••</dd></div>
        </dl>
      )}
    </section>
  );
}

function AccountEditor({ username, locale, onClose }: { username: string; locale: Locale; onClose: () => void }) {
  const t = messages[locale];
  const [state, action, pending] = useActionState(updateCredentials, {});
  const [draftUsername, setDraftUsername] = useState(username);

  if (state.saved) {
    return (
      <div className="account-result">
        <p className="form-success" role="status">{t.accountSaved}</p>
        <button className="button-secondary" type="button" onClick={onClose}>{t.done}</button>
      </div>
    );
  }

  return (
    <form action={action} className="account-editor" aria-busy={pending}>
      <div className="setting-row">
        <label htmlFor="username">{t.username}</label>
        <input id="username" name="username" autoFocus autoComplete="username" autoCapitalize="none"
          spellCheck={false} minLength={3} maxLength={64} required
          value={draftUsername} onChange={(event) => setDraftUsername(event.target.value)} />
      </div>
      <div className="setting-row">
        <label htmlFor="password">{t.newPassword}</label>
        <div className="field">
          <input id="password" name="password" type="password" autoComplete="new-password"
            minLength={12} maxLength={256} aria-describedby="password-help" />
          <p className="field-help" id="password-help">{t.passwordHint}</p>
        </div>
      </div>
      <div className="setting-row">
        <label htmlFor="confirmation">{t.confirmPassword}</label>
        <input id="confirmation" name="confirmation" type="password" autoComplete="new-password" maxLength={256} />
      </div>
      <div className="setting-row">
        <label htmlFor="current-password">{t.currentPassword}</label>
        <input id="current-password" name="currentPassword" type="password" autoComplete="current-password"
          maxLength={256} required />
      </div>
      {state.error && <p className="form-error" role="alert">{t[state.error]}</p>}
      <div className="account-actions">
        <button className="button-secondary" type="button" onClick={onClose} disabled={pending}>{t.cancel}</button>
        <button className="button-primary" type="submit" disabled={pending}>{pending ? t.saving : t.save}</button>
      </div>
    </form>
  );
}
