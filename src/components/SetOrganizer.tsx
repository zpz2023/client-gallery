"use client";

import { useMemo, useState } from "react";

type Photo = { file: string; name: string; width: number; height: number };
type GallerySet = { id: string; name: string; description?: string; photoIds: string[] };

/** "all" shows every photo, "unsorted" shows photos in no set, anything else is a set id. */
type View = "all" | "unsorted" | string;

type Props = {
  slug: string;
  photos: Photo[];
  initialSets: GallerySet[];
};

const DRAG_TYPE = "application/x-zpz-photos";

export default function SetOrganizer({ slug, photos, initialSets }: Props) {
  const [sets, setSets] = useState<GallerySet[]>(initialSets);
  const [view, setView] = useState<View>("all");
  const [selected, setSelected] = useState<string[]>([]);
  const [lastClicked, setLastClicked] = useState<string | null>(null);
  const [dragCount, setDragCount] = useState(0);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [newSetName, setNewSetName] = useState("");
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const setOf = useMemo(() => {
    const map = new Map<string, string>();
    for (const set of sets) for (const id of set.photoIds) map.set(id, set.id);
    return map;
  }, [sets]);

  const unsortedCount = photos.filter((p) => !setOf.has(p.file)).length;
  const visible = photos.filter((p) =>
    view === "all" ? true : view === "unsorted" ? !setOf.has(p.file) : setOf.get(p.file) === view,
  );
  const viewName =
    view === "all" ? "All photos" : view === "unsorted" ? "Unsorted" : sets.find((s) => s.id === view)?.name ?? "";

  async function reload() {
    const res = await fetch(`/api/admin/galleries/${slug}`);
    if (res.ok) setSets((await res.json()).gallery.sets);
  }

  async function move(photoIds: string[], setId: string | null) {
    if (photoIds.length === 0) return;
    const moving = new Set(photoIds);
    setSets((prev) =>
      prev.map((s) => ({
        ...s,
        photoIds: [...s.photoIds.filter((id) => !moving.has(id)), ...(s.id === setId ? photoIds : [])],
      })),
    );
    setSelected([]);
    const target = setId ? sets.find((s) => s.id === setId)?.name : "Unsorted";
    setMessage(`Moved ${photoIds.length} ${photoIds.length === 1 ? "photo" : "photos"} to ${target}.`);

    const res = await fetch(`/api/admin/galleries/${slug}/move`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ photoIds, setId }),
    });
    if (res.ok) {
      setSets((await res.json()).sets);
    } else {
      setMessage("Couldn't move the photos. Try again.");
      await reload();
    }
  }

  async function addSet(event: React.FormEvent) {
    event.preventDefault();
    const name = newSetName.trim();
    if (!name) return;
    const res = await fetch(`/api/gallery/${slug}/sets`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (!res.ok) return setMessage("Couldn't create the set.");
    const { set } = await res.json();
    setSets((prev) => [...prev, set]);
    setNewSetName("");
  }

  async function renameSet(event: React.FormEvent) {
    event.preventDefault();
    if (!renaming) return;
    const name = renaming.name.trim();
    setRenaming(null);
    if (!name) return;
    setSets((prev) => prev.map((s) => (s.id === renaming.id ? { ...s, name } : s)));
    const res = await fetch(`/api/gallery/${slug}/sets`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ setId: renaming.id, name }),
    });
    if (!res.ok) {
      setMessage("Couldn't rename the set.");
      await reload();
    }
  }

  async function removeSet(set: GallerySet) {
    if (!confirm(`Delete the set "${set.name}"? Its photos stay in the gallery as unsorted.`)) return;
    setSets((prev) => prev.filter((s) => s.id !== set.id));
    if (view === set.id) setView("all");
    const res = await fetch(`/api/gallery/${slug}/sets?setId=${encodeURIComponent(set.id)}`, { method: "DELETE" });
    if (!res.ok) {
      setMessage("Couldn't delete the set.");
      await reload();
    }
  }

  function toggle(file: string, shiftKey: boolean) {
    if (shiftKey && lastClicked) {
      const ids = visible.map((p) => p.file);
      const [a, b] = [ids.indexOf(lastClicked), ids.indexOf(file)].sort((x, y) => x - y);
      if (a >= 0) {
        const range = ids.slice(a, b + 1);
        setSelected((prev) => Array.from(new Set([...prev, ...range])));
        setLastClicked(file);
        return;
      }
    }
    setSelected((prev) => (prev.includes(file) ? prev.filter((id) => id !== file) : [...prev, file]));
    setLastClicked(file);
  }

  function dropProps(target: string | null) {
    const key = target ?? "unsorted";
    return {
      onDragOver: (event: React.DragEvent) => {
        if (!event.dataTransfer.types.includes(DRAG_TYPE)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        setDropTarget(key);
      },
      onDragLeave: () => setDropTarget((current) => (current === key ? null : current)),
      onDrop: (event: React.DragEvent) => {
        event.preventDefault();
        setDropTarget(null);
        const raw = event.dataTransfer.getData(DRAG_TYPE);
        if (raw) move(JSON.parse(raw) as string[], target);
      },
    };
  }

  const sideItem = (active: boolean, dropping: boolean) =>
    `flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
      dropping
        ? "bg-accent/15 text-ink ring-2 ring-accent"
        : active
          ? "bg-ink text-white"
          : "text-ink-light hover:bg-line-light"
    }`;

  const count = (n: number, active: boolean) => (
    <span className={`text-xs tabular-nums ${active ? "text-white/70" : "text-muted"}`}>{n}</span>
  );

  return (
    <div className="flex flex-col gap-8 lg:flex-row">
      <aside className="lg:sticky lg:top-6 lg:w-64 lg:shrink-0 lg:self-start">
        <p className="mb-3 px-3 text-xs font-medium uppercase tracking-widest text-muted">Sets</p>
        <nav className="space-y-1">
          <button type="button" onClick={() => setView("all")} className={sideItem(view === "all", false)}>
            <span>All photos</span>
            {count(photos.length, view === "all")}
          </button>
          <button
            type="button"
            onClick={() => setView("unsorted")}
            className={sideItem(view === "unsorted", dropTarget === "unsorted")}
            {...dropProps(null)}
          >
            <span className="italic">Unsorted</span>
            {count(unsortedCount, view === "unsorted")}
          </button>

          <div className="my-3 border-t border-line" />

          {sets.map((set) =>
            renaming?.id === set.id ? (
              <form key={set.id} onSubmit={renameSet}>
                <input
                  autoFocus
                  value={renaming.name}
                  onChange={(e) => setRenaming({ id: set.id, name: e.target.value })}
                  onBlur={renameSet}
                  onKeyDown={(e) => e.key === "Escape" && setRenaming(null)}
                  aria-label="Set name"
                  className="w-full rounded-xl border-2 border-ink px-3 py-2 text-sm focus:outline-none"
                />
              </form>
            ) : (
              <div key={set.id} className="group relative" {...dropProps(set.id)}>
                <button
                  type="button"
                  onClick={() => setView(set.id)}
                  onDoubleClick={() => setRenaming({ id: set.id, name: set.name })}
                  className={sideItem(view === set.id, dropTarget === set.id)}
                >
                  <span className="truncate">{set.name}</span>
                  <span className="group-hover:invisible">{count(set.photoIds.length, view === set.id)}</span>
                </button>
                <div className="absolute right-1.5 top-1/2 hidden -translate-y-1/2 gap-0.5 group-hover:flex">
                  <button
                    type="button"
                    onClick={() => setRenaming({ id: set.id, name: set.name })}
                    aria-label={`Rename ${set.name}`}
                    title="Rename"
                    className="rounded-md bg-white/90 px-1.5 py-0.5 text-xs text-ink shadow-sm hover:bg-white"
                  >
                    Rename
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSet(set)}
                    aria-label={`Delete ${set.name}`}
                    title="Delete"
                    className="rounded-md bg-white/90 px-1.5 py-0.5 text-xs text-heart shadow-sm hover:bg-white"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ),
          )}

          <form onSubmit={addSet} className="pt-2">
            <input
              value={newSetName}
              onChange={(e) => setNewSetName(e.target.value)}
              placeholder="+ Add set"
              aria-label="New set name"
              className="w-full rounded-xl border border-dashed border-line bg-transparent px-3 py-2.5 text-sm placeholder:text-muted focus:border-ink focus:bg-white focus:outline-none"
            />
          </form>
        </nav>

        {dragCount > 0 && (
          <p className="mt-4 px-3 text-xs text-accent">
            Drop on a set to move {dragCount} {dragCount === 1 ? "photo" : "photos"}
          </p>
        )}
      </aside>

      <section className="min-w-0 flex-1">
        <div className="mb-5 flex min-h-10 flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-3xl font-light">
            {viewName} <span className="text-lg text-muted">({visible.length})</span>
          </h2>
          {selected.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 rounded-full bg-ink py-1.5 pl-4 pr-1.5 text-sm text-white shadow-medium">
              <span>{selected.length} selected</span>
              <select
                value=""
                onChange={(e) => move(selected, e.target.value === "__unsorted" ? null : e.target.value)}
                aria-label="Move selected photos to set"
                className="rounded-full bg-white px-3 py-1.5 text-sm text-ink focus:outline-none"
              >
                <option value="" disabled>
                  Move to…
                </option>
                {sets.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
                <option value="__unsorted">Unsorted</option>
              </select>
              <button
                type="button"
                onClick={() => setSelected([])}
                className="rounded-full px-3 py-1.5 hover:bg-white/10"
              >
                Clear
              </button>
            </div>
          ) : (
            visible.length > 0 && (
              <button
                type="button"
                onClick={() => setSelected(visible.map((p) => p.file))}
                className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline"
              >
                Select all
              </button>
            )
          )}
        </div>

        <p role="status" className="mb-4 min-h-5 text-sm text-muted">
          {message}
        </p>

        {visible.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-line py-20 text-center text-muted">
            {photos.length === 0
              ? "No photos yet. Upload some from the upload page."
              : "No photos here. Drag photos onto this set in the sidebar."}
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5 2xl:grid-cols-6">
            {visible.map((photo) => {
              const isSelected = selected.includes(photo.file);
              const currentSet = setOf.get(photo.file) ?? "";
              return (
                <li key={photo.file} className="group">
                  <div
                    draggable
                    onDragStart={(event) => {
                      const ids = isSelected ? selected : [photo.file];
                      event.dataTransfer.setData(DRAG_TYPE, JSON.stringify(ids));
                      event.dataTransfer.effectAllowed = "move";
                      setDragCount(ids.length);
                    }}
                    onDragEnd={() => {
                      setDragCount(0);
                      setDropTarget(null);
                    }}
                    onClick={(event) => toggle(photo.file, event.shiftKey)}
                    role="checkbox"
                    aria-checked={isSelected}
                    aria-label={photo.name}
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === " " || event.key === "Enter") {
                        event.preventDefault();
                        toggle(photo.file, event.shiftKey);
                      }
                    }}
                    className={`relative aspect-square cursor-grab overflow-hidden rounded-xl bg-line-light outline-none transition-all active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-ink ${
                      isSelected ? "ring-4 ring-accent ring-offset-2" : ""
                    }`}
                  >
                    <img
                      src={`/api/photos/${slug}/${photo.file}`}
                      alt=""
                      loading="lazy"
                      draggable={false}
                      className="h-full w-full object-cover"
                    />
                    <span
                      aria-hidden="true"
                      className={`absolute left-2 top-2 flex size-6 items-center justify-center rounded-full border-2 text-xs transition-opacity ${
                        isSelected
                          ? "border-accent bg-accent text-white opacity-100"
                          : "border-white bg-black/20 opacity-0 group-hover:opacity-100"
                      }`}
                    >
                      {isSelected && "✓"}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-1">
                    <p className="min-w-0 flex-1 truncate text-xs text-muted" title={photo.name}>
                      {photo.name}
                    </p>
                    <select
                      value={currentSet}
                      onChange={(e) => move([photo.file], e.target.value || null)}
                      aria-label={`Set for ${photo.name}`}
                      className="max-w-[55%] truncate rounded-full border border-line bg-white px-2 py-0.5 text-xs text-ink-light focus:border-ink focus:outline-none"
                    >
                      <option value="">Unsorted</option>
                      {sets.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
