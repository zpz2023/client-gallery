"use client";

import { useMemo, useState, useEffect } from "react";
import type { Gallery, Photo } from "@/data/galleries";
import Lightbox from "./Lightbox";
import PhotoGrid from "./PhotoGrid";
import SetsNavigation from "./SetsNavigation";
import FavoriteListManager, { type FavoriteList } from "./FavoriteListManager";

type Filter = "all" | "favorites";

// The lightbox works on a snapshot of the photos shown when it was opened,
// so un-favoriting a photo inside the Favorites view doesn't make it vanish mid-view.
type LightboxState = { photos: Photo[]; index: number };

export default function GalleryView({ gallery }: { gallery: Gallery }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);
  const [currentSetId, setCurrentSetId] = useState<string | null>(null);
  const [clientEmail, setClientEmail] = useState("");
  const [emailSet, setEmailSet] = useState(false);
  const [favoriteLists, setFavoriteLists] = useState<FavoriteList[]>([]);
  const [currentListId, setCurrentListId] = useState<string | null>(null);
  const [showFavoriteManager, setShowFavoriteManager] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem(`zpz-gallery:${gallery.slug}:email`);
    if (stored) {
      setClientEmail(stored);
      setEmailSet(true);
    }
  }, [gallery.slug]);

  useEffect(() => {
    if (emailSet && clientEmail) {
      window.localStorage.setItem(`zpz-gallery:${gallery.slug}:email`, clientEmail);
    }
  }, [emailSet, clientEmail, gallery.slug]);

  useEffect(() => {
    if (emailSet && clientEmail) {
      fetch(`/api/gallery/${gallery.slug}/activity`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "view", clientEmail }),
      }).catch(() => {});
    }
  }, [emailSet, clientEmail, gallery.slug]);

  const currentList = useMemo(
    () => favoriteLists.find((l) => l.id === currentListId),
    [favoriteLists, currentListId]
  );

  const favoritePhotoIds = useMemo(
    () => currentList?.items.map((item) => item.photoId) || [],
    [currentList]
  );

  const basePhotos = useMemo(() => {
    if (!currentSetId) return gallery.photos;
    const set = gallery.sets?.find((s) => s.id === currentSetId);
    return set ? gallery.photos.filter((p) => set.photoIds.includes(p.id)) : gallery.photos;
  }, [gallery.photos, gallery.sets, currentSetId]);

  const favoritePhotos = useMemo(
    () => basePhotos.filter((photo) => favoritePhotoIds.includes(photo.id)),
    [basePhotos, favoritePhotoIds]
  );

  const visiblePhotos = filter === "favorites" ? favoritePhotos : basePhotos;

  async function toggleFavorite(photoId: string) {
    if (!currentListId || !emailSet) return;

    try {
      const res = await fetch(`/api/gallery/${gallery.slug}/favorites`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle",
          listId: currentListId,
          photoId,
          clientEmail,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setFavoriteLists((prev) =>
          prev.map((l) => (l.id === data.favoriteList.id ? data.favoriteList : l))
        );
      } else if (res.status === 400) {
        alert("Selection limit reached for this list");
      }
    } catch (error) {
      console.error("Failed to toggle favorite:", error);
    }
  }

  function isFavorite(photoId: string): boolean {
    return favoritePhotoIds.includes(photoId);
  }

  const tab = (active: boolean) =>
    `border-b py-1 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink ${
      active ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"
    }`;

  return (
    <>
      {!emailSet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-lg bg-paper p-6 shadow-xl">
            <h2 className="font-serif text-2xl text-ink">Welcome</h2>
            <p className="mt-2 text-sm text-muted">
              Enter your email to access the gallery and save your favorites.
            </p>
            <input
              type="email"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
              placeholder="your.email@example.com"
              className="mt-4 w-full rounded border border-line bg-paper px-4 py-2 text-ink focus:border-ink focus:outline-none"
              onKeyDown={(e) => {
                if (e.key === "Enter" && clientEmail.includes("@")) {
                  setEmailSet(true);
                }
              }}
            />
            <button
              onClick={() => setEmailSet(true)}
              disabled={!clientEmail.includes("@")}
              className="mt-4 w-full rounded bg-ink px-4 py-2 text-paper transition-colors hover:bg-ink/90 disabled:opacity-50"
            >
              Continue
            </button>
          </div>
        </div>
      )}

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
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-8 lg:px-12">
          <a
            href="#top"
            className="font-serif text-xl font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
          >
            {gallery.brand}
          </a>
          <div className="flex flex-1 items-center justify-end gap-2 sm:gap-4">
            {favoriteLists.length > 0 && (
              <select
                value={currentListId || ""}
                onChange={(e) => setCurrentListId(e.target.value || null)}
                className="max-w-[150px] truncate rounded border border-line bg-paper px-2 py-1 text-sm focus:border-ink focus:outline-none"
              >
                <option value="">Select list...</option>
                {favoriteLists.map((list) => (
                  <option key={list.id} value={list.id}>
                    {list.name} ({list.items.length})
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => setShowFavoriteManager(!showFavoriteManager)}
              className="whitespace-nowrap rounded border border-ink px-3 py-1 text-sm transition-colors hover:bg-ink hover:text-paper"
            >
              Lists
            </button>
            <a
              href={`/api/gallery/${gallery.slug}/download?${currentListId ? `favoriteListId=${currentListId}&` : ""}${currentSetId ? `setId=${currentSetId}&` : ""}clientEmail=${encodeURIComponent(clientEmail)}`}
              className="whitespace-nowrap rounded bg-ink px-3 py-1 text-sm text-paper transition-colors hover:bg-ink/90"
            >
              Download
            </a>
            <button
              type="button"
              aria-pressed={filter === "all"}
              onClick={() => setFilter("all")}
              className={tab(filter === "all")}
            >
              All
            </button>
            <button
              type="button"
              aria-pressed={filter === "favorites"}
              onClick={() => setFilter("favorites")}
              className={tab(filter === "favorites")}
            >
              ★ {favoritePhotos.length > 0 && favoritePhotos.length}
            </button>
          </div>
        </div>
      </nav>

      {gallery.sets && gallery.sets.length > 0 && (
        <SetsNavigation
          sets={gallery.sets}
          currentSetId={currentSetId}
          onSetChange={setCurrentSetId}
        />
      )}

      {showFavoriteManager && emailSet && (
        <div className="border-b border-line bg-line/50 py-6">
          <div className="mx-auto max-w-[1600px] px-4 sm:px-8 lg:px-12">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-2xl">Your Favorite Lists</h2>
              <button
                onClick={() => setShowFavoriteManager(false)}
                className="text-sm text-muted hover:text-ink"
              >
                Close
              </button>
            </div>
            <FavoriteListManager
              slug={gallery.slug}
              clientEmail={clientEmail}
              onListChange={(lists) => {
                setFavoriteLists(lists);
                if (lists.length > 0 && !currentListId) {
                  setCurrentListId(lists[0].id);
                }
              }}
            />
          </div>
        </div>
      )}

      <main
        id="photos"
        className="mx-auto min-h-[60svh] max-w-[1600px] scroll-mt-16 px-4 py-10 sm:px-8 sm:py-14 lg:px-12"
      >
        {!currentListId && emailSet && favoriteLists.length === 0 && (
          <div className="mb-6 rounded-lg border border-line bg-paper p-4 text-center">
            <p className="text-sm text-muted">
              💡 Create a favorite list to save your top photos and share them with the photographer
            </p>
            <button
              onClick={() => setShowFavoriteManager(true)}
              className="mt-2 text-sm text-ink hover:underline"
            >
              Create Your First List
            </button>
          </div>
        )}

        {visiblePhotos.length > 0 ? (
          <PhotoGrid
            photos={visiblePhotos}
            isFavorite={isFavorite}
            onToggleFavorite={toggleFavorite}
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
              {currentListId 
                ? "Tap the heart on any photo to add it to your list."
                : "Create a favorite list first, then start adding photos."}
            </p>
            <button
              type="button"
              onClick={() => currentListId ? setFilter("all") : setShowFavoriteManager(true)}
              className="mt-8 rounded-full border border-ink px-6 py-2.5 text-sm transition-colors hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              {currentListId ? "View all photos" : "Create a list"}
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
          onToggleFavorite={toggleFavorite}
        />
      )}
    </>
  );
}
