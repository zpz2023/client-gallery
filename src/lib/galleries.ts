import { BRAND, galleries as codeGalleries, type Gallery } from "@/data/galleries";
import { getStored, type StoredGallery } from "./store";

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
  return {
    slug: s.slug,
    brand: s.brand,
    title: s.title,
    date: s.date,
    cover: photos[0] ? { src: photos[0].src, alt: s.title } : undefined,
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

export const summarize = (s: StoredGallery) => {
  const firstSetPhoto = s.sets?.find((set) => set.photoIds.length)?.photoIds[0];
  const firstByName = [...s.photos].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }),
  )[0]?.file;
  return {
    slug: s.slug,
    title: s.title,
    date: s.date,
    count: s.photos.length,
    sets: s.sets?.length ?? 0,
    locked: Boolean(s.passwordHash),
    cover: firstSetPhoto ?? firstByName ?? null,
  };
};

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
