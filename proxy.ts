import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const accept = request.headers.get("accept") ?? "";

  if (accept.toLowerCase().includes("text/markdown")) {
    return NextResponse.rewrite(new URL("/index.md", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: "/"
};
