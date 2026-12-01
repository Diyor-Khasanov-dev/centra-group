import { redirect } from "next/navigation";
import { workerListUrl } from "@/lib/workers";

export default async function EditWorkerPage({ params }: PageProps<"/dashboard/workers/[id]">) {
  redirect(workerListUrl(undefined, (await params).id));
}
