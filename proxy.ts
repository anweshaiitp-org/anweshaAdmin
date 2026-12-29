import { NextResponse } from "next/server";
import { auth } from "./auth";

const PUBLIC_PATHS = ["/login", "/accept-invite", "/unauthorised"];

/**
 * Only decides who may enter the portal. What a staff member may do inside it is decided by the backend and shown on
 * the page itself, so nobody is sent away from the address they opened.
 */
export default auth((req) => {
  const { nextUrl } = req;
  const role = req.auth?.user?.role;

  if (PUBLIC_PATHS.includes(nextUrl.pathname)) {
    if (nextUrl.pathname === "/login" && role && role !== "USER") {
      return NextResponse.redirect(new URL("/admin", nextUrl));
    }
    return NextResponse.next();
  }

  if (!req.auth) {
    const login = new URL("/login", nextUrl);
    if (nextUrl.pathname !== "/") login.searchParams.set("callbackUrl", nextUrl.pathname + nextUrl.search);
    return NextResponse.redirect(login);
  }

  // A participant account: the address stays, the page explains
  if (!role || role === "USER") return NextResponse.rewrite(new URL("/unauthorised", nextUrl));

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico)$).*)"],
};
