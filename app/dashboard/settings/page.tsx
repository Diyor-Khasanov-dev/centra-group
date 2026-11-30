import { redirect } from "next/navigation";
import { initialDirectorUsername } from "@/lib/director.mjs";
import { getDirectorSession } from "@/lib/session";
import { AccountSettings } from "./account-settings";

export const metadata = { title: "Settings | Dargoh Residence" };

export default async function SettingsPage() {
  const session = await getDirectorSession();
  if (!session) redirect("/");

  return (
    <section aria-labelledby="settings-heading">
      <header className="dashboard-heading">
        <h1 id="settings-heading">Settings</h1>
      </header>
      <AccountSettings username={session.username ?? initialDirectorUsername} />
    </section>
  );
}
