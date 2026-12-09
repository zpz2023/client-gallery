import { NextRequest, NextResponse } from "next/server";
import { addSet, getStored, updateSet, deleteSet, reorderSets } from "@/lib/store";
import { hasGalleryAccess, requireAdmin } from "@/lib/auth";

type Ctx = { params: Promise<{ slug: string }> };

export async function GET(_request: NextRequest, { params }: Ctx) {
  const { slug } = await params;
  const gallery = await getStored(slug);
  if (!gallery) {
    return NextResponse.json({ error: "Gallery not found" }, { status: 404 });
  }
  if (!(await hasGalleryAccess(slug, gallery.passwordHash))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ sets: gallery.sets || [] });
}

export async function POST(request: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { slug } = await params;

  const body = await request.json().catch(() => ({}));
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 60) : "";
  if (!name) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }
  const description = typeof body.description === "string" ? body.description.slice(0, 500) : undefined;

  const set = await addSet(slug, name, description);
  if (!set) {
    return NextResponse.json({ error: "Gallery not found" }, { status: 404 });
  }
  return NextResponse.json({ set });
}

export async function PATCH(request: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { slug } = await params;

  const body = await request.json().catch(() => ({}));
  const { setId, name, description, photoIds, order } = body;

  if (Array.isArray(order)) {
    const sets = await reorderSets(
      slug,
      order.filter((id: unknown): id is string => typeof id === "string"),
    );
    if (!sets) return NextResponse.json({ error: "Gallery not found" }, { status: 404 });
    return NextResponse.json({ sets });
  }

  if (!setId || typeof setId !== "string") {
    return NextResponse.json({ error: "Set ID is required" }, { status: 400 });
  }

  const set = await updateSet(slug, setId, {
    name: typeof name === "string" && name.trim() ? name.trim().slice(0, 60) : undefined,
    description: typeof description === "string" ? description.slice(0, 500) : undefined,
    photoIds: Array.isArray(photoIds) ? photoIds.filter((id): id is string => typeof id === "string") : undefined,
  });
  if (!set) {
    return NextResponse.json({ error: "Set not found" }, { status: 404 });
  }
  return NextResponse.json({ set });
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { slug } = await params;

  const setId = new URL(request.url).searchParams.get("setId");
  if (!setId) {
    return NextResponse.json({ error: "Set ID is required" }, { status: 400 });
  }
  if (!(await deleteSet(slug, setId))) {
    return NextResponse.json({ error: "Set not found" }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
