"use client";

import { useCallback, useEffect, useRef } from "react";
import type { Photo } from "@/data/galleries";
import FavoriteButton from "./FavoriteButton";

type Props = {
  photos: Photo[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  isFavorite: (id: string) => boolean;
  onToggleFavorite: (id: string) => void;
};

const icon = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

const iconButton =
  "inline-flex size-12 items-center justify-center rounded-full text-ink transition-all duration-200 hover:bg-line-light hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

const arrowButton = `${iconButton} absolute top-1/2 -translate-y-1/2 bg-white/95 backdrop-blur-md shadow-soft hover:shadow-medium`;

export default function Lightbox({
  photos,
  index,
  onIndexChange,
  onClose,
  isFavorite,
  onToggleFavorite,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchStartX = useRef<number | null>(null);

  const count = photos.length;
  const photo = photos[index];

  const go = useCallback(
    (step: number) => {
      if (count > 1) onIndexChange((index + step + count) % count);
    },
    [count, index, onIndexChange],
  );

  // Lock page scroll while open, and give focus back to the photo that opened it.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      opener?.focus?.();
    };
  }, []);

  // Keyboard: Escape closes, arrows navigate, Tab stays inside the viewer.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        go(1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        go(-1);
      } else if (event.key === "Tab" && rootRef.current) {
        const focusable = rootRef.current.querySelectorAll<HTMLElement>("button, a[href]");
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [go, onClose]);

  // Warm the cache for the neighbouring photos so arrow keys feel instant.
  useEffect(() => {
    if (count < 2) return;
    for (const offset of [1, -1]) {
      const img = new Image();
      img.src = photos[(index + offset + count) % count].src;
    }
  }, [index, count, photos]);

  if (!photo) return null;

  const fileName = photo.src.split("/").pop() ?? "photo";

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
      className="fade-in fixed inset-0 z-50 flex flex-col bg-white"
    >
      <div className="flex h-20 shrink-0 items-center justify-between border-b border-line px-6 sm:px-10">
        <p className="px-2 text-base font-medium tabular-nums text-ink-light" aria-live="polite">
          {index + 1} / {count}
        </p>
        <div className="flex items-center gap-1">
          <FavoriteButton
            variant="bar"
            active={isFavorite(photo.id)}
            onToggle={() => onToggleFavorite(photo.id)}
          />
          <a
            href={photo.src}
            download={fileName}
            aria-label="Download photo"
            title="Download photo"
            className={iconButton}
          >
            <svg {...icon}>
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
          </a>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            title="Close (Esc)"
            className={iconButton}
          >
            <svg {...icon}>
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-3 pb-4 sm:px-20 sm:pb-8"
        onTouchStart={(event) => {
          touchStartX.current = event.touches[0].clientX;
        }}
        onTouchEnd={(event) => {
          if (touchStartX.current === null) return;
          const distance = event.changedTouches[0].clientX - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(distance) > 50) go(distance < 0 ? 1 : -1);
        }}
      >
        <img
          key={photo.id}
          src={photo.src}
          alt={photo.alt}
          draggable={false}
          className="fade-in max-h-full max-w-full select-none object-contain"
        />

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous photo"
              className={`${arrowButton} left-2 sm:left-5`}
            >
              <svg {...icon}>
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next photo"
              className={`${arrowButton} right-2 sm:right-5`}
            >
              <svg {...icon}>
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
