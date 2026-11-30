import { notFound } from "next/navigation";
import { getLocale } from "@/lib/locale";
import { messages } from "@/lib/messages";
import { findWorker, requireDirector } from "@/lib/worker-data";
import { employmentToday, workerStatus } from "@/lib/workers";
import { WorkerAccess, WorkerForm } from "../worker-form";

export async function generateMetadata() {
  return { title: messages[await getLocale()].editWorker };
}

export default async function EditWorkerPage({ params }: PageProps<"/dashboard/workers/[id]">) {
  await requireDirector();
  const [{ id }, locale] = await Promise.all([params, getLocale()]);
  const worker = await findWorker(id);
  if (!worker) notFound();
  const status = workerStatus(worker);

  return (
    <section>
      <header className="dashboard-heading workers-heading">
        <h1>{messages[locale].editWorker}</h1>
        <span className="worker-status" data-status={status}>{messages[locale][status]}</span>
      </header>
      <WorkerForm key={worker.revision} locale={locale} worker={worker} today={employmentToday()} />
      <WorkerAccess key={worker.revision} locale={locale} worker={worker} />
    </section>
  );
}
