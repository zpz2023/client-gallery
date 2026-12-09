import { NextResponse } from "next/server";
import {
  GALLERY_DAYS,
  cookieOptions,
  createGalleryToken,
  galleryCookieName,
  sleep,
  verifyPassword,
} from "@/lib/auth";
import { getStored } from "@/lib/store";

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const body = await req.json().catch(() => ({}));
  const stored = await getStored(slug);

  if (!stored?.passwordHash) return NextResponse.json({ ok: true });

  if (typeof body.password !== "string" || !verifyPassword(body.password, stored.passwordHash)) {
    await sleep(600); // slows down guessing
    return NextResponse.json({ error: "That password isn't right." }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(
    galleryCookieName(slug),
    createGalleryToken(slug, stored.passwordHash),
    cookieOptions(req, GALLERY_DAYS),
  );
  return res;
}
