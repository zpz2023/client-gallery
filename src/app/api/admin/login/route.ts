import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE,
  adminConfigured,
  checkAdminPassword,
  cookieOptions,
  createAdminToken,
  sleep,
} from "@/lib/auth";

export async function POST(req: Request) {
  if (!adminConfigured()) {
    return NextResponse.json({ error: "ADMIN_PASSWORD is not set on the server." }, { status: 503 });
  }
  const body = await req.json().catch(() => ({}));
  if (typeof body.password !== "string" || !checkAdminPassword(body.password)) {
    await sleep(600); // slows down guessing
    return NextResponse.json({ error: "That password isn't right." }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, createAdminToken(), cookieOptions(req, 7));
  return res;
}
