import { approvals } from "@/lib/approval-data";
import { getSession } from "@/lib/session";

export async function GET() {
  const session = await getSession();
  if (session?.role !== "director") return new Response(null, { status: 404 });
  return Response.json({ count: await approvals().countDocuments({ status: "pending" }) },
    { headers: { "Cache-Control": "private, no-store" } });
}
