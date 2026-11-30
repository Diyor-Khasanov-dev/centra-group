import { redirect } from "next/navigation";
import { hasDirectorSession } from "@/lib/session";

export const metadata = { title: "Dashboard | Centra Group" };

export default async function Dashboard() {
  if (!(await hasDirectorSession())) redirect("/");

  return (
    <main className="dashboard">
      <h1>Hello, Director.</h1>
    </main>
  );
}
