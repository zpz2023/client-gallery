import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { coverFile } from "@/lib/galleries";
import { getStored, photoPath } from "@/lib/store";

const WIDTHS = [480, 800, 1200, 1600];

/**
 * Public, resized cover for the homepage. Only the cover is exposed, so password-protected
 * galleries can be listed without opening up their other photos. Hidden galleries need admin.
 */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const stored = await getStored(slug);
  const file = stored && coverFile(stored);
  if (!stored || !file || (stored.hidden && !(await isAdmin()))) {
    return new NextResponse("Not found", { status: 404 });
  }

  const query = new URL(req.url).searchParams;
  const requested = Number(query.get("w")) || 800;
  const versioned = query.get("v") === file;
  const width = WIDTHS.find((w) => w >= requested) ?? WIDTHS[WIDTHS.length - 1];
  const source = photoPath(slug, file);
  const cached = path.join(path.dirname(source), ".covers", `${file}-${width}.webp`);

  let data: Buffer;
  try {
    data = await fs.readFile(cached);
  } catch {
    try {
      data = await sharp(source).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
    } catch {
      return new NextResponse("Not found", { status: 404 });
    }
    await fs.mkdir(path.dirname(cached), { recursive: true });
    await fs.writeFile(cached, data);
  }

  return new NextResponse(data as unknown as BodyInit, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": stored.hidden
        ? "private, no-store"
        : versioned
          ? "public, max-age=31536000, immutable"
          : "public, max-age=60",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
