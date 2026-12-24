import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (pathname === "/zh-cn" || pathname.startsWith("/zh-cn/")) {
    const url = request.nextUrl.clone();
    url.pathname = `/zh-CN${pathname.slice("/zh-cn".length)}`;
    return NextResponse.redirect(url, 308);
  }

  const accept = request.headers.get("accept") ?? "";

  if (accept.toLowerCase().includes("text/markdown")) {
    const target = pathname === "/zh-CN" || pathname === "/zh-CN/" ? "/index.zh-CN.md" : "/index.md";
    const response = NextResponse.rewrite(new URL(target, request.url));
    response.headers.set("Vary", "Accept");
    return response;
  }

  const response = NextResponse.next();
  response.headers.set("Vary", "Accept");
  return response;
}

export const config = {
  matcher: ["/", "/zh-CN", "/zh-cn", "/zh-cn/:path*"]
};
