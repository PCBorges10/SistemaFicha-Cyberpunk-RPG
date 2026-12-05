import { NextResponse, type NextRequest } from "next/server";

const AUTH_ROUTES = ["/login", "/register"];
const PROTECTED_PREFIXES = ["/characters", "/sheet", "/gm"];

interface DecodedJwtPayload {
  exp?: number;
  app_metadata?: {
    roles?: string[];
  };
}

/**
 * Lightweight Edge-safe cookie reader for routing hints.
 * NOTE: Cryptographic verification and strict RBAC authorization are ALWAYS
 * enforced server-side on every Netlify Function API call via @netlify/identity getUser().
 */
function parseNfJwtCookie(token: string | undefined): {
  authenticated: boolean;
  isGM: boolean;
} {
  if (!token) return { authenticated: false, isGM: false };
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return { authenticated: false, isGM: false };
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const json = atob(padded);
    const payload = JSON.parse(json) as DecodedJwtPayload;

    if (typeof payload.exp === "number" && payload.exp * 1000 < Date.now()) {
      return { authenticated: false, isGM: false };
    }

    const roles = Array.isArray(payload.app_metadata?.roles)
      ? payload.app_metadata.roles
      : [];
    const isGM = roles.includes("gm") || roles.includes("admin");
    return { authenticated: true, isGM };
  } catch {
    return { authenticated: false, isGM: false };
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Never intercept Netlify internal routes or API functions
  if (pathname.startsWith("/.netlify") || pathname.startsWith("/api")) {
    return NextResponse.next();
  }

  const jwtCookie = request.cookies.get("nf_jwt")?.value;
  const { authenticated, isGM } = parseNfJwtCookie(jwtCookie);

  const isAuthRoute = AUTH_ROUTES.some((route) => pathname.startsWith(route));
  const isProtectedRoute = PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );
  const isGmRoute = pathname === "/gm" || pathname.startsWith("/gm/");

  // 1. Unauthenticated visitors on protected routes -> /login
  if (!authenticated && isProtectedRoute) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // 2. Authenticated visitors on /login or /register -> redirect by role
  if (authenticated && isAuthRoute) {
    return NextResponse.redirect(
      new URL(isGM ? "/gm" : "/characters", request.url)
    );
  }

  // 3. Protect /gm/** from non-GM users with HTTP 403 clearance screen
  if (authenticated && isGmRoute && !isGM) {
    return NextResponse.rewrite(new URL("/unauthorized", request.url), {
      status: 403,
    });
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
