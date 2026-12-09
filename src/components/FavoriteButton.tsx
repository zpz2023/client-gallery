"use client";

type Props = {
  active: boolean;
  onToggle: () => void;
  /** "overlay" sits on top of a grid photo; "bar" is a plain toolbar button. */
  variant?: "overlay" | "bar";
};

export default function FavoriteButton({ active, onToggle, variant = "overlay" }: Props) {
  const label = active ? "Remove from favorites" : "Add to favorites";

  const base =
    "inline-flex items-center justify-center rounded-full transition-[opacity,color,background-color,transform] duration-200 active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2";

  const styles =
    variant === "overlay"
      ? `absolute bottom-3 right-3 size-10 bg-paper/90 backdrop-blur-sm focus-visible:outline-white ${
          active
            ? "text-heart opacity-100"
            : "text-ink opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(pointer:coarse)]:opacity-80"
        }`
      : `size-11 hover:bg-ink/5 focus-visible:outline-ink ${active ? "text-heart" : "text-ink"}`;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className={`${base} ${styles}`}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      </svg>
    </button>
  );
}
