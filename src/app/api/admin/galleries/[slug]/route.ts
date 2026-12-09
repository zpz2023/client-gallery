import { NextResponse } from "next/server";
import { hashPassword, requireAdmin } from "@/lib/auth";
import { formatEventDate, summarize } from "@/lib/galleries";
import { getStored, updateStored } from "@/lib/store";

type Ctx = { params: Promise<{ slug: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { slug } = await params;
  const stored = await getStored(slug);
  if (!stored) return NextResponse.json({ error: "Gallery not found." }, { status: 404 });

  const photos = [...stored.photos].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }),
  );
  return NextResponse.json({
    gallery: {
      slug: stored.slug,
      title: stored.title,
      date: stored.date,
      photos,
      sets: stored.sets ?? [],
    },
  });
}

export async function PATCH(req: Request, { params }: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { slug } = await params;
  const body = await req.json().catch(() => ({}));

  const patch: { title?: string; date?: string; passwordHash?: string | null } = {};
  if (typeof body.title === "string" && body.title.trim()) patch.title = body.title.trim().slice(0, 120);
  if (typeof body.date === "string") patch.date = formatEventDate(body.date).slice(0, 60);
  if (body.password === null) {
    patch.passwordHash = null; // remove the password
  } else if (typeof body.password === "string") {
    if (body.password.length < 4) {
      return NextResponse.json({ error: "Use a password with at least 4 characters." }, { status: 400 });
    }
    patch.passwordHash = hashPassword(body.password);
  }

  const updated = await updateStored(slug, patch);
  if (!updated) return NextResponse.json({ error: "Gallery not found." }, { status: 404 });
  return NextResponse.json({ gallery: summarize(updated) });
}
