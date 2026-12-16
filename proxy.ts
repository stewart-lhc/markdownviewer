import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const accept = request.headers.get("accept") ?? "";

  if (accept.toLowerCase().includes("text/markdown")) {
    const pathname = request.nextUrl.pathname;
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
  matcher: ["/", "/zh-CN"]
};
