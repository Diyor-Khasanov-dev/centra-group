import { redirect } from "next/navigation";
import { initialDirectorUsername } from "@/lib/director.mjs";
import { getDirectorSession } from "@/lib/session";
import { CredentialsForm } from "./form";

export const metadata = { title: "Credentials | Dargoh Residence" };

export default async function CredentialsPage() {
  const session = await getDirectorSession();
  if (!session) redirect("/");

  return (
    <section className="credentials" aria-labelledby="credentials-heading">
      <header>
        <p className="portal-label">Account settings</p>
        <h1 id="credentials-heading">Credentials</h1>
        <p className="intro">Change your username, password, or both.</p>
      </header>
      <CredentialsForm username={session.username ?? initialDirectorUsername} />
    </section>
  );
}
