import { redirect } from "next/navigation";
import { getDirectorSession } from "@/lib/session";
import { LoginForm } from "./login-form";

export default async function Home() {
  if (await getDirectorSession()) redirect("/dashboard");

  return (
    <main className="login">
      <div className="brand-panel">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          Dargoh Residence
        </div>
      </div>
      <section className="signin-panel" aria-labelledby="signin-heading">
        <div className="signin-content">
          <header>
            <p className="portal-label">Director portal</p>
            <h1 id="signin-heading">Sign in</h1>
            <p className="intro">Enter your credentials to access the dashboard.</p>
          </header>
          <LoginForm />
        </div>
      </section>
    </main>
  );
}
