"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import type { ApprovalStatus, ApprovalTarget } from "@/lib/approvals";
import { messages, type Locale } from "@/lib/messages";
import { requestApproval } from "./actions";

export function ApprovalGate({ status, target, locale, children }: {
  status?: ApprovalStatus; target: ApprovalTarget; locale: Locale; children: React.ReactNode;
}) {
  const t = messages[locale];
  const router = useRouter();
  const [state, action, pending] = useActionState(requestApproval.bind(null, target), {});
  if (status === "approved") return children;
  const operation = target.operation === "edit" ? t.edit : t.approvalDelete;
  const waiting = status === "pending" || state.submitted;

  return (
    <form action={action} className="approval-gate" aria-label={operation}>
      <strong>{operation}</strong>
      <p>{status === "rejected" ? t.approvalRejected : status === "used" ? t.approvalUsed : waiting ? t.approvalPending : t.approvalRequired}</p>
      {state.error && <p className="form-error" role="alert">{t[state.error]}</p>}
      {waiting && status !== "rejected" && status !== "used"
        ? <button type="button" className="button-secondary" onClick={() => router.refresh()}>{t.refreshApproval}</button>
        : !status && <button type="submit" className="button-primary" disabled={pending}>{t.requestApproval}</button>}
    </form>
  );
}
