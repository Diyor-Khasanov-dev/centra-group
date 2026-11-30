import Link from "next/link";
import { getLocale } from "@/lib/locale";
import { messages } from "@/lib/messages";

export default async function NotFound() {
  const t = messages[await getLocale()];
  return <main className="dashboard-content dashboard-heading"><h1>{t.unavailable}</h1><Link className="text-link" href="/">{t.goHome}</Link></main>;
}
