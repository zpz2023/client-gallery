import { NextRequest, NextResponse } from "next/server";
import { getStored, photoPath, logActivity } from "@/lib/store";
import { hasGalleryAccess } from "@/lib/auth";
import { ZipArchive } from "archiver";
import fs from "node:fs";
import { Readable } from "node:stream";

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
  const favoriteListId = searchParams.get("favoriteListId");
  const setId = searchParams.get("setId");
  const clientEmail = searchParams.get("clientEmail");
  
  let photosToDownload = gallery.photos;
  let zipName = `${gallery.slug}.zip`;
  
  if (favoriteListId) {
    const favoriteList = gallery.favoriteLists?.find((l) => l.id === favoriteListId);
    if (!favoriteList) {
      return NextResponse.json({ error: "Favorite list not found" }, { status: 404 });
    }
    
    const favoritePhotoIds = favoriteList.items.map((item) => item.photoId);
    photosToDownload = gallery.photos.filter((p) => favoritePhotoIds.includes(p.file));
    zipName = `${gallery.slug}-${favoriteList.name.replace(/[^a-zA-Z0-9-]/g, "-")}.zip`;
  } else if (setId) {
    const set = gallery.sets?.find((s) => s.id === setId);
    if (!set) {
      return NextResponse.json({ error: "Set not found" }, { status: 404 });
    }
    
    photosToDownload = gallery.photos.filter((p) => set.photoIds.includes(p.file));
    zipName = `${gallery.slug}-${set.name.replace(/[^a-zA-Z0-9-]/g, "-")}.zip`;
  }
  
  if (photosToDownload.length === 0) {
    return NextResponse.json({ error: "No photos to download" }, { status: 400 });
  }
  
  await logActivity(slug, {
    type: "download",
    clientEmail: clientEmail || undefined,
    metadata: {
      favoriteListId: favoriteListId || undefined,
      setId: setId || undefined,
      photoCount: photosToDownload.length,
    },
  });
  
  const archive = new ZipArchive({ zlib: { level: 0 } });
  
  for (const photo of photosToDownload) {
    const filePath = photoPath(slug, photo.file);
    if (fs.existsSync(filePath)) {
      archive.file(filePath, { name: photo.file });
    }
  }
  
  archive.finalize();
  
  const stream = Readable.toWeb(archive as never) as ReadableStream;
  
  return new NextResponse(stream, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${zipName}"`,
    },
  });
}
