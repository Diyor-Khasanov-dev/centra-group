import { ExcelLink, FilterPanel, TableChoices } from "@/app/ui/table-controls";
import { tableUrl } from "@/lib/table-query";
import { ChevronRight, Plus, UsersRound } from "lucide-react";
import Link from "next/link";
import { getLocale } from "@/lib/locale";
import { messages } from "@/lib/messages";
import { findWorker, listWorkers, requireDirector } from "@/lib/worker-data";
import { employmentToday, isWorkerId, parseWorkerQuery, workerListUrl, workerStatus, workerOrders } from "@/lib/workers";

import { redirect } from "next/navigation";
import { WorkerFilters } from "./worker-filters";
import { RouteDialog } from "@/app/ui/route-dialog";
import { WorkerAccess, WorkerForm } from "./worker-form";

export async function generateMetadata() {
  return { title: messages[await getLocale()].workers };
}

const pageSize = 25;

export default async function WorkersPage({ searchParams }: PageProps<"/dashboard/workers">) {
  await requireDirector();
  const [locale, params] = await Promise.all([getLocale(), searchParams]);
  const t = messages[locale];
  const query = parseWorkerQuery(params);
  const { page } = query;
  const filtered = Boolean(query.q || query.role || query.status);
  const selection = typeof params.worker === "string" ? params.worker : null;
  const adding = selection === "new";
  const [workers, worker] = await Promise.all([
    listWorkers(query, pageSize),
    selection && isWorkerId(selection) ? findWorker(selection) : null,
  ]);
  const closeUrl = workerListUrl(query);
  if (selection && !adding && !worker) redirect(closeUrl);

  const date = new Intl.DateTimeFormat(locale === "uz" ? "uz-Latn-UZ" : "ru-RU", {
    dateStyle: "medium", timeZone: "UTC",
  });

  return (
    <section aria-labelledby="workers-heading">
      <header className="dashboard-heading workers-heading">
        <div>
          <h1 id="workers-heading" tabIndex={-1}>{t.workers}</h1>
          <p className="intro">{t.workersDescription}</p>
        </div>
        <div className="finance-toolbar">
        <ExcelLink href={tableUrl("/dashboard/workers/excel", { ...query, page: 1 })} label={t.excelExport} />
        <Link id="worker-trigger-new" href={workerListUrl(query, "new")} scroll={false} className="button-link button-primary">
          <Plus size={17} aria-hidden="true" /> {t.addWorker}
        </Link>
        </div>
      </header>
      {(workers.length > 0 || filtered) && (
        <FilterPanel label={t.tableFilters} activeLabel={(query.q || query.role || query.status) ? t.filtersActive : undefined}>
          <WorkerFilters key={workerListUrl({ ...query, page: 1 })} locale={locale} query={query} />
        </FilterPanel>
      )}
      <TableChoices label={t.sort} options={workerOrders.map((order) => ({
        label: t[order], href: workerListUrl({ ...query, order, page: 1 }), active: (query.order ?? "name") === order,
      }))} />
      {workers.length === 0 ? (
        <div className="workers-empty"><span className="workers-empty-icon"><UsersRound aria-hidden="true" /></span> <p>{filtered ? t.noMatches : t.emptyWorkers}</p></div>
      ) : (
        <div className="records-table-wrap" tabIndex={0} role="region" aria-label={t.workers}>
          <table className="records-table" role="table">
            <thead role="rowgroup">
              <tr role="row"><th scope="col" role="columnheader">{t.fullName}</th><th scope="col" role="columnheader">{t.role}</th>
              <th scope="col" role="columnheader">{t.startDate}</th><th scope="col" role="columnheader">{t.endDate}</th><th scope="col" role="columnheader">{t.status}</th></tr>
            </thead>
            <tbody role="rowgroup">
              {workers.slice(0, pageSize).map((worker) => {
                const status = workerStatus(worker);
                const name = worker.fullName || worker.username || t[worker.role];
                return (
                  <tr key={worker._id} role="row">
                    <th scope="row" role="rowheader"><Link id={`worker-trigger-${worker._id}`} href={workerListUrl(query, worker._id)} scroll={false} className="worker-name-link">
                      <span className="worker-initials" aria-hidden="true">{name.trim().split(/\s+/u).slice(0, 2).map((part) => Array.from(part)[0]).join("").toLocaleUpperCase(locale)}</span>
                      <span className="worker-name">{name}</span><ChevronRight size={15} aria-hidden="true" />
                    </Link></th>
                    <td role="cell"><span className="record-mobile-label" aria-hidden="true">{t.role}</span>{t[worker.role]}</td>
                    <td role="cell"><span className="record-mobile-label" aria-hidden="true">{t.startDate}</span>{worker.startDate ? date.format(new Date(worker.startDate)) : "—"}</td>
                    <td role="cell"><span className="record-mobile-label" aria-hidden="true">{t.endDate}</span>{worker.endDate ? date.format(new Date(worker.endDate)) : t.ongoing}</td>
                    <td role="cell"><span className="record-mobile-label" aria-hidden="true">{t.status}</span><span className="worker-status" data-status={status}>{t[status]}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {(page > 1 || workers.length > pageSize) && (
        <nav className="records-pagination" aria-label={t.page}>
          {page > 1 && <Link className="button-link button-secondary" href={workerListUrl({ ...query, page: page - 1 })}>{t.previous}</Link>}
          <span>{t.page} {page}</span>
          {workers.length > pageSize && <Link className="button-link button-secondary" href={workerListUrl({ ...query, page: page + 1 })}>{t.next}</Link>}
        </nav>
      )}
      {(adding || worker) && (
        <RouteDialog key={selection} title={worker ? t.editWorker : t.addWorker} closeLabel={t.close}
          closeUrl={closeUrl} fallbackTriggerId="workers-heading" queryParam="worker" triggerId={`worker-trigger-${selection}`}>
          {worker && <div className="worker-edit-status">
            <strong>{worker.fullName || worker.username || t[worker.role]}</strong>
            <span className="worker-status" data-status={workerStatus(worker)}>{t[workerStatus(worker)]}</span>
          </div>}
          <WorkerForm key={worker?.revision ?? "new"} locale={locale} worker={worker ?? undefined}
            today={employmentToday()} query={query} closeUrl={closeUrl} />
          {worker && <WorkerAccess key={`access-${worker.revision ?? 0}`} locale={locale} worker={worker} query={query} />}
        </RouteDialog>
      )}
    </section>
  );
}
