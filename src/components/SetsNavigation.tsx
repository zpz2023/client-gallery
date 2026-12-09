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
    <div className="border-b border-line bg-line-light/30">
      <div className="mx-auto max-w-[1800px] px-6 sm:px-10 lg:px-16">
        <div className="flex gap-2 overflow-x-auto py-6">
          <button
            onClick={() => onSetChange(null)}
            className={`btn-pill whitespace-nowrap px-6 py-2.5 transition-all duration-300 ${
              currentSetId === null
                ? "bg-ink text-white shadow-medium"
                : "bg-white text-muted hover:bg-line-light hover:text-ink hover:shadow-soft"
            }`}
          >
            All Photos
          </button>
          {sets.map((set) => (
            <button
              key={set.id}
              onClick={() => onSetChange(set.id)}
              className={`btn-pill whitespace-nowrap px-6 py-2.5 transition-all duration-300 ${
                currentSetId === set.id
                  ? "bg-ink text-white shadow-medium"
                  : "bg-white text-muted hover:bg-line-light hover:text-ink hover:shadow-soft"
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
