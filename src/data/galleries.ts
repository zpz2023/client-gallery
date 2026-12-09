/**
 * Gallery data for ZPZ Photography.
 *
 * To change the title or date, edit the fields below.
 * To use your own photos, put JPEGs in /public/gallery/<slug>/ and list them in `files`.
 * See README.md for the full walkthrough.
 */

export const BRAND = "ZPZ Photography";

export type Photo = {
  id: string;
  src: string;
  width: number;
  height: number;
  alt: string;
};

export type GallerySet = {
  id: string;
  name: string;
  description?: string;
  photoIds: string[];
};

export type Gallery = {
  slug: string;
  brand: string;
  title: string;
  date: string;
  cover?: { src: string; alt: string };
  photos: Photo[];
  sets?: GallerySet[];
};

type PhotoFile = {
  /** File name inside /public/gallery/<slug>/ */
  file: string;
  /** Real pixel size of the file. Used to lay out the grid without jumping. */
  width: number;
  height: number;
  /** Short description for screen readers. */
  alt: string;
};

function buildGallery(
  config: Omit<Gallery, "cover" | "photos"> & {
    cover: { file: string; alt: string };
    files: PhotoFile[];
  },
): Gallery {
  const { files, cover, ...rest } = config;
  const base = `/gallery/${config.slug}`;
  return {
    ...rest,
    cover: { src: `${base}/${cover.file}`, alt: cover.alt },
    photos: files.map(({ file, width, height, alt }) => ({
      id: file,
      src: `${base}/${file}`,
      width,
      height,
      alt,
    })),
  };
}

export const galleries: Gallery[] = [
  buildGallery({
    slug: "demo",
    brand: BRAND,
    title: "A Beautiful Celebration",
    date: "September 20, 2026",
    cover: { file: "cover.svg", alt: "Dusk light over layered hills" },
    files: [
      { file: "01.svg", width: 1600, height: 1067, alt: "Blush hills under a pale sun" },
      { file: "02.svg", width: 1067, height: 1600, alt: "Sunlit arch opening onto soft hills" },
      { file: "03.svg", width: 1600, height: 1067, alt: "Glowing dusk lights, softly blurred" },
      { file: "04.svg", width: 1067, height: 1600, alt: "Sage green hills at morning" },
      { file: "05.svg", width: 1200, height: 1200, alt: "Ivory light circles" },
      { file: "06.svg", width: 1600, height: 1067, alt: "Layered blue waves" },
      { file: "07.svg", width: 1067, height: 1600, alt: "Blush arch with a low sun" },
      { file: "08.svg", width: 1600, height: 1067, alt: "Moon reflected on still water" },
      { file: "09.svg", width: 1067, height: 1600, alt: "Sage bokeh lights" },
      { file: "10.svg", width: 1600, height: 1067, alt: "Golden sand dunes at sunset" },
      { file: "11.svg", width: 1067, height: 1600, alt: "Blush waves, portrait" },
      { file: "12.svg", width: 1600, height: 1067, alt: "Misty blue hills at dawn" },
    ],
  }),
];

export function getGallery(slug: string): Gallery | undefined {
  return galleries.find((gallery) => gallery.slug === slug);
}
