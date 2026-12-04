import Link from "next/link";
import { debtUrl } from "@/lib/debts";
import { requestsUrl } from "@/lib/warehouse-requests";
import { approvals } from "@/lib/approval-data";
import { getLocale } from "@/lib/locale";
import { messages } from "@/lib/messages";
import { requireDirector } from "@/lib/worker-data";
import { decideApproval } from "./actions";

export default async function ApprovalsPage() {
  await requireDirector();
  const [locale, pending, recent] = await Promise.all([
    getLocale(),
    approvals().find({ status: "pending" }).sort({ requestedAt: 1 }).limit(100).toArray(),
    approvals().find({ status: { $ne: "pending" } }).sort({ decidedAt: -1 }).limit(30).toArray(),
  ]);
  const t = messages[locale];
  const date = new Intl.DateTimeFormat(locale === "ru" ? "ru-RU" : "uz-Latn-UZ", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tashkent" });
  const status = { approved: t.approvalApproved, pending: t.approvalPending, rejected: t.approvalRejected, used: t.approvalUsed };

  return (
    <section aria-labelledby="approvals-heading">
      <header className="dashboard-heading">
        <h1 id="approvals-heading">{t.approvals}</h1>
        <p className="intro">{t.approvalsIntro}</p>
      </header>
      <div className="approval-list">
        {pending.length === 0 && <p className="workers-empty">{t.noApprovals}</p>}
        {[...pending, ...recent].map((request) => (
          <article key={request._id} className="finance-card approval-card">
            <div>
              <h2>{(request.scope === "request" || request.scope === "debt") && request.status === "pending"
                ? <Link className="text-link" href={request.scope === "debt" ? debtUrl(undefined, request.id) : requestsUrl(1, request.id)}>{request.title}</Link> : request.title}</h2>
              <p className="field-help">{request.scope === "finance" ? t.finance : request.scope === "supply" ? t.supply : request.scope === "request" ? t.requests : request.scope === "debt" ? t.debts : t.warehouse} · {request.operation === "edit" ? t.edit : t.approvalDelete} · {request.actorName}</p>
              <p className="field-help">{date.format(request.requestedAt)}</p>
            </div>
            {request.status === "pending" ? (
              <form action={decideApproval} className="finance-toolbar">
                <input type="hidden" name="id" value={request._id} />
                <button type="submit" name="decision" value="rejected" className="button-secondary">{t.rejectApproval}</button>
                <button type="submit" name="decision" value="approved" className="button-primary">{t.approveRequest}</button>
              </form>
            ) : <p className="field-help">{status[request.status]}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}
