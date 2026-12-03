import { redirect } from "next/navigation";
import { isWorkerId, workerListUrl } from "@/lib/workers";

export default async function EditWorkerPage({ params }: PageProps<"/dashboard/workers/[id]">) {
  const { id } = await params;
  redirect(workerListUrl(undefined, isWorkerId(id) ? id : undefined));
}
