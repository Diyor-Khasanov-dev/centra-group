import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  if (process.env.API_ONLY === "1") {
    return Response.json({ error: { code: "notFound" } }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }

  switch (request.nextUrl.pathname) {
    case "/dashboard/credentials":
      return NextResponse.redirect(new URL("/dashboard/settings", request.url));
    case "/dashboard/workers/new":
      return NextResponse.redirect(new URL("/dashboard/workers?worker=new", request.url));
    default:
      return NextResponse.next();
  }
}

export const config = { matcher: ["/", "/dashboard/:path*"] };
