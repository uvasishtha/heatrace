import { NextResponse } from "next/server";
import { auth } from "@/auth";

const authenticatedProxy = auth((request) => {
  if (request.auth?.user) return NextResponse.next();
  if (request.nextUrl.pathname.startsWith("/api/")) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  const login = new URL("/login", request.url);
  login.searchParams.set("returnTo", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(login);
});

export default authenticatedProxy;

export const config = { matcher: ["/", "/deployments/:path*", "/services/:path*", "/regressions/:path*", "/usage/:path*", "/api/usage/:path*"] };
