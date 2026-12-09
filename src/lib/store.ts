import fs from "node:fs/promises";
import path from "node:path";

/** Uploaded galleries live here as plain files (no database). Override with STORAGE_DIR. */
export const STORAGE_DIR = process.env.STORAGE_DIR ?? path.join(process.cwd(), "storage");
const GALLERIES_DIR = path.join(STORAGE_DIR, "galleries");

export type StoredPhoto = { file: string; name: string; width: number; height: number };

export type GallerySet = {
  id: string;
  name: string;
  description?: string;
  photoIds: string[];
};

export type FavoriteList = {
  id: string;
  name: string;
  clientEmail: string;
  createdAt: string;
  selectionLimit?: number;
  items: Array<{
    photoId: string;
    note?: string;
    addedAt: string;
  }>;
  submitted: boolean;
  submittedAt?: string;
};

export type ActivityLog = {
  timestamp: string;
  type: "view" | "download" | "favorite" | "unfavorite" | "unlock";
  clientEmail?: string;
  photoId?: string;
  favoriteListId?: string;
  metadata?: Record<string, unknown>;
};

export type StoredGallery = {
  slug: string;
  brand: string;
  title: string;
  date: string;
  passwordHash?: string;
  createdAt: string;
  /** Homepage category tab, e.g. "Wedding". */
  category?: string;
  /** File name of the cover photo; falls back to the first photo when unset. */
  cover?: string;
  /** Kept off the public homepage. */
  hidden?: boolean;
  photos: StoredPhoto[];
  sets?: GallerySet[];
  favoriteLists?: FavoriteList[];
  activityLog?: ActivityLog[];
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
  category?: string;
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
    category: input.category,
    createdAt: new Date().toISOString(),
    photos: [],
    sets: [{ id: newSetId(), name: "Highlights", photoIds: [] }],
  };
  await fs.mkdir(dirOf(slug), { recursive: true });
  await writeJson(slug, gallery);
  return gallery;
}

