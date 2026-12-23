import type { NextRequest } from "next/server";
import { handlers } from "@/auth";

export const { POST } = handlers;

/** The staff token stays on this server. Pages get the session without it, so a script in the page cannot steal it. */
export async function GET(req: NextRequest) {
  const response = await handlers.GET(req);
  if (!req.nextUrl.pathname.endsWith("/session") || !response.ok) return response;
  const session = await response.json();
  if (session && typeof session === "object") delete session.accessToken;
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  return new Response(JSON.stringify(session), { status: response.status, headers });
}
