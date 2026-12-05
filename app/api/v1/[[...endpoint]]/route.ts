import { handleApi } from "@/lib/client-api/handlers";

export const runtime = "nodejs";

async function dispatch(request: Request, context: RouteContext<"/api/v1/[[...endpoint]]">) {
  const { endpoint } = await context.params;
  const response = await handleApi(request, endpoint?.join("/") ?? "");
  if (request.method !== "HEAD") return response;
  await response.body?.cancel();
  return new Response(null, { status: response.status, headers: response.headers });
}

export { dispatch as GET, dispatch as HEAD, dispatch as OPTIONS, dispatch as POST,
  dispatch as PUT, dispatch as PATCH, dispatch as DELETE };
