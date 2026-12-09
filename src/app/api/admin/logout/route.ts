import { NextResponse } from "next/server";
import { ADMIN_COOKIE, cookieOptions } from "@/lib/auth";

export async function POST(req: Request) {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, "", { ...cookieOptions(req, 0), maxAge: 0 });
  return res;
}
