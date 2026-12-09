"use client";

import type { Photo } from "@/data/galleries";
import FavoriteButton from "./FavoriteButton";

type Props = {
  photos: Photo[];
  isFavorite: (id: string) => boolean;
  onToggleFavorite: (id: string) => void;
  onOpen: (index: number) => void;
};

export default function PhotoGrid({ photos, isFavorite, onToggleFavorite, onOpen }: Props) {
  return (
    <div className="columns-1 gap-3 sm:columns-2 sm:gap-4 lg:columns-3">
      {photos.map((photo, index) => (
        <div key={photo.id} className="group relative mb-3 break-inside-avoid sm:mb-4">
          <button
            type="button"
            onClick={() => onOpen(index)}
            aria-label={`Open photo ${index + 1}: ${photo.alt}`}
            className="block w-full overflow-hidden bg-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
          >
            {/* Plain <img> so any JPEG you drop into /public works with no extra config. */}
            <img
              src={photo.src}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              loading={index < 3 ? "eager" : "lazy"}
              decoding="async"
              className="h-full w-full object-cover transition-opacity duration-300 group-hover:opacity-90"
            />
          </button>
          <FavoriteButton
            active={isFavorite(photo.id)}
            onToggle={() => onToggleFavorite(photo.id)}
          />
        </div>
      ))}
    </div>
  );
}
