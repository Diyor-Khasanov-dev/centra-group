"use client";

import { useActionState } from "react";
import { updateCredentials } from "./actions";

export function CredentialsForm({ username }: { username: string }) {
  const [state, action, pending] = useActionState(updateCredentials, {});

  return (
    <form action={action} className="credentials-form" aria-busy={pending}>
      <p className="current-login">Current username <strong>{state.savedUsername ?? username}</strong></p>
      <div className="field">
        <label htmlFor="username">New username</label>
        <input id="username" name="username" autoComplete="username" autoCapitalize="none"
          spellCheck={false} minLength={3} maxLength={64} aria-describedby="username-help" />
        <p className="field-help" id="username-help">Leave blank to keep your username.</p>
      </div>
      <div className="field">
        <label htmlFor="password">New password</label>
        <input id="password" name="password" type="password" autoComplete="new-password"
          minLength={12} maxLength={256} aria-describedby="password-help" />
        <p className="field-help" id="password-help">Use at least 12 characters, or leave blank to keep your password.</p>
      </div>
      <div className="field">
        <label htmlFor="confirmation">Confirm new password</label>
        <input id="confirmation" name="confirmation" type="password" autoComplete="new-password" maxLength={256} />
      </div>
      <div className="field">
        <label htmlFor="current-password">Current password</label>
        <input id="current-password" name="currentPassword" type="password" autoComplete="current-password"
          maxLength={256} required />
      </div>
      <button type="submit" disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      {state.savedUsername && <p className="form-success" role="status">Credentials updated. Other sessions have been signed out.</p>}
    </form>
  );
}
