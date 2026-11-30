import { redirect } from "next/navigation";
import { getDirectorSession } from "@/lib/session";
import { DashboardShell } from "./nav";

export default async function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  if (!(await getDirectorSession())) redirect("/");
  return <DashboardShell>{children}</DashboardShell>;
}
