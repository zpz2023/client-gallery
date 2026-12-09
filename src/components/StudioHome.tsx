"use client";

import { useEffect, useMemo, useState } from "react";
import type { PublicCollection } from "@/lib/galleries";
import type { STUDIO } from "@/data/studio";

type Props = {
  studio: typeof STUDIO;
  collections: (PublicCollection & { displayDate: string })[];
  isAdmin: boolean;
};

const ALL = "All";

const icon = {
  phone:
    "M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1 1 .4 1.9.7 2.8a2 2 0 01-.5 2.1L8 9.9a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.8.7a2 2 0 011.7 2z",
  mail: "M3 5h18v14H3zM3 6l9 7 9-7",
  lock: "M6 11h12v10H6zM8.5 11V7.5a3.5 3.5 0 017 0V11",
};

const Svg = ({ d, className }: { d: string; className: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d={d} />
  </svg>
);

const coverUrl = (c: PublicCollection, w: number) =>
  `/api/cover/${c.slug}?w=${w}&v=${encodeURIComponent(c.cover ?? "")}`;

export default function StudioHome({ studio, collections, isAdmin }: Props) {
  const categories = useMemo(() => {
    const seen = new Map<string, string>();
    for (const c of collections) {
      if (c.category && !seen.has(c.category.toLowerCase())) seen.set(c.category.toLowerCase(), c.category);
    }
    return [...seen.values()].sort((a, b) => a.localeCompare(b));
  }, [collections]);

  const [active, setActive] = useState(ALL);

  useEffect(() => {
    const wanted = new URLSearchParams(location.search).get("category");
    const match = wanted && categories.find((c) => c.toLowerCase() === wanted.toLowerCase());
    if (match) setActive(match);
  }, [categories]);

  function choose(category: string) {
    setActive(category);
    const url = new URL(location.href);
    if (category === ALL) url.searchParams.delete("category");
    else url.searchParams.set("category", category.toLowerCase());
    history.replaceState(null, "", url);
  }

  const shown =
    active === ALL ? collections : collections.filter((c) => c.category.toLowerCase() === active.toLowerCase());

  return (
    <div className="min-h-screen bg-white text-ink">
      <header className="fade-in px-6 pb-12 pt-16 text-center sm:pt-20">
        {studio.logo ? (
          <img src={studio.logo} alt="" className="mx-auto h-[72px] w-auto" />
        ) : (
          <div className="mx-auto flex size-[72px] items-center justify-center rounded-2xl bg-[#ececec] font-serif text-[26px] font-medium tracking-[0.06em] text-ink">
            {studio.monogram}
          </div>
        )}
        <h1 className="mt-7 text-[26px] font-semibold uppercase tracking-[0.18em] sm:text-[28px]">{studio.name}</h1>
        {studio.tagline && <p className="mt-5 text-[15px] text-ink-light">{studio.tagline}</p>}
        {(studio.phone || studio.email) && (
          <ul className="mx-auto mt-7 inline-flex flex-col items-start gap-3 text-[15px] text-ink-light">
            {studio.phone && (
              <li>
                <a href={`tel:${studio.phone.replace(/[^\d+]/g, "")}`} className="flex items-center gap-3 transition-colors hover:text-ink">
                  <Svg d={icon.phone} className="size-4 text-muted" />
                  {studio.phone}
                </a>
              </li>
            )}
            {studio.email && (
              <li>
                <a href={`mailto:${studio.email}`} className="flex items-center gap-3 transition-colors hover:text-ink">
                  <Svg d={icon.mail} className="size-4 text-muted" />
                  {studio.email}
                </a>
              </li>
            )}
          </ul>
        )}
        <div className="mx-auto mt-12 h-px w-24 bg-line" />
      </header>

      {categories.length > 0 && (
        <nav aria-label="Categories" className="sticky top-0 z-20 bg-white/90 backdrop-blur-md">
          <ul className="mx-auto flex max-w-[1320px] flex-wrap justify-center gap-x-8 gap-y-2 px-6 py-5">
            {[ALL, ...categories].map((category) => {
              const isActive = active.toLowerCase() === category.toLowerCase();
              return (
                <li key={category}>
                  <button
                    type="button"
                    onClick={() => choose(category)}
                    aria-pressed={isActive}
                    className={`group relative py-1.5 text-[11px] font-medium uppercase tracking-[0.18em] transition-colors ${
                      isActive ? "text-ink" : "text-muted hover:text-ink"
                    }`}
                  >
                    {category}
                    <span
                      className={`absolute inset-x-0 -bottom-0.5 h-px origin-center bg-ink transition-transform duration-300 ${
                        isActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-50"
                      }`}
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      <main className="mx-auto max-w-[1320px] px-6 pb-28 pt-10 sm:px-10">
        {shown.length === 0 ? (
          isAdmin && collections.length === 0 ? (
            <div className="mx-auto max-w-md py-20 text-center">
              <p className="text-[15px] text-ink-light">No collections are on your homepage yet.</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                A collection shows up here once it has at least one photo and “Show on homepage” is on in its
                Settings.
              </p>
              <a
                href="/admin"
                className="mt-6 inline-block rounded-md bg-brand px-5 py-2.5 text-[15px] font-medium text-white hover:bg-brand-dark"
              >
                Go to Collections
              </a>
            </div>
          ) : (
            <p className="py-24 text-center text-sm uppercase tracking-[0.18em] text-muted">Galleries coming soon</p>
          )
        ) : (
          <ul key={active} className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((c, i) => (
              <li
                key={c.slug}
                style={{ animation: `rise-in 0.9s ${Math.min(i, 8) * 70}ms cubic-bezier(0.16, 1, 0.3, 1) both` }}
              >
                <a href={`/gallery/${c.slug}`} className="group block focus-visible:outline-none">
                  <div className="relative aspect-[3/2] overflow-hidden bg-panel ring-ink ring-offset-4 group-focus-visible:ring-1">
                    {c.cover && (
                      <img
                        src={coverUrl(c, 800)}
                        srcSet={[480, 800, 1200, 1600].map((w) => `${coverUrl(c, w)} ${w}w`).join(", ")}
                        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                        alt=""
                        loading={i < 3 ? "eager" : "lazy"}
                        className="h-full w-full object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.045]"
                      />
                    )}
                    <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors duration-500 group-hover:bg-black/25">
                      <span className="translate-y-2 border border-white/80 px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.2em] text-white opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
                        View Gallery
                      </span>
                    </div>
                  </div>
                  <div className="mt-6 px-2 text-center">
                    <h2 className="text-[15px] font-semibold uppercase leading-snug tracking-[0.12em] text-ink">
                      {c.locked && (
                        <Svg d={icon.lock} className="-mt-0.5 mr-2 inline size-4 text-ink-light" />
                      )}
                      {c.title}
                    </h2>
                    {c.displayDate && (
                      <p className="mt-2.5 text-[11px] uppercase tracking-[0.2em] text-muted">{c.displayDate}</p>
                    )}
                  </div>
                </a>
              </li>
            ))}
          </ul>
        )}
      </main>

      {isAdmin && (
        <a
          href="/admin"
          className="fixed bottom-5 right-5 z-30 rounded-full bg-ink px-4 py-2.5 text-[13px] font-medium text-white shadow-medium transition-colors hover:bg-ink-light"
        >
          Manage collections
        </a>
      )}

      <footer className="border-t border-line py-10 text-center text-[11px] uppercase tracking-[0.2em] text-muted">
        © {new Date().getFullYear()} {studio.name}
      </footer>
    </div>
  );
}
