import { WarehouseOverview } from "./warehouse/overview";
import { financePath } from "@/lib/finance";
import { redirect } from "next/navigation";
import { getLocale } from "@/lib/locale";
import { messages } from "@/lib/messages";
import { getSession } from "@/lib/session";

export async function generateMetadata() {
  return { title: messages[await getLocale()].dashboard };
}

export default async function Dashboard() {
  const [session, locale] = await Promise.all([getSession(), getLocale()]);
  if (!session) redirect("/");
  if (session.role === "director") redirect(financePath);
  const t = messages[locale];
  if (session.role === "warehouseman") return <WarehouseOverview locale={locale} />;

  return (
    <div className="dashboard-heading dashboard-welcome">
      <h1>{`${t.hello}, ${session.fullName ?? t[session.role]}.`}</h1>
      <p className="intro">{t[session.role]}</p>
    </div>
  );
}
