import { NextRequest, NextResponse } from "next/server";
import { addSet, getStored, updateSet, deleteSet } from "@/lib/store";
import { hasGalleryAccess } from "@/lib/auth";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const gallery = await getStored(slug);
  
  if (!gallery) {
    return NextResponse.json({ error: "Gallery not found" }, { status: 404 });
  }
  
  const passwordHash = gallery.passwordHash;
  if (!(await hasGalleryAccess(slug, passwordHash))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  
  return NextResponse.json({ sets: gallery.sets || [] });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const gallery = await getStored(slug);
  
  if (!gallery) {
    return NextResponse.json({ error: "Gallery not found" }, { status: 404 });
  }
  
  const passwordHash = gallery.passwordHash;
  if (!(await hasGalleryAccess(slug, passwordHash))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  
  const body = await request.json();
  const { name, description } = body;
  
  if (!name || typeof name !== "string") {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }
  
  const set = await addSet(slug, name, description);
  
  if (!set) {
    return NextResponse.json({ error: "Failed to create set" }, { status: 500 });
  }
  
  return NextResponse.json({ set });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const gallery = await getStored(slug);
  
  if (!gallery) {
    return NextResponse.json({ error: "Gallery not found" }, { status: 404 });
  }
  
  const passwordHash = gallery.passwordHash;
  if (!(await hasGalleryAccess(slug, passwordHash))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  
  const body = await request.json();
  const { setId, name, description, photoIds } = body;
  
  if (!setId || typeof setId !== "string") {
    return NextResponse.json({ error: "Set ID is required" }, { status: 400 });
  }
  
  const set = await updateSet(slug, setId, { name, description, photoIds });
  
  if (!set) {
    return NextResponse.json({ error: "Set not found" }, { status: 404 });
  }
  
  return NextResponse.json({ set });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const gallery = await getStored(slug);
  
  if (!gallery) {
    return NextResponse.json({ error: "Gallery not found" }, { status: 404 });
  }
  
  const passwordHash = gallery.passwordHash;
  if (!(await hasGalleryAccess(slug, passwordHash))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  
  const { searchParams } = new URL(request.url);
  const setId = searchParams.get("setId");
  
  if (!setId) {
    return NextResponse.json({ error: "Set ID is required" }, { status: 400 });
  }
  
  const success = await deleteSet(slug, setId);
  
  if (!success) {
    return NextResponse.json({ error: "Set not found" }, { status: 404 });
  }
  
  return NextResponse.json({ success: true });
}