export function updateStored(
  slug: string,
  patch: {
    title?: string;
    date?: string;
    passwordHash?: string | null;
    category?: string | null;
    cover?: string | null;
    hidden?: boolean;
  },
) {
  return withLock(slug, async () => {
    const gallery = await getStored(slug);
    if (!gallery) return null;
    if (patch.title !== undefined) gallery.title = patch.title;
    if (patch.date !== undefined) gallery.date = patch.date;
    if (patch.category === null) delete gallery.category;
    else if (patch.category !== undefined) gallery.category = patch.category;
    if (patch.cover === null) delete gallery.cover;
    else if (patch.cover !== undefined && gallery.photos.some((p) => p.file === patch.cover)) {
      gallery.cover = patch.cover;
    }
    if (patch.hidden !== undefined) gallery.hidden = patch.hidden || undefined;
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

const newSetId = () => `set-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

/** Ids missing from `order` keep their relative position after the listed ones. */
export async function reorderSets(slug: string, order: string[]): Promise<GallerySet[] | null> {
  return withLock(slug, async () => {
    const gallery = await getStored(slug);
    if (!gallery) return null;
    const sets = gallery.sets ?? [];
    const rank = (id: string) => {
      const i = order.indexOf(id);
      return i === -1 ? order.length : i;
    };
    gallery.sets = sets
      .map((set, i) => ({ set, i }))
      .sort((a, b) => rank(a.set.id) - rank(b.set.id) || a.i - b.i)
      .map(({ set }) => set);
    await writeJson(slug, gallery);
    return gallery.sets;
  });
}

export async function addSet(slug: string, name: string, description?: string): Promise<GallerySet | null> {
  return withLock(slug, async () => {
    const gallery = await getStored(slug);
    if (!gallery) return null;
    
    if (!gallery.sets) gallery.sets = [];
    const set: GallerySet = {
      id: newSetId(),
      name,
      description,
      photoIds: [],
    };
    gallery.sets.push(set);
    await writeJson(slug, gallery);
    return set;
  });
}

export async function updateSet(
  slug: string,
  setId: string,
  patch: { name?: string; description?: string; photoIds?: string[] }
): Promise<GallerySet | null> {
  return withLock(slug, async () => {
    const gallery = await getStored(slug);
    if (!gallery || !gallery.sets) return null;
    
    const set = gallery.sets.find((s) => s.id === setId);
    if (!set) return null;
    
    if (patch.name !== undefined) set.name = patch.name;
    if (patch.description !== undefined) set.description = patch.description;
    if (patch.photoIds !== undefined) set.photoIds = patch.photoIds;
    
    await writeJson(slug, gallery);
    return set;
  });
}

/** A photo lives in at most one set: moving removes it from every other set. `setId: null` leaves it unsorted. */
export async function movePhotosToSet(
  slug: string,
  photoIds: string[],
  setId: string | null,
): Promise<GallerySet[] | null> {
  return withLock(slug, async () => {
    const gallery = await getStored(slug);
    if (!gallery) return null;
    const sets = gallery.sets ?? [];
    if (setId && !sets.some((s) => s.id === setId)) return null;

    const known = new Set(gallery.photos.map((p) => p.file));
    const moving = new Set(photoIds.filter((id) => known.has(id)));
    for (const set of sets) {
      set.photoIds = set.photoIds.filter((id) => !moving.has(id));
      if (set.id === setId) set.photoIds.push(...moving);
    }
    gallery.sets = sets;
    await writeJson(slug, gallery);
    return sets;
  });
}

export async function deleteSet(slug: string, setId: string): Promise<boolean> {
  return withLock(slug, async () => {
    const gallery = await getStored(slug);
    if (!gallery || !gallery.sets) return false;
    
    const index = gallery.sets.findIndex((s) => s.id === setId);
    if (index === -1) return false;
    
    gallery.sets.splice(index, 1);
    await writeJson(slug, gallery);
    return true;
  });
}

export async function addFavoriteList(
  slug: string,
  clientEmail: string,
  name: string,
  selectionLimit?: number
): Promise<FavoriteList | null> {
  return withLock(slug, async () => {
    const gallery = await getStored(slug);
    if (!gallery) return null;
    
    if (!gallery.favoriteLists) gallery.favoriteLists = [];
    const list: FavoriteList = {
      id: `fav-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      name,
      clientEmail,
      createdAt: new Date().toISOString(),
      selectionLimit,
      items: [],
      submitted: false,
    };
    gallery.favoriteLists.push(list);
    await writeJson(slug, gallery);
    return list;
  });
}

export async function toggleFavorite(
  slug: string,
  listId: string,
  photoId: string,
  note?: string
): Promise<FavoriteList | null> {
  return withLock(slug, async () => {
    const gallery = await getStored(slug);
    if (!gallery || !gallery.favoriteLists) return null;
    
    const list = gallery.favoriteLists.find((l) => l.id === listId);
    if (!list) return null;
    
    const existingIndex = list.items.findIndex((item) => item.photoId === photoId);
    
    if (existingIndex >= 0) {
      list.items.splice(existingIndex, 1);
    } else {
      if (list.selectionLimit && list.items.length >= list.selectionLimit) {
        return null;
      }
      list.items.push({
        photoId,
        note,
        addedAt: new Date().toISOString(),
      });
    }
    
    await writeJson(slug, gallery);
    return list;
  });
}

export async function submitFavoriteList(slug: string, listId: string): Promise<FavoriteList | null> {
  return withLock(slug, async () => {
    const gallery = await getStored(slug);
    if (!gallery || !gallery.favoriteLists) return null;
    
    const list = gallery.favoriteLists.find((l) => l.id === listId);
    if (!list) return null;
    
    list.submitted = true;
    list.submittedAt = new Date().toISOString();
    
    await writeJson(slug, gallery);
    return list;
  });
}

export async function logActivity(slug: string, activity: Omit<ActivityLog, "timestamp">): Promise<void> {
  return withLock(slug, async () => {
    const gallery = await getStored(slug);
    if (!gallery) return;
    
    if (!gallery.activityLog) gallery.activityLog = [];
    gallery.activityLog.push({
      ...activity,
      timestamp: new Date().toISOString(),
    });
    
    if (gallery.activityLog.length > 10000) {
      gallery.activityLog = gallery.activityLog.slice(-5000);
    }
    
    await writeJson(slug, gallery);
  });
}
