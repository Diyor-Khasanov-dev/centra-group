import Link from "next/link";
import { getLocale } from "@/lib/locale";
import { messages } from "@/lib/messages";

export default async function DashboardNotFound() {
  const t = messages[await getLocale()];
  return (
    <section className="dashboard-heading">
      <h1>{t.unavailable}</h1>
      <Link className="text-link" href="/dashboard">{t.goHome}</Link>
    </section>
  );
}
