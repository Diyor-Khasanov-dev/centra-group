import { redirect } from "next/navigation";
import { getLocale } from "@/lib/locale";
import { getSession } from "@/lib/session";
import { LanguageSwitch } from "../language-switch";
import { DashboardShell } from "./nav";

export default async function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [session, locale] = await Promise.all([getSession(), getLocale()]);
  if (!session) redirect("/");

  return (
    <DashboardShell locale={locale} role={session.role} fullName={session.role === "director" ? undefined : session.fullName} languageSwitch={<LanguageSwitch locale={locale} short />}>
      {children}
    </DashboardShell>
  );
}
