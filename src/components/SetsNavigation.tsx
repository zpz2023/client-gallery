"use client";

import type { GallerySet } from "@/data/galleries";

type Props = {
  sets: GallerySet[];
  currentSetId: string | null;
  onSetChange: (setId: string | null) => void;
};

export default function SetsNavigation({ sets, currentSetId, onSetChange }: Props) {
  if (!sets || sets.length === 0) return null;

  const currentSet = sets.find(s => s.id === currentSetId);
  const photoCount = currentSet?.photoIds.length;

  return (
    <div className="border-b border-line bg-gradient-to-b from-line-light/50 to-white">
      <div className="mx-auto max-w-[1800px] px-6 sm:px-10 lg:px-16">
        <div className="py-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-xl text-ink-light">Browse by Category</h2>
            {currentSet && photoCount && (
              <span className="text-sm text-muted">
                {photoCount} photo{photoCount !== 1 ? 's' : ''} in this category
              </span>
            )}
          </div>
          
          <div className="flex gap-3 overflow-x-auto pb-2">
            <button
              onClick={() => onSetChange(null)}
              className={`btn-pill whitespace-nowrap px-6 py-3 transition-all duration-300 ${
                currentSetId === null
                  ? "bg-ink text-white shadow-medium scale-105"
                  : "bg-white text-muted hover:bg-line-light hover:text-ink hover:shadow-soft hover:scale-105"
              }`}
            >
              <span className="flex items-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="7" height="7"></rect>
                  <rect x="14" y="3" width="7" height="7"></rect>
                  <rect x="14" y="14" width="7" height="7"></rect>
                  <rect x="3" y="14" width="7" height="7"></rect>
                </svg>
                All Photos
              </span>
            </button>
            {sets.map((set) => (
              <button
                key={set.id}
                onClick={() => onSetChange(set.id)}
                className={`btn-pill group whitespace-nowrap px-6 py-3 transition-all duration-300 ${
                  currentSetId === set.id
                    ? "bg-ink text-white shadow-medium scale-105"
                    : "bg-white text-muted hover:bg-line-light hover:text-ink hover:shadow-soft hover:scale-105"
                }`}
              >
                <span className="flex items-center gap-2">
                  {set.name}
                  <span className={`rounded-full px-2 py-0.5 text-xs transition-colors ${
                    currentSetId === set.id
                      ? "bg-white/20 text-white"
                      : "bg-line group-hover:bg-line-light"
                  }`}>
                    {set.photoIds.length}
                  </span>
                </span>
              </button>
            ))}
          </div>

          {currentSet?.description && (
            <p className="mt-4 text-sm text-muted">
              {currentSet.description}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
