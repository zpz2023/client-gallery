import { NextRequest, NextResponse } from "next/server";
import { addFavoriteList, getStored, toggleFavorite, submitFavoriteList, logActivity } from "@/lib/store";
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
  
  const { searchParams } = new URL(request.url);
  const clientEmail = searchParams.get("clientEmail");
  
  let lists = gallery.favoriteLists || [];
  if (clientEmail) {
    lists = lists.filter((l) => l.clientEmail === clientEmail);
  }
  
  return NextResponse.json({ favoriteLists: lists });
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
  const { action, clientEmail, name, selectionLimit, listId, photoId, note } = body;
  
  if (action === "create") {
    if (!clientEmail || !name) {
      return NextResponse.json({ error: "Email and name are required" }, { status: 400 });
    }
    
    const list = await addFavoriteList(slug, clientEmail, name, selectionLimit);
    if (!list) {
      return NextResponse.json({ error: "Failed to create list" }, { status: 500 });
    }
    
    return NextResponse.json({ favoriteList: list });
  }
  
  if (action === "toggle") {
    if (!listId || !photoId) {
      return NextResponse.json({ error: "List ID and photo ID are required" }, { status: 400 });
    }
    
    const list = await toggleFavorite(slug, listId, photoId, note);
    if (!list) {
      return NextResponse.json({ error: "Failed to toggle favorite or limit reached" }, { status: 400 });
    }
    
    const isAdded = list.items.some((item) => item.photoId === photoId);
    await logActivity(slug, {
      type: isAdded ? "favorite" : "unfavorite",
      clientEmail,
      photoId,
      favoriteListId: listId,
    });
    
    return NextResponse.json({ favoriteList: list });
  }
  
  if (action === "submit") {
    if (!listId) {
      return NextResponse.json({ error: "List ID is required" }, { status: 400 });
    }
    
    const list = await submitFavoriteList(slug, listId);
    if (!list) {
      return NextResponse.json({ error: "List not found" }, { status: 404 });
    }
    
    return NextResponse.json({ favoriteList: list });
  }
  
  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
