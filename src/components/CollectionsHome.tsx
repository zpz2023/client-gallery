"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BRAND } from "@/data/galleries";

type Summary = {
  slug: string;
  title: string;
  date: string;
  count: number;
  sets: number;
  locked: boolean;
  cover: string | null;
};

const field =
  "w-full rounded-md border border-line px-4 py-2.5 text-[15px] focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

export default function CollectionsHome() {
  const router = useRouter();
  const [galleries, setGalleries] = useState<Summary[] | null>(null);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/admin/galleries");
      if (res.status === 401) return router.refresh();
      setGalleries((await res.json()).galleries);
    })();
  }, [router]);

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.refresh();
  }

  const q = query.trim().toLowerCase();
  const shown = galleries?.filter((g) => !q || g.title.toLowerCase().includes(q)) ?? [];

  return (
    <div className="min-h-screen bg-white text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[68px] max-w-[1400px] items-center gap-6 px-6 sm:px-10">
          <a href="/admin" className="font-serif text-2xl">
            {BRAND}
          </a>
          <nav className="hidden gap-1 sm:flex">
            <span className="rounded-md bg-panel px-3 py-2 text-[15px]">Collections</span>
            <a href="/admin/upload" className="rounded-md px-3 py-2 text-[15px] text-ink-light hover:bg-panel hover:text-ink">
              Bulk upload
            </a>
          </nav>
          <button type="button" onClick={logout} className="ml-auto text-sm text-muted hover:text-ink">
            Log out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-6 py-10 sm:px-10">
        <div className="mb-8 flex flex-wrap items-center gap-4">
          <h1 className="mr-auto text-3xl">Collections</h1>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search collections"
            aria-label="Search collections"
            className="w-56 rounded-md bg-panel px-4 py-2.5 text-[15px] outline-none focus:ring-2 focus:ring-brand/30"
          />
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="rounded-md bg-brand px-5 py-2.5 text-[15px] font-medium text-white transition-colors hover:bg-brand-dark"
          >
            + New Collection
          </button>
        </div>

        {galleries === null ? (
          <div className="grid gap-x-6 gap-y-10 [grid-template-columns:repeat(auto-fill,minmax(260px,1fr))]">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i}>
                <div className="skeleton aspect-[4/3]" />
                <div className="skeleton mt-4 h-4 w-2/3" />
              </div>
            ))}
          </div>
        ) : galleries.length === 0 ? (
          <div className="flex min-h-[360px] flex-col items-center justify-center rounded-sm border-2 border-dashed border-line text-center">
            <p className="text-lg text-ink-light">No collections yet</p>
            <p className="mt-2 text-sm text-muted">Create one, then drag your photos straight into it.</p>
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="mt-6 rounded-md bg-brand px-5 py-2.5 text-[15px] font-medium text-white hover:bg-brand-dark"
            >
              + New Collection
            </button>
          </div>
        ) : shown.length === 0 ? (
          <p className="py-24 text-center text-muted">No collections match “{query}”.</p>
        ) : (
          <ul className="grid gap-x-6 gap-y-10 [grid-template-columns:repeat(auto-fill,minmax(260px,1fr))]">
            {shown.map((g) => (
              <li key={g.slug} className="fade-in">
                <a href={`/admin/gallery/${g.slug}`} className="group block">
                  <div className="relative aspect-[4/3] overflow-hidden bg-panel">
                    {g.cover ? (
                      <img
                        src={`/api/photos/${g.slug}/${g.cover}`}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-muted">No photos yet</div>
                    )}
                    <span className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/10" />
                    {g.locked && (
                      <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.1em] text-ink-light">
                        Password
                      </span>
                    )}
                  </div>
                  <p className="mt-4 truncate text-[17px] group-hover:text-brand-dark">{g.title}</p>
                  <p className="mt-1 text-sm text-muted">
                    {[g.date, `${g.count} ${g.count === 1 ? "photo" : "photos"}`, g.sets ? `${g.sets} ${g.sets === 1 ? "set" : "sets"}` : null]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </a>
              </li>
            ))}
          </ul>
        )}
      </main>

      {creating && <NewCollectionDialog onClose={() => setCreating(false)} />}
    </div>
  );
}

function NewCollectionDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/galleries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, date }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setBusy(false);
      return setError(data.error ?? "Couldn't create the collection.");
    }
    router.push(`/admin/gallery/${data.gallery.slug}`);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 fade-in" onMouseDown={onClose}>
      <form
        onSubmit={submit}
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-collection-title"
        className="scale-in w-full max-w-md rounded-md bg-white p-8 shadow-medium"
      >
        <h2 id="new-collection-title" className="mb-6 text-2xl">
          New Collection
        </h2>
        <label className="mb-5 block">
          <span className="mb-1.5 block text-sm text-muted">Collection name</span>
          <input autoFocus required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Chen & Lee Wedding" className={field} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm text-muted">Event date (optional)</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={field} />
        </label>
        {error && <p className="mt-4 text-sm text-heart">{error}</p>}
        <div className="mt-8 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="rounded-md px-4 py-2.5 text-[15px] text-ink-light hover:bg-panel">
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || !title.trim()}
            className="rounded-md bg-brand px-5 py-2.5 text-[15px] font-medium text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {busy ? "Creating…" : "Create"}
          </button>
        </div>
      </form>
    </div>
  );
}
