import { activity } from "@/lib/activity";
import { getSession } from "@/lib/session";

export async function GET() {
  if ((await getSession())?.role !== "director") return new Response(null, { status: 404 });
  return Response.json({ count: await activity().countDocuments({ readAt: { $exists: false } }, { limit: 100 }) },
    { headers: { "Cache-Control": "private, no-store" } });
}
