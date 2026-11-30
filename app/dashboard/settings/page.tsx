import { redirect } from "next/navigation";
import { initialDirectorUsername } from "@/lib/director.mjs";
import { getLocale } from "@/lib/locale";
import { messages } from "@/lib/messages";
import { getSession } from "@/lib/session";
import { AccountSettings } from "./account-settings";

export async function generateMetadata() {
  return { title: messages[await getLocale()].settings };
}

export default async function SettingsPage() {
  const [session, locale] = await Promise.all([getSession(), getLocale()]);
  if (!session) redirect("/");

  return (
    <section aria-labelledby="settings-heading">
      <header className="dashboard-heading">
        <h1 id="settings-heading">{messages[locale].settings}</h1>
      </header>
      <AccountSettings username={session.username ?? initialDirectorUsername} locale={locale} />
    </section>
  );
}
