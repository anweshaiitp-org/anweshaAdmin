import { NextResponse } from "next/server";
import { auth } from "./auth";

const ALLOWED_ROLES = [
  "MODERATOR",
  "ADMIN",
  "SUPER_ADMIN",
  "VOLUNTEER",
  "ACCOMMODATION_ADMIN",
];

export default auth(async(req) => {
  const { nextUrl } = req;

  const session = req.auth;
  const isLoggedIn = !!session;
  const role = session?.user?.role;

  const isLoginRoute = nextUrl.pathname === "/login";
  const isApiAuthRoute = nextUrl.pathname.startsWith("/api");
  const publicRoutes = ["/loading", "/loadings", "/not-found", "/unauthorised", "/unauthorized","/accept-invite"];
  const isPublicRoute = publicRoutes.includes(nextUrl.pathname);

  if (isApiAuthRoute) {
    return NextResponse.next();
  }

  // Allow public pages
  if (isPublicRoute) {
    return NextResponse.next();
  }

  // Allow login page for unauthenticated users
  if (isLoginRoute) {
    if (isLoggedIn && role && ALLOWED_ROLES.includes(role)) {
      return NextResponse.redirect(new URL("/", nextUrl));
    }

    return NextResponse.next();
  }

  // Protected routes
  if (!isLoggedIn) {
    return NextResponse.redirect(new URL("/login", nextUrl));
  }

  // Roles management is strictly accessible only to SUPER_ADMIN
  if (nextUrl.pathname.startsWith("/admin/roles") && role !== "SUPER_ADMIN") {
    return NextResponse.redirect(new URL("/unauthorised?permission=roles:manage", nextUrl));
  }

  // Logged in but not allowed (e.g. regular participant / USER)
  if (!role || role === "USER") {
    const response = NextResponse.redirect(new URL("/unauthorised", nextUrl));
    return response;
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico)$).*)",
  ],
};
