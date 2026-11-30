"use client";

import { useActionState } from "react";
import { messages, type Locale } from "@/lib/messages";
import { signIn } from "./actions";

export function LoginForm({ locale }: { locale: Locale }) {
  const t = messages[locale];
  const [error, action, pending] = useActionState(signIn, "");

  return (
    <form action={action} className="login-form" aria-busy={pending}>
      <div className="field">
        <label htmlFor="username">{t.username}</label>
        <input id="username" name="username" autoComplete="username" autoCapitalize="none"
          spellCheck={false} maxLength={64} required />
      </div>
      <div className="field">
        <label htmlFor="password">{t.password}</label>
        <input id="password" name="password" type="password" autoComplete="current-password"
          maxLength={256} required />
      </div>
      <button type="submit" disabled={pending}>{pending ? t.signingIn : t.signIn}</button>
      {error && <p className="form-error" role="alert">{t[error]}</p>}
    </form>
  );
}
