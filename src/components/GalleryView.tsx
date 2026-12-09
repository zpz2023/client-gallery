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

  return (
    <>
      {!emailSet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6 backdrop-blur-md">
          <div className="scale-in w-full max-w-lg rounded-3xl bg-white p-10 shadow-medium">
            <h2 className="text-hero text-center">Welcome</h2>
            <p className="mt-4 text-center text-base text-muted">
              Enter your email to access the gallery and save your favorites
            </p>
            <input
              type="email"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
              placeholder="your.email@example.com"
              className="mt-8 w-full rounded-full border-2 border-line bg-white px-6 py-4 text-center text-base text-ink transition-all focus:border-ink focus:outline-none focus:shadow-soft"
              onKeyDown={(e) => {
                if (e.key === "Enter" && clientEmail.includes("@")) {
                  setEmailSet(true);
                }
              }}
              autoFocus
            />
            <button
              onClick={() => setEmailSet(true)}
              disabled={!clientEmail.includes("@")}
              className="btn-pill btn-primary mt-6 w-full disabled:opacity-40 disabled:hover:scale-100"
            >
              Continue to Gallery
            </button>
            <p className="mt-6 text-center text-xs text-muted-light">
              We respect your privacy. Your email is only used to identify your favorite lists.
            </p>
          </div>
        </div>
      )}

      <header id="top" className="relative h-[92svh] min-h-[600px] w-full overflow-hidden bg-dark-bg text-white">
        {gallery.cover && (
          <img
            src={gallery.cover.src}
            alt={gallery.cover.alt}
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover opacity-90"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/10 to-black/60" />
        <div className="relative flex h-full flex-col items-center justify-between px-8 py-12 text-center sm:py-16">
          <p className="font-serif text-2xl font-light tracking-wide sm:text-3xl">{gallery.brand}</p>
          <div className="cover-in max-w-5xl">
            <h1 className="text-display mx-auto text-balance text-white drop-shadow-lg">
              {gallery.title}
            </h1>
            {gallery.date && (
              <p className="mt-8 text-base font-light tracking-widest text-white/90 sm:text-lg">{gallery.date}</p>
            )}
          </div>
          <a
            href="#photos"
            className="btn-pill bg-white/95 text-ink backdrop-blur-sm hover:bg-white hover:shadow-soft"
          >
            Explore Gallery
          </a>
        </div>
      </header>

      <nav
        aria-label="Gallery"
        className="sticky top-0 z-30 border-b border-line bg-white/95 shadow-sm backdrop-blur-xl"
      >
        <div className="mx-auto flex h-20 max-w-[1800px] items-center justify-between gap-6 px-6 sm:px-10 lg:px-16">
          <a
            href="#top"
            className="font-serif text-2xl font-light tracking-wide focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
          >
            {gallery.brand}
          </a>
          <div className="flex flex-1 items-center justify-end gap-3 sm:gap-5">
            {favoriteLists.length > 0 && (
              <select
                value={currentListId || ""}
                onChange={(e) => setCurrentListId(e.target.value || null)}
                className="max-w-[160px] truncate rounded-full border-2 border-line bg-white px-4 py-2 text-sm font-medium focus:border-ink focus:outline-none"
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
              className="btn-pill btn-ghost px-5 py-2"
            >
              Lists
            </button>
            <a
              href={`/api/gallery/${gallery.slug}/download?${currentListId ? `favoriteListId=${currentListId}&` : ""}${currentSetId ? `setId=${currentSetId}&` : ""}clientEmail=${encodeURIComponent(clientEmail)}`}
              className="btn-pill btn-primary px-5 py-2"
            >
              Download
            </a>
            <button
              type="button"
              aria-pressed={filter === "all"}
              onClick={() => setFilter("all")}
              className={`px-4 py-2 text-sm font-medium transition-all duration-200 ${
                filter === "all"
                  ? "border-b-2 border-ink text-ink"
                  : "border-b-2 border-transparent text-muted hover:text-ink"
              }`}
            >
              All
            </button>
            <button
              type="button"
              aria-pressed={filter === "favorites"}
              onClick={() => setFilter("favorites")}
              className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium transition-all duration-200 ${
                filter === "favorites"
                  ? "border-b-2 border-ink text-ink"
                  : "border-b-2 border-transparent text-muted hover:text-ink"
              }`}
            >
              <span>Favorites</span>
              {favoritePhotos.length > 0 && (
                <span className="rounded-full bg-ink px-2 py-0.5 text-xs text-white">
                  {favoritePhotos.length}
                </span>
              )}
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
        <div className="border-b border-line bg-line-light/50 py-10">
          <div className="mx-auto max-w-[1800px] px-6 sm:px-10 lg:px-16">
            <div className="mb-8 flex items-center justify-between">
              <h2 className="text-hero">Your Favorite Lists</h2>
              <button
                onClick={() => setShowFavoriteManager(false)}
                className="btn-pill btn-ghost px-5 py-2"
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
        className="mx-auto min-h-[60svh] max-w-[1800px] scroll-mt-20 px-6 py-16 sm:px-10 sm:py-20 lg:px-16 lg:py-24"
      >
        {!currentListId && emailSet && favoriteLists.length === 0 && (
          <div className="mb-10 scale-in rounded-2xl border border-line bg-line-light p-8 text-center shadow-soft">
            <p className="text-base text-muted">
              💡 Create a favorite list to save your top photos and share them with the photographer
            </p>
            <button
              onClick={() => setShowFavoriteManager(true)}
              className="btn-pill btn-secondary mt-4"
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

      <footer className="border-t border-line bg-line-light/30 py-16 text-center">
        <p className="font-serif text-3xl font-light tracking-wide text-ink-light">{gallery.brand}</p>
        <p className="mt-3 text-sm text-muted">© {new Date().getFullYear()} All rights reserved</p>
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
