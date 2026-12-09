"use client";

import { useCallback, useEffect, useState } from "react";

/** Favorites saved in this browser only (localStorage), one list per gallery. */
export function useFavorites(slug: string) {
  const storageKey = `zpz-gallery:${slug}:favorites`;
  const [favorites, setFavorites] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);

  // Load after mount so server and client markup match.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) {
        setFavorites(parsed.filter((id): id is string => typeof id === "string"));
      }
    } catch {
      // Storage blocked or corrupted: start with no favorites.
    }
    setLoaded(true);
  }, [storageKey]);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(favorites));
    } catch {
      // Storage full or blocked: favorites still work for this visit.
    }
  }, [favorites, loaded, storageKey]);

  const toggle = useCallback((id: string) => {
    setFavorites((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }, []);

  const isFavorite = useCallback((id: string) => favorites.includes(id), [favorites]);

  return { favorites, isFavorite, toggle };
}
