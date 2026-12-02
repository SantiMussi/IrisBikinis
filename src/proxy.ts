import { NextResponse, type NextRequest } from "next/server";

// Chequeo optimista: sin cookie no se entra al panel. La validación real contra
// la base la hace requireAdmin() en cada página y acción del admin.
const COOKIE = process.env.NODE_ENV === "production" ? "__Host-iris_admin" : "iris_admin";

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/login")) {
    if (!req.cookies.has(COOKIE)) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*"] };
