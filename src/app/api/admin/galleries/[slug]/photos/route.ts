import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { addPhoto, detectImage, getStored, updateSet } from "@/lib/store";

const MAX_BYTES = 40 * 1024 * 1024;

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { slug } = await params;
  if (!(await getStored(slug))) {
    return NextResponse.json({ error: "Gallery not found." }, { status: 404 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Couldn't read the upload." }, { status: 400 });
  }

  const file = form.get("file");
  if (!file || typeof file === "string") {
    return NextResponse.json({ error: "No file received." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Files can be up to 40 MB." }, { status: 413 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const image = detectImage(buffer);
  if (!image) {
    return NextResponse.json({ error: "Only JPEG, PNG or WebP photos can be uploaded." }, { status: 415 });
  }

  const width = Number(form.get("width"));
  const height = Number(form.get("height"));
  if (!(width > 0 && height > 0 && Number.isFinite(width) && Number.isFinite(height))) {
    return NextResponse.json({ error: "Missing photo size." }, { status: 400 });
  }

  const photo = await addPhoto(slug, {
    buffer,
    originalName: file.name || "photo",
    ext: image.ext,
    width: Math.round(width),
    height: Math.round(height),
  });
  if (!photo) return NextResponse.json({ error: "Gallery not found." }, { status: 404 });
  
  // If setId is provided, add photo to that set
  const setId = form.get("setId");
  if (setId && typeof setId === "string") {
    const gallery = await getStored(slug);
    if (gallery) {
      const set = gallery.sets?.find(s => s.id === setId);
      if (set) {
        const updatedPhotoIds = [...set.photoIds, photo.file];
        await updateSet(slug, setId, { photoIds: updatedPhotoIds });
      }
    }
  }
  
  return NextResponse.json({ photo }, { status: 201 });
}
