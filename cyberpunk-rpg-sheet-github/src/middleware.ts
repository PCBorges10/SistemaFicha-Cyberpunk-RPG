import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const AUTH_ROUTES = ["/login", "/register"];
const PROTECTED_PREFIXES = ["/characters", "/sheet", "/gm"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api")) {
    return NextResponse.next();
  }

  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(
          cookiesToSet: {
            name: string;
            value: string;
            options?: CookieOptions;
          }[]
        ) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isAuthRoute = AUTH_ROUTES.some((route) => pathname.startsWith(route));
  const isProtectedRoute = PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );
  const isGmRoute = pathname === "/gm" || pathname.startsWith("/gm/");

  // 1. Visitante não logado em rota protegida -> /login
  if (!user && isProtectedRoute) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Verificar se o usuário é Mestre (GM)
  let isGM = false;
  if (user && (isAuthRoute || isGmRoute)) {
    const roles = Array.isArray(user.app_metadata?.roles)
      ? user.app_metadata.roles
      : [];
    isGM =
      user.app_metadata?.role === "gm" ||
      roles.includes("gm") ||
      roles.includes("admin");

    if (!isGM) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();
      isGM = profile?.role === "gm";
    }
  }

  // 2. Usuário já logado acessando /login ou /register -> redireciona por cargo
  if (user && isAuthRoute) {
    return NextResponse.redirect(
      new URL(isGM ? "/gm" : "/characters", request.url)
    );
  }

  // 3. Proteger /gm/** contra jogadores comuns
  if (user && isGmRoute && !isGM) {
    return NextResponse.rewrite(new URL("/unauthorized", request.url), {
      status: 403,
    });
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
