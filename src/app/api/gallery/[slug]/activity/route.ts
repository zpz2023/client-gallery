import { NextRequest, NextResponse } from "next/server";
import { getStored, logActivity } from "@/lib/store";
import { hasGalleryAccess, isAdmin } from "@/lib/auth";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  
  const gallery = await getStored(slug);
  if (!gallery) {
    return NextResponse.json({ error: "Gallery not found" }, { status: 404 });
  }
  
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const limit = parseInt(searchParams.get("limit") || "100");
  
  let logs = gallery.activityLog || [];
  
  if (type) {
    logs = logs.filter((log) => log.type === type);
  }
  
  logs = logs.slice(-limit).reverse();
  
  const stats = {
    totalViews: gallery.activityLog?.filter((l) => l.type === "view").length || 0,
    totalDownloads: gallery.activityLog?.filter((l) => l.type === "download").length || 0,
    totalFavorites: gallery.activityLog?.filter((l) => l.type === "favorite").length || 0,
    uniqueVisitors: new Set(gallery.activityLog?.map((l) => l.clientEmail).filter(Boolean)).size,
    favoriteLists: gallery.favoriteLists?.length || 0,
    submittedLists: gallery.favoriteLists?.filter((l) => l.submitted).length || 0,
  };
  
  return NextResponse.json({ logs, stats });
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
  const { type, clientEmail, photoId, metadata } = body;
  
  if (!type) {
    return NextResponse.json({ error: "Activity type is required" }, { status: 400 });
  }
  
  await logActivity(slug, { type, clientEmail, photoId, metadata });
  
  return NextResponse.json({ success: true });
}
