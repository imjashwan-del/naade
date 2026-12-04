import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const COOKIE_NAME = "naade_admin_session";

function getSecretKey() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret && process.env.NODE_ENV === "production") {
    throw new Error("ADMIN_SESSION_SECRET must be configured in production");
  }
  return new TextEncoder().encode(secret || "naade-dev-secret-change-me");
}

async function hasValidSession(req: NextRequest) {
  const token = req.cookies.get(COOKIE_NAME)?.value;
  if (!token) return false;
  try {
    await jwtVerify(token, getSecretKey());
    return true;
  } catch {
    return false;
  }
}

const NOINDEX_PREFIXES = [
  "/admin",
  "/api",
  "/cart",
  "/checkout",
  "/order-confirmation",
  "/order-status",
  "/track-order",
  "/uploads",
];

const BLOCKED_DIRECTORY_EXACT = new Set([
  "/images",
  "/images/",
  "/uploads",
  "/uploads/",
  "/api",
  "/api/",
  "/docs",
  "/docs/",
  "/scripts",
  "/scripts/",
  "/src",
  "/src/",
  "/drizzle",
  "/drizzle/",
  "/supabase",
  "/supabase/",
]);

const BLOCKED_SENSITIVE_PREFIXES = [
  "/.env",
  "/.git",
  "/.vercel",
  "/docs/",
  "/scripts/",
  "/src/",
  "/drizzle/",
  "/supabase/",
];

function shouldNoIndex(pathname: string) {
  return NOINDEX_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const host =
    req.headers.get("x-forwarded-host") ||
    req.headers.get("host") ||
    req.nextUrl.host;

  // 1. Automatic 308 Permanent Redirect from *.vercel.app or www to https://naade.shop
  if (
    process.env.NODE_ENV === "production" &&
    host &&
    !host.includes("localhost") &&
    (host.endsWith(".vercel.app") || host === "www.naade.shop")
  ) {
    const redirectUrl = new URL(`https://naade.shop${pathname}${search}`);
    return NextResponse.redirect(redirectUrl, { status: 308 });
  }

  // 2. Block bare directory listings & hidden/internal repo directory probes
  const lowerPath = pathname.toLowerCase();
  if (
    BLOCKED_DIRECTORY_EXACT.has(lowerPath) ||
    BLOCKED_SENSITIVE_PREFIXES.some((prefix) => lowerPath.startsWith(prefix))
  ) {
    return new NextResponse("Not Found", {
      status: 404,
      headers: {
        "X-Robots-Tag": "noindex, nofollow, noarchive",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  // 3. Admin Authentication Guards
  const isAdminPage =
    pathname.startsWith("/admin") && pathname !== "/admin/login";
  const isAdminApi =
    pathname.startsWith("/api/admin") &&
    !pathname.startsWith("/api/admin/login");

  if (isAdminPage || isAdminApi) {
    const authed = await hasValidSession(req);
    if (!authed) {
      if (isAdminApi) {
        return NextResponse.json(
          { error: "Unauthorized" },
          {
            status: 401,
            headers: {
              "X-Robots-Tag": "noindex, nofollow, noarchive",
              "Cache-Control": "no-store",
            },
          },
        );
      }
      const loginUrl = new URL("/admin/login", req.url);
      const res = NextResponse.redirect(loginUrl);
      res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
      return res;
    }
  }

  const response = NextResponse.next();
  if (shouldNoIndex(pathname)) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, icon.svg, robots.txt, sitemap.xml
     */
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|icon.png|apple-icon.png|icon|apple-icon|robots.txt|sitemap.xml).*)",
  ],
};
