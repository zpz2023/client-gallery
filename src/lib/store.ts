import fs from "node:fs/promises";
import path from "node:path";

/** Uploaded galleries live here as plain files (no database). Override with STORAGE_DIR. */
export const STORAGE_DIR = process.env.STORAGE_DIR ?? path.join(process.cwd(), "storage");
const GALLERIES_DIR = path.join(STORAGE_DIR, "galleries");

export type StoredPhoto = { file: string; name: string; width: number; height: number };
export type StoredGallery = {
  slug: string;
  brand: string;
  title: string;
  date: string;
  passwordHash?: string;
  createdAt: string;
  photos: StoredPhoto[];
};

export const isValidSlug = (s: string) => /^[a-z0-9][a-z0-9-]{0,63}$/.test(s);

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

const dirOf = (slug: string) => path.join(GALLERIES_DIR, slug);
const jsonOf = (slug: string) => path.join(dirOf(slug), "gallery.json");
export const photoPath = (slug: string, file: string) => path.join(dirOf(slug), file);

// One write at a time per gallery, so simultaneous uploads can't overwrite each other.
const locks = new Map<string, Promise<unknown>>();
function withLock<T>(slug: string, fn: () => Promise<T>): Promise<T> {
  const previous = locks.get(slug) ?? Promise.resolve();
  const next = previous.then(fn);
  locks.set(slug, next.catch(() => undefined));
  return next;
}

async function writeJson(slug: string, data: StoredGallery) {
  const tmp = `${jsonOf(slug)}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2));
  await fs.rename(tmp, jsonOf(slug));
}

export async function getStored(slug: string): Promise<StoredGallery | null> {
  if (!isValidSlug(slug)) return null;
  try {
    return JSON.parse(await fs.readFile(jsonOf(slug), "utf8")) as StoredGallery;
  } catch {
    return null;
  }
}

export async function listStored(): Promise<StoredGallery[]> {
  let names: string[];
  try {
    names = await fs.readdir(GALLERIES_DIR);
  } catch {
    return [];
  }
  const all = await Promise.all(names.map(getStored));
  return all
    .filter((g): g is StoredGallery => g !== null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createStored(input: {
  brand: string;
  title: string;
  date: string;
  passwordHash?: string;
  reservedSlugs: string[];
}): Promise<StoredGallery> {
  const base = slugify(input.title) || "gallery";
  let slug = base;
  let n = 2;
  while (input.reservedSlugs.includes(slug) || (await getStored(slug))) slug = `${base}-${n++}`;

  const gallery: StoredGallery = {
    slug,
    brand: input.brand,
    title: input.title,
    date: input.date,
    passwordHash: input.passwordHash,
    createdAt: new Date().toISOString(),
    photos: [],
  };
  await fs.mkdir(dirOf(slug), { recursive: true });
  await writeJson(slug, gallery);
  return gallery;
}

export function updateStored(
  slug: string,
  patch: { title?: string; date?: string; passwordHash?: string | null },
) {
  return withLock(slug, async () => {
    const gallery = await getStored(slug);
    if (!gallery) return null;
    if (patch.title !== undefined) gallery.title = patch.title;
    if (patch.date !== undefined) gallery.date = patch.date;
    if (patch.passwordHash === null) delete gallery.passwordHash;
    else if (patch.passwordHash !== undefined) gallery.passwordHash = patch.passwordHash;
    await writeJson(slug, gallery);
    return gallery;
  });
}

export function addPhoto(
  slug: string,
  input: { buffer: Buffer; originalName: string; ext: string; width: number; height: number },
) {
  return withLock(slug, async () => {
    const gallery = await getStored(slug);
    if (!gallery) return null;

    const base =
      input.originalName
        .replace(/\.[^.]+$/, "")
        .replace(/[^a-zA-Z0-9_-]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60) || "photo";
    const taken = new Set(gallery.photos.map((p) => p.file.toLowerCase()));
    let file = `${base}${input.ext}`;
    for (let n = 2; taken.has(file.toLowerCase()); n++) file = `${base}-${n}${input.ext}`;

    await fs.writeFile(photoPath(slug, file), input.buffer);
    const photo: StoredPhoto = { file, name: input.originalName, width: input.width, height: input.height };
    gallery.photos.push(photo);
    await writeJson(slug, gallery);
    return photo;
  });
}

/** Check the real file header instead of trusting the file name or browser-reported type. */
export function detectImage(b: Buffer): { ext: string; mime: string } | null {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
    return { ext: ".jpg", mime: "image/jpeg" };
  }
  if (b.length > 12 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { ext: ".png", mime: "image/png" };
  }
  if (b.length > 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
    return { ext: ".webp", mime: "image/webp" };
  }
  return null;
}

export const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};
