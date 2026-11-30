import { redirect } from "next/navigation";
import { getDirectorSession } from "@/lib/session";

export const metadata = { title: "Dashboard | Dargoh Residence" };

export default async function Dashboard() {
  if (!(await getDirectorSession())) redirect("/");

  return (
    <div className="dashboard-greeting">
      <h1>Hello, Director.</h1>
    </div>
  );
}
