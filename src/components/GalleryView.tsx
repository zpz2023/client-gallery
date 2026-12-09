"use client";

import { useMemo, useState } from "react";
import type { Gallery, Photo } from "@/data/galleries";
import { useFavorites } from "@/lib/useFavorites";
import Lightbox from "./Lightbox";
import PhotoGrid from "./PhotoGrid";

type Filter = "all" | "favorites";

// The lightbox works on a snapshot of the photos shown when it was opened,
// so un-favoriting a photo inside the Favorites view doesn't make it vanish mid-view.
type LightboxState = { photos: Photo[]; index: number };

export default function GalleryView({ gallery }: { gallery: Gallery }) {
  const { favorites, isFavorite, toggle } = useFavorites(gallery.slug);
  const [filter, setFilter] = useState<Filter>("all");
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);

  const favoritePhotos = useMemo(
    () => gallery.photos.filter((photo) => favorites.includes(photo.id)),
    [gallery.photos, favorites],
  );
  const visiblePhotos = filter === "favorites" ? favoritePhotos : gallery.photos;

  const tab = (active: boolean) =>
    `border-b py-1 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink ${
      active ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"
    }`;

  return (
    <>
      <header id="top" className="relative h-[88svh] min-h-[520px] w-full overflow-hidden bg-ink text-white">
        {gallery.cover && (
          <img
            src={gallery.cover.src}
            alt={gallery.cover.alt}
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/5 to-black/55" />
        <div className="relative flex h-full flex-col items-center justify-between px-6 py-8 text-center sm:py-10">
          <p className="font-serif text-xl font-medium sm:text-2xl">{gallery.brand}</p>
          <div className="cover-in">
            <h1 className="mx-auto max-w-4xl text-balance font-serif text-5xl font-light leading-[1.02] tracking-tight sm:text-7xl lg:text-8xl">
              {gallery.title}
            </h1>
            {gallery.date && (
              <p className="mt-6 text-sm tracking-wide text-white/85 sm:text-base">{gallery.date}</p>
            )}
          </div>
          <a
            href="#photos"
            className="rounded-full border border-white/60 px-6 py-2.5 text-sm transition-colors hover:bg-white hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            View gallery
          </a>
        </div>
      </header>

      <nav
        aria-label="Gallery"
        className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur-md"
      >
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between px-4 sm:px-8 lg:px-12">
          <a
            href="#top"
            className="font-serif text-xl font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
          >
            {gallery.brand}
          </a>
          <div className="flex items-center gap-6">
            <button
              type="button"
              aria-pressed={filter === "all"}
              onClick={() => setFilter("all")}
              className={tab(filter === "all")}
            >
              All photos
            </button>
            <button
              type="button"
              aria-pressed={filter === "favorites"}
              onClick={() => setFilter("favorites")}
              className={tab(filter === "favorites")}
            >
              Favorites{favoritePhotos.length > 0 && ` (${favoritePhotos.length})`}
            </button>
          </div>
        </div>
      </nav>

      <main
        id="photos"
        className="mx-auto min-h-[60svh] max-w-[1600px] scroll-mt-16 px-4 py-10 sm:px-8 sm:py-14 lg:px-12"
      >
        {visiblePhotos.length > 0 ? (
          <PhotoGrid
            photos={visiblePhotos}
            isFavorite={isFavorite}
            onToggleFavorite={toggle}
            onOpen={(index) => setLightbox({ photos: visiblePhotos, index })}
          />
        ) : gallery.photos.length === 0 ? (
          <div className="mx-auto max-w-sm py-24 text-center">
            <h2 className="font-serif text-3xl">No photos yet</h2>
            <p className="mt-3 leading-relaxed text-muted">Photos will appear here once they are uploaded.</p>
          </div>
        ) : (
          <div className="mx-auto flex max-w-sm flex-col items-center py-24 text-center">
            <h2 className="font-serif text-3xl">No favorites yet</h2>
            <p className="mt-3 leading-relaxed text-muted">
              Tap the heart on any photo to save it here.
            </p>
            <button
              type="button"
              onClick={() => setFilter("all")}
              className="mt-8 rounded-full border border-ink px-6 py-2.5 text-sm transition-colors hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              View all photos
            </button>
          </div>
        )}
      </main>

      <footer className="border-t border-line py-12 text-center">
        <p className="font-serif text-xl">{gallery.brand}</p>
      </footer>

      {lightbox && (
        <Lightbox
          photos={lightbox.photos}
          index={lightbox.index}
          onIndexChange={(index) => setLightbox({ ...lightbox, index })}
          onClose={() => setLightbox(null)}
          isFavorite={isFavorite}
          onToggleFavorite={toggle}
        />
      )}
    </>
  );
}
