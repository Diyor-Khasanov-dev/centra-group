import { redirect } from "next/navigation";
import { workerListUrl } from "@/lib/workers";

export default function NewWorkerPage() {
  redirect(workerListUrl(undefined, "new"));
}
