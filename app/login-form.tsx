"use client";

import { Eye, EyeOff } from "lucide-react";
import { useActionState, useState } from "react";
import { messages, type Locale } from "@/lib/messages";
import { signIn } from "./actions";

export function LoginForm({ locale }: { locale: Locale }) {
  const t = messages[locale];
  const [reveal, setReveal] = useState(false);
  const [error, action, pending] = useActionState(signIn, "");

  return (
    <form action={action} className="login-form" aria-busy={pending} onSubmit={() => setReveal(false)}>
      <div className="field">
        <label htmlFor="username">{t.username}</label>
        <input id="username" name="username" autoComplete="username" autoCapitalize="none"
          spellCheck={false} maxLength={64} required />
      </div>
      <div className="field">
        <label htmlFor="password">{t.password}</label>
        <div className="password-control">
          <input id="password" name="password" type={reveal ? "text" : "password"} autoComplete="current-password"
            maxLength={256} required />
          <button type="button" className="password-toggle" aria-label={reveal ? t.hidePassword : t.showPassword}
            aria-controls="password" onClick={() => setReveal(!reveal)}>
            {reveal ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
          </button>
        </div>
      </div>
      <button type="submit" disabled={pending}>{pending ? t.signingIn : t.signIn}</button>
      {error && <p className="form-error" role="alert">{t[error]}</p>}
    </form>
  );
}
