import { NextRequest, NextResponse } from "next/server";
import { COOKIE, isValidToken } from "@/lib/auth";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  // APP_PASSWORD 가 없으면 비밀번호 없이 접속 (다시 넣으면 로그인 복구)
  if (!process.env.APP_PASSWORD) {
    return pathname === "/login" ? NextResponse.redirect(new URL("/", req.url)) : NextResponse.next();
  }
  if (pathname === "/login" || pathname === "/api/login") return NextResponse.next();
  if (await isValidToken(req.cookies.get(COOKIE)?.value)) return NextResponse.next();
  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  return NextResponse.redirect(new URL("/login", req.url));
}

export const config = { matcher: ["/((?!_next/|favicon.ico|icon.png|apple-icon.png).*)"] };
