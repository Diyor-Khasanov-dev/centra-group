"use client";

import { useActionState, useRef, useState } from "react";
import { updateCredentials } from "./actions";

export function AccountSettings({ username }: { username: string }) {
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
          <h2 id="account-heading">Sign-in details</h2>
          <p>Manage the username and password for your account.</p>
        </div>
        {!editing && (
          <button ref={editButton} className="button-secondary" type="button"
            onClick={() => setEditing(true)}>Edit</button>
        )}
      </header>
      {editing ? <AccountEditor username={username} onClose={closeEditor} /> : (
        <dl className="account-summary">
          <div><dt>Username</dt><dd>{username}</dd></div>
          <div><dt>Password</dt><dd>••••••••</dd></div>
        </dl>
      )}
    </section>
  );
}

function AccountEditor({ username, onClose }: { username: string; onClose: () => void }) {
  const [state, action, pending] = useActionState(updateCredentials, {});
  const [draftUsername, setDraftUsername] = useState(username);

  if (state.saved) {
    return (
      <div className="account-result">
        <p className="form-success" role="status">Changes saved. Other sessions were signed out.</p>
        <button className="button-secondary" type="button" onClick={onClose}>Done</button>
      </div>
    );
  }

  return (
    <form action={action} className="account-editor" aria-busy={pending}>
      <div className="setting-row">
        <label htmlFor="username">Username</label>
        <input id="username" name="username" autoFocus autoComplete="username" autoCapitalize="none"
          spellCheck={false} minLength={3} maxLength={64} required
          value={draftUsername} onChange={(event) => setDraftUsername(event.target.value)} />
      </div>
      <div className="setting-row">
        <label htmlFor="password">New password</label>
        <div className="field">
          <input id="password" name="password" type="password" autoComplete="new-password"
            minLength={12} maxLength={256} aria-describedby="password-help" />
          <p className="field-help" id="password-help">Use at least 12 characters, or leave blank to keep your password.</p>
        </div>
      </div>
      <div className="setting-row">
        <label htmlFor="confirmation">Confirm new password</label>
        <input id="confirmation" name="confirmation" type="password" autoComplete="new-password" maxLength={256} />
      </div>
      <div className="setting-row">
        <label htmlFor="current-password">Current password</label>
        <input id="current-password" name="currentPassword" type="password" autoComplete="current-password"
          maxLength={256} required />
      </div>
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      <div className="account-actions">
        <button className="button-secondary" type="button" onClick={onClose} disabled={pending}>Cancel</button>
        <button className="button-primary" type="submit" disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
      </div>
    </form>
  );
}
