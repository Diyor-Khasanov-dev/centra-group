import Link from "next/link";
import { Bell } from "lucide-react";
import { activity } from "@/lib/activity";
import { debtUrl } from "@/lib/debts";
import { financePath } from "@/lib/finance";
import { getLocale } from "@/lib/locale";
import { messages } from "@/lib/messages";
import { productUrl, warehousePath } from "@/lib/warehouse";
import { requireDirector } from "@/lib/worker-data";
import { markActivityRead } from "./actions";

export async function generateMetadata() {
  return { title: messages[await getLocale()].notifications };
}

export default async function Notifications({ searchParams }: PageProps<"/dashboard/notifications">) {
  await requireDirector();
  const [locale, params] = await Promise.all([getLocale(), searchParams]);
  const t = messages[locale];
  const page = typeof params.page === "string" && /^\d{1,5}$/.test(params.page) ? Math.max(1, Number(params.page)) : 1;
  const size = 30;
  const through = new Date();
  const events = await activity().find({ createdAt: { $lte: through } }).sort({ _id: -1 })
    .skip((page - 1) * size).limit(size + 1).toArray();
  const date = new Intl.DateTimeFormat(locale === "uz" ? "uz-Latn-UZ" : "ru-RU", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tashkent",
  });

  return (
    <section aria-labelledby="notifications-heading">
      <header className="dashboard-heading workers-heading">
        <h1 id="notifications-heading">{t.notifications}</h1>
        {events.length > 0 && <form action={markActivityRead}>
          <input type="hidden" name="through" value={through.toISOString()} />
          <button className="button-secondary" type="submit">{t.markAllRead}</button>
        </form>}
      </header>
      {events.length ? <ul className="activity-list">
        {events.slice(0, size).map((event) => <li key={event._id.toHexString()}>
          <div>
            <p className="activity-event-title">{t[event.change]}{event.count !== undefined ? ` · ${event.count}` : ""}
              {!event.readAt && <span className="worker-status" data-status="scheduled">{t.activityUnread}</span>}
            </p>
            {event.title && <strong>{event.title}</strong>}
            <p className="field-help">{t[event.area]} · {event.actorName ?? t[event.actorRole]}</p>
          </div>
          <div className="activity-event-meta">
            <time dateTime={event.createdAt.toISOString()} className="field-help">{date.format(event.createdAt)}</time>
            <Link className="text-link" href={event.area === "finance" ? financePath : event.area === "debts" ? debtUrl(undefined, event.debtId) : event.productId ? productUrl(event.productId, event.change === "activityMinimumRequired" ? "minimum" : undefined) : warehousePath}>
              {event.change === "activityMinimumRequired" ? t.setMinimum : t[event.area]}
            </Link>
          </div>
        </li>)}
      </ul> : <div className="workers-empty"><Bell aria-hidden="true" /><p>{t.noActivity}</p></div>}
      {(page > 1 || events.length > size) && <nav className="records-pagination" aria-label={t.page}>
        {page > 1 && <Link href={`?page=${page - 1}`} className="button-link button-secondary">{t.previous}</Link>}
        <span>{t.page} {page}</span>
        {events.length > size && <Link href={`?page=${page + 1}`} className="button-link button-secondary">{t.next}</Link>}
      </nav>}
    </section>
  );
}
