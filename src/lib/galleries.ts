import { BRAND, galleries as codeGalleries, type Gallery } from "@/data/galleries";
import { getStored, listStored, type StoredGallery } from "./store";

export { BRAND };

export const reservedSlugs = () => codeGalleries.map((g) => g.slug);

/** Turn an uploaded gallery into the shape the gallery page uses. */
export function toGallery(s: StoredGallery): Gallery {
  const photos = [...s.photos]
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }))
    .map((p, i) => ({
      id: p.file,
      src: `/api/photos/${s.slug}/${p.file}`,
      width: p.width,
      height: p.height,
      alt: `${s.title}, photo ${i + 1}`,
    }));
  const cover = coverFile(s);
  return {
    slug: s.slug,
    brand: s.brand,
    title: s.title,
    date: s.date,
    cover: cover ? { src: `/api/photos/${s.slug}/${cover}`, alt: s.title } : undefined,
    photos,
    sets: s.sets,
  };
}

/** Built-in galleries (src/data/galleries.ts) first, then uploaded ones. */
export async function loadGallery(slug: string) {
  const builtIn = codeGalleries.find((g) => g.slug === slug);
  if (builtIn) return { gallery: builtIn, passwordHash: undefined as string | undefined };
  const stored = await getStored(slug);
  return stored ? { gallery: toGallery(stored), passwordHash: stored.passwordHash } : null;
}

const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });

/** The chosen cover, else the first photo of the first non-empty set, else the first photo by name. */
export function coverFile(s: StoredGallery): string | null {
  if (s.cover && s.photos.some((p) => p.file === s.cover)) return s.cover;
  const firstSetPhoto = s.sets?.find((set) => set.photoIds.length)?.photoIds[0];
  return firstSetPhoto ?? [...s.photos].sort(byName)[0]?.file ?? null;
}

export const summarize = (s: StoredGallery) => ({
  slug: s.slug,
  title: s.title,
  date: s.date,
  count: s.photos.length,
  sets: s.sets?.length ?? 0,
  locked: Boolean(s.passwordHash),
  cover: coverFile(s),
  category: s.category ?? "",
  hidden: Boolean(s.hidden),
});

/** Collapses spacing and caps length; empty means "no category". */
export const cleanCategory = (value: string) => value.replace(/\s+/g, " ").trim().slice(0, 40) || undefined;

export type PublicCollection = {
  slug: string;
  title: string;
  date: string;
  category: string;
  locked: boolean;
  /** Cover file name, used to version the cover URL so a new cover isn't served from cache. */
  cover: string | null;
};

const eventTime = (s: StoredGallery) => {
  const t = Date.parse(s.date);
  return Number.isNaN(t) ? Date.parse(s.createdAt) : t;
};

/** Galleries shown on the public homepage, newest event first. */
export async function listPublicCollections(): Promise<PublicCollection[]> {
  return (await listStored())
    .filter((s) => !s.hidden && s.photos.length > 0)
    .sort((a, b) => eventTime(b) - eventTime(a))
    .map((s) => ({
      slug: s.slug,
      title: s.title,
      date: s.date,
      category: s.category ?? "",
      locked: Boolean(s.passwordHash),
      cover: coverFile(s),
    }));
}

/** "December 6, 2026" becomes "December 6th, 2026"; anything that isn't a date is kept as typed. */
export function ordinalDate(value: string) {
  const match = value.match(/^([A-Za-z]+) (\d{1,2}), (\d{4})$/);
  if (!match) return value;
  const day = Number(match[2]);
  const suffix =
    day % 100 >= 11 && day % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[day % 10] ?? "th";
  return `${match[1]} ${day}${suffix}, ${match[3]}`;
}

/** "2026-09-20" (from a date input) becomes "September 20, 2026". Anything else is kept as typed. */
export function formatEventDate(input: string) {
  const value = input.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T00:00:00Z`).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    });
  }
  return value;
}
