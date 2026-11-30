import { getLocale } from "@/lib/locale";
import { messages } from "@/lib/messages";
import { requireDirector } from "@/lib/worker-data";
import { employmentToday } from "@/lib/workers";
import { WorkerForm } from "../worker-form";

export async function generateMetadata() {
  return { title: messages[await getLocale()].addWorker };
}

export default async function NewWorkerPage() {
  await requireDirector();
  const locale = await getLocale();

  return (
    <section>
      <header className="dashboard-heading"><h1>{messages[locale].addWorker}</h1></header>
      <WorkerForm locale={locale} today={employmentToday()} />
    </section>
  );
}
