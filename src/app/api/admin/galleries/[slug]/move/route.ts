import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { movePhotosToSet } from "@/lib/store";

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { slug } = await params;

  const body = await req.json().catch(() => ({}));
  const photoIds = Array.isArray(body.photoIds)
    ? body.photoIds.filter((id: unknown): id is string => typeof id === "string")
    : [];
  const setId = typeof body.setId === "string" ? body.setId : null;
  if (photoIds.length === 0) {
    return NextResponse.json({ error: "No photos to move." }, { status: 400 });
  }

  const sets = await movePhotosToSet(slug, photoIds, setId);
  if (!sets) return NextResponse.json({ error: "Gallery or set not found." }, { status: 404 });
  return NextResponse.json({ sets });
}
