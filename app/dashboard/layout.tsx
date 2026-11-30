import { redirect } from "next/navigation";
import { getDirectorSession } from "@/lib/session";
import { DashboardNav } from "./nav";

export default async function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  if (!(await getDirectorSession())) redirect("/");

  return (
    <div className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          Dargoh Residence
        </div>
        <DashboardNav />
      </aside>
      <main className="dashboard-content">{children}</main>
    </div>
  );
}
