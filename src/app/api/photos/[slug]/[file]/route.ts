import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { hasGalleryAccess } from "@/lib/auth";
import { MIME_BY_EXT, getStored, photoPath } from "@/lib/store";

type Ctx = { params: Promise<{ slug: string; file: string }> };

/** Uploaded photos are served here so the gallery password protects the images too. */
export async function GET(_req: Request, { params }: Ctx) {
  const { slug, file } = await params;
  const stored = await getStored(slug);
  if (!stored || !stored.photos.some((p) => p.file === file)) {
    return new NextResponse("Not found", { status: 404 });
  }
  if (!(await hasGalleryAccess(slug, stored.passwordHash))) {
    return new NextResponse("Password required", { status: 401 });
  }

  let data: Buffer;
  try {
    data = await fs.readFile(photoPath(slug, file));
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }

  return new NextResponse(data as unknown as BodyInit, {
    headers: {
      "Content-Type": MIME_BY_EXT[path.extname(file).toLowerCase()] ?? "application/octet-stream",
      "Cache-Control": stored.passwordHash ? "private, max-age=86400" : "public, max-age=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
