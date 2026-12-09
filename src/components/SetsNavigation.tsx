"use client";

import type { GallerySet } from "@/data/galleries";

type Props = {
  sets: GallerySet[];
  currentSetId: string | null;
  onSetChange: (setId: string | null) => void;
};

export default function SetsNavigation({ sets, currentSetId, onSetChange }: Props) {
  if (!sets || sets.length === 0) return null;

  return (
    <div className="border-b border-line bg-paper">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-8 lg:px-12">
        <div className="flex gap-1 overflow-x-auto py-2">
          <button
            onClick={() => onSetChange(null)}
            className={`whitespace-nowrap rounded px-4 py-2 text-sm transition-colors ${
              currentSetId === null
                ? "bg-ink text-paper"
                : "text-muted hover:bg-line hover:text-ink"
            }`}
          >
            All Photos
          </button>
          {sets.map((set) => (
            <button
              key={set.id}
              onClick={() => onSetChange(set.id)}
              className={`whitespace-nowrap rounded px-4 py-2 text-sm transition-colors ${
                currentSetId === set.id
                  ? "bg-ink text-paper"
                  : "text-muted hover:bg-line hover:text-ink"
              }`}
            >
              {set.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
