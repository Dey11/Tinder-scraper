import type { NextRequest } from "next/server";

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

const forwardedRequestHeaders = ["content-type", "cookie", "origin"] as const;

async function proxy(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  const backendOrigin =
    process.env.BACKEND_INTERNAL_URL ?? "http://localhost:3000";
  const backendUrl = new URL(
    `/api/${path.map(encodeURIComponent).join("/")}${request.nextUrl.search}`,
    backendOrigin,
  );
  const headers = new Headers();

  for (const name of forwardedRequestHeaders) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  try {
    const upstream = await fetch(backendUrl, {
      method: request.method,
      headers,
      body:
        request.method === "GET" || request.method === "HEAD"
          ? undefined
          : await request.arrayBuffer(),
      cache: "no-store",
    });

    return new Response(upstream.body, {
      status: upstream.status,
      headers: upstream.headers,
    });
  } catch {
    return Response.json(
      { message: "The application service is unavailable" },
      { status: 502 },
    );
  }
}

export const GET = proxy;
export const POST = proxy;
