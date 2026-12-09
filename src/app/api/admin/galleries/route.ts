import { NextResponse } from "next/server";
import { hashPassword, requireAdmin } from "@/lib/auth";
import { BRAND, cleanCategory, formatEventDate, reservedSlugs, summarize } from "@/lib/galleries";
import { createStored, listStored } from "@/lib/store";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  return NextResponse.json({ galleries: (await listStored()).map(summarize) });
}

export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const body = await req.json().catch(() => ({}));
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
  const date = typeof body.date === "string" ? formatEventDate(body.date).slice(0, 60) : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!title) return NextResponse.json({ error: "Add a gallery title." }, { status: 400 });
  if (password && password.length < 4) {
    return NextResponse.json({ error: "Use a password with at least 4 characters." }, { status: 400 });
  }

  const gallery = await createStored({
    brand: BRAND,
    title,
    date,
    passwordHash: password ? hashPassword(password) : undefined,
    category: typeof body.category === "string" ? cleanCategory(body.category) : undefined,
    reservedSlugs: reservedSlugs(),
  });
  return NextResponse.json({ gallery: summarize(gallery) }, { status: 201 });
}
