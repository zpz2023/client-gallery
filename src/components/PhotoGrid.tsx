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
    <div className="grid-editorial">
      {photos.map((photo, index) => (
        <div key={photo.id} className="photo-card group relative fade-in" style={{ animationDelay: `${index * 0.05}s` }}>
          <button
            type="button"
            onClick={() => onOpen(index)}
            aria-label={`Open photo ${index + 1}: ${photo.alt}`}
            className="block w-full overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
            style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
          >
            <img
              src={photo.src}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              loading={index < 6 ? "eager" : "lazy"}
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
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
