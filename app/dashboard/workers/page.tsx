import { Plus, UsersRound } from "lucide-react";
import Link from "next/link";
import { getLocale } from "@/lib/locale";
import { messages } from "@/lib/messages";
import { listWorkers, requireDirector } from "@/lib/worker-data";
import { workerStatus } from "@/lib/workers";

export async function generateMetadata() {
  return { title: messages[await getLocale()].workers };
}

const pageSize = 25;

export default async function WorkersPage({ searchParams }: PageProps<"/dashboard/workers">) {
  await requireDirector();
  const [locale, params] = await Promise.all([getLocale(), searchParams]);
  const t = messages[locale];
  const parsed = typeof params.page === "string" && /^\d{1,5}$/.test(params.page) ? Number(params.page) : 1;
  const page = Math.max(1, parsed);
  const workers = await listWorkers(page, pageSize);
  const date = new Intl.DateTimeFormat(locale === "uz" ? "uz-Latn-UZ" : "ru-RU", {
    dateStyle: "medium", timeZone: "UTC",
  });

  return (
    <section className="workers-page" aria-labelledby="workers-heading">
      <header className="dashboard-heading workers-heading">
        <div>
          <h1 id="workers-heading">{t.workers}</h1>
          <p className="intro">{t.workersDescription}</p>
        </div>
        <Link className="button-link button-primary" href="/dashboard/workers/new">
          <Plus size={17} aria-hidden="true" /> {t.addWorker}
        </Link>
      </header>
      {workers.length === 0 ? (
        <div className="workers-empty"><UsersRound aria-hidden="true" /> <p>{t.emptyWorkers}</p></div>
      ) : (
        <div className="worker-table-wrap" tabIndex={0} role="region" aria-label={t.workers}>
          <table className="worker-table">
            <thead>
              <tr><th scope="col">{t.fullName}</th><th scope="col">{t.role}</th>
              <th scope="col">{t.startDate}</th><th scope="col">{t.endDate}</th><th scope="col">{t.status}</th></tr>
            </thead>
            <tbody>
              {workers.slice(0, pageSize).map((worker) => {
                const status = workerStatus(worker);
                return (
                  <tr key={worker._id}>
                    <th scope="row"><Link href={`/dashboard/workers/${worker._id}`} className="text-link">{worker.fullName}</Link></th>
                    <td>{t[worker.role]}</td>
                    <td>{date.format(new Date(worker.startDate))}</td>
                    <td>{worker.endDate ? date.format(new Date(worker.endDate)) : t.ongoing}</td>
                    <td><span className="worker-status" data-status={status}>{t[status]}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {(page > 1 || workers.length > pageSize) && (
        <nav className="worker-pagination" aria-label={t.page}>
          {page > 1 && <Link className="button-link button-secondary" href={`?page=${page - 1}`}>{t.previous}</Link>}
          <span>{t.page} {page}</span>
          {workers.length > pageSize && <Link className="button-link button-secondary" href={`?page=${page + 1}`}>{t.next}</Link>}
        </nav>
      )}
    </section>
  );
}
