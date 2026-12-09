"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ActivityDashboard from "@/components/ActivityDashboard";
import { ACCEPTED_IMAGE_TYPES, readSize, sendFile } from "@/lib/upload";

type Photo = { file: string; name: string; width: number; height: number };
type GallerySet = { id: string; name: string; description?: string; photoIds: string[] };

export type EditorGallery = {
  slug: string;
  title: string;
  date: string;
  locked: boolean;
  category: string;
  cover: string | null;
  hidden: boolean;
  photos: Photo[];
  sets: GallerySet[];
};

type Upload = {
  key: string;
  name: string;
  preview: string;
  progress: number;
  setId: string | null;
  error?: string;
};

type Tab = "photos" | "activity" | "settings";
type Sort = "uploaded" | "name-asc" | "name-desc";
type Toast = { text: string; undo?: () => void };
type Meta = { title: string; date: string; locked: boolean; category: string; cover: string | null; hidden: boolean };

const UNSORTED = "__unsorted";
const PHOTO_DRAG = "application/x-zpz-photos";
const SET_DRAG = "application/x-zpz-set";
const CONCURRENCY = 3;

const byName = (a: Photo, b: Photo) =>
  a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const jsonInit = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

/* ---------- Icons ---------- */

const Icon = ({ d, className = "size-5" }: { d: string; className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d={d} />
  </svg>
);
const icons = {
  back: "M15 5l-7 7 7 7",
  photos: "M4 5h16v14H4zM4 15l4.5-4.5 4 4 2.5-2.5L20 17M15 9.5h.01",
  activity: "M4 19V10M10 19V5M16 19v-6M22 19H2",
  settings: "M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14zM21 21l-4.3-4.3",
  chevron: "M6 9l6 6 6-6",
  plusCircle: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 8v8M8 12h8",
  handle: "M5 9h14M5 15h14",
  dots: "M5 12h.01M12 12h.01M19 12h.01",
  sort: "M7 4v16M3 16l4 4 4-4M14 6h7M14 11h5M14 16h3",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  gridSmall: "M4 4h4v4H4zM10 4h4v4h-4zM16 4h4v4h-4zM4 10h4v4H4zM10 10h4v4h-4zM16 10h4v4h-4zM4 16h4v4H4zM10 16h4v4h-4zM16 16h4v4h-4z",
  upload: "M4 8V6a2 2 0 012-2h9l3 3h0M3 10h18v9a1 1 0 01-1 1H4a1 1 0 01-1-1zM17 13v6M14 16h6",
  laptop: "M4 6h16v10H4zM2 19h20",
  check: "M5 12l5 5 9-10",
  close: "M6 6l12 12M18 6L6 18",
};

/* ---------- Editor ---------- */

export default function GalleryEditor({ initial }: { initial: EditorGallery }) {
  const slug = initial.slug;
  const [meta, setMeta] = useState<Meta>({
    title: initial.title,
    date: initial.date,
    locked: initial.locked,
    category: initial.category,
    cover: initial.cover,
    hidden: initial.hidden,
  });
  const [photos, setPhotos] = useState<Photo[]>(initial.photos);
  const [sets, setSets] = useState<GallerySet[]>(initial.sets);
  const [tab, setTab] = useState<Tab>("photos");
  const [view, setView] = useState<string>(() => {
    const filled = initial.sets.find((s) => s.photoIds.length);
    if (filled) return filled.id;
    const sorted = new Set(initial.sets.flatMap((s) => s.photoIds));
    if (initial.photos.some((p) => !sorted.has(p.file))) return UNSORTED;
    return initial.sets[0]?.id ?? UNSORTED;
  });

  const [selected, setSelected] = useState<string[]>([]);
  const [anchor, setAnchor] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>("name-asc");
  const [dense, setDense] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);

  const [uploads, setUploads] = useState<Upload[]>([]);
  const [dragIds, setDragIds] = useState<string[]>([]);
  const [dropKey, setDropKey] = useState<string | null>(null);
  const [filesOver, setFilesOver] = useState(false);
  const [setDrag, setSetDrag] = useState<{ id: string; insertAt: number | null } | null>(null);

  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);

  const fileInput = useRef<HTMLInputElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const notify = useCallback((next: Toast) => {
    clearTimeout(toastTimer.current);
    setToast(next);
    toastTimer.current = setTimeout(() => setToast(null), next.undo ? 6000 : 3000);
  }, []);

  /* ----- derived ----- */

  const setOf = useMemo(() => {
    const map = new Map<string, string>();
    for (const set of sets) for (const id of set.photoIds) map.set(id, set.id);
    return map;
  }, [sets]);

  const latest = useRef({ setOf, sets });
  latest.current = { setOf, sets };

  const unsortedCount = photos.filter((p) => !setOf.has(p.file)).length;
  const showUnsorted = unsortedCount > 0 || view === UNSORTED || sets.length === 0;
  const viewSetId = view === UNSORTED ? null : view;
  const viewName =
    view === UNSORTED ? (sets.length ? "Unsorted" : "All photos") : (sets.find((s) => s.id === view)?.name ?? "");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = photos.filter(
      (p) => (setOf.get(p.file) ?? null) === viewSetId && (!q || p.name.toLowerCase().includes(q)),
    );
    if (sort === "name-asc") list.sort(byName);
    if (sort === "name-desc") list.sort((a, b) => byName(b, a));
    return list;
  }, [photos, setOf, viewSetId, query, sort]);

  const viewUploads = uploads.filter((u) => u.setId === viewSetId);
  const cover =
    photos.find((p) => p.file === meta.cover) ??
    photos.find((p) => setOf.get(p.file) === sets.find((s) => s.photoIds.length)?.id) ??
    photos[0];

  useEffect(() => {
    if (view !== UNSORTED && !sets.some((s) => s.id === view)) setView(sets[0]?.id ?? UNSORTED);
  }, [sets, view]);

  useEffect(() => setSelected([]), [view, tab]);

  useEffect(() => {
    if (searchOpen) searchInput.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!(event.target as Element).closest("[data-menu]")) setMenu(null);
    };
    const keys = (event: KeyboardEvent) => {
      const typing = (event.target as Element).closest("input, textarea, select");
      if (event.key === "Escape") {
        setMenu(null);
        if (!typing) setSelected([]);
      }
      if (!typing && tab === "photos" && (event.metaKey || event.ctrlKey) && event.key === "a") {
        event.preventDefault();
        setSelected(visible.map((p) => p.file));
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", keys);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", keys);
    };
  }, [tab, visible]);

  /* ----- server sync ----- */

  const reload = useCallback(async () => {
    const res = await fetch(`/api/admin/galleries/${slug}`);
    if (!res.ok) return;
    const { gallery } = await res.json();
    setPhotos(gallery.photos);
    setSets(gallery.sets);
  }, [slug]);

  const move = useCallback(
    async (photoIds: string[], setId: string | null, undoable = true) => {
      const { setOf, sets } = latest.current;
      const ids = photoIds.filter((id) => (setOf.get(id) ?? null) !== setId);
      if (ids.length === 0) return;
      const previous = ids.map((id) => [id, setOf.get(id) ?? null] as const);
      const moving = new Set(ids);

      setSets((prev) =>
        prev.map((s) => ({
          ...s,
          photoIds: [...s.photoIds.filter((id) => !moving.has(id)), ...(s.id === setId ? ids : [])],
        })),
      );
      setSelected((prev) => prev.filter((id) => !moving.has(id)));

      const target = setId ? sets.find((s) => s.id === setId)?.name : "Unsorted";
      if (undoable) {
        notify({
          text: `Moved ${plural(ids.length, "photo")} to ${target}`,
          undo: () => {
            const groups = new Map<string | null, string[]>();
            for (const [id, from] of previous) groups.set(from, [...(groups.get(from) ?? []), id]);
            groups.forEach((group, from) => move(group, from, false));
            setToast(null);
          },
        });
      }

      const res = await fetch(`/api/admin/galleries/${slug}/move`, jsonInit("POST", { photoIds: ids, setId }));
      if (res.ok) setSets((await res.json()).sets);
      else {
        notify({ text: "Couldn't move the photos. Try again." });
        reload();
      }
    },
    [slug, notify, reload],
  );

  /* ----- uploads ----- */

  const upload = useCallback(
    (fileList: FileList | File[], setId: string | null) => {
      const files = Array.from(fileList);
      const accepted = files.filter((f) => ACCEPTED_IMAGE_TYPES.includes(f.type));
      if (accepted.length < files.length) notify({ text: "Only JPEG, PNG or WebP photos can be uploaded." });
      if (accepted.length === 0) return;

      const batch = accepted.map((file) => ({
        file,
        entry: {
          key: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          name: file.name,
          preview: URL.createObjectURL(file),
          progress: 0,
          setId,
        } satisfies Upload,
      }));
      setUploads((prev) => [...prev, ...batch.map((b) => b.entry)]);
      setTab("photos");
      setView(setId ?? UNSORTED);

      const patch = (key: string, change: Partial<Upload>) =>
        setUploads((prev) => prev.map((u) => (u.key === key ? { ...u, ...change } : u)));

      let next = 0;
      let failed = 0;
      const worker = async () => {
        while (next < batch.length) {
          const { file, entry } = batch[next++];
          try {
            const size = await readSize(file);
            const photo = await sendFile(slug, file, size, setId, (p) => patch(entry.key, { progress: p }));
            setPhotos((prev) => [...prev, photo]);
            if (setId) {
              setSets((prev) =>
                prev.map((s) => (s.id === setId ? { ...s, photoIds: [...s.photoIds, photo.file] } : s)),
              );
            }
            setUploads((prev) => prev.filter((u) => u.key !== entry.key));
            URL.revokeObjectURL(entry.preview);
          } catch (error) {
            failed++;
            patch(entry.key, { error: error instanceof Error ? error.message : "Upload failed." });
          }
        }
      };
      Promise.all(Array.from({ length: Math.min(CONCURRENCY, batch.length) }, worker)).then(() => {
        const where = setId ? (latest.current.sets.find((s) => s.id === setId)?.name ?? "set") : "Unsorted";
        const done = batch.length - failed;
        notify({
          text: failed
            ? `Uploaded ${done} of ${batch.length} to ${where}. ${plural(failed, "file")} failed.`
            : `Uploaded ${plural(done, "photo")} to ${where}`,
        });
      });
    },
    [slug, notify],
  );

  const dismissUpload = (key: string) =>
    setUploads((prev) => {
      const gone = prev.find((u) => u.key === key);
      if (gone) URL.revokeObjectURL(gone.preview);
      return prev.filter((u) => u.key !== key);
    });

  /* ----- sets ----- */

  async function addSet(event: React.FormEvent) {
    event.preventDefault();
    const name = newName.trim();
    setAdding(false);
    setNewName("");
    if (!name) return;
    const res = await fetch(`/api/gallery/${slug}/sets`, jsonInit("POST", { name }));
    if (!res.ok) return notify({ text: "Couldn't create the set." });
    const { set } = await res.json();
    setSets((prev) => [...prev, set]);
    setView(set.id);
  }

  async function saveRename() {
    if (!renaming) return;
    const { id, name } = renaming;
    setRenaming(null);
    const trimmed = name.trim();
    if (!trimmed || trimmed === sets.find((s) => s.id === id)?.name) return;
    setSets((prev) => prev.map((s) => (s.id === id ? { ...s, name: trimmed } : s)));
    const res = await fetch(`/api/gallery/${slug}/sets`, jsonInit("PATCH", { setId: id, name: trimmed }));
    if (!res.ok) {
      notify({ text: "Couldn't rename the set." });
      reload();
    }
  }

  async function removeSet(set: GallerySet) {
    setMenu(null);
    const detail = set.photoIds.length ? ` Its ${plural(set.photoIds.length, "photo")} will move to Unsorted.` : "";
    if (!confirm(`Delete "${set.name}"?${detail}`)) return;
    setSets((prev) => prev.filter((s) => s.id !== set.id));
    const res = await fetch(`/api/gallery/${slug}/sets?setId=${encodeURIComponent(set.id)}`, { method: "DELETE" });
    if (!res.ok) {
      notify({ text: "Couldn't delete the set." });
      reload();
    } else notify({ text: `Deleted ${set.name}` });
  }

  async function reorder(id: string, insertAt: number) {
    const from = sets.findIndex((s) => s.id === id);
    if (from === -1) return;
    const next = [...sets];
    const [item] = next.splice(from, 1);
    next.splice(insertAt > from ? insertAt - 1 : insertAt, 0, item);
    if (next.every((s, i) => s.id === sets[i].id)) return;
    setSets(next);
    const res = await fetch(`/api/gallery/${slug}/sets`, jsonInit("PATCH", { order: next.map((s) => s.id) }));
    if (!res.ok) {
      notify({ text: "Couldn't save the set order." });
      reload();
    }
  }

  /* ----- selection & drag ----- */

  function toggle(file: string, shift: boolean) {
    if (shift && anchor) {
      const ids = visible.map((p) => p.file);
      const [a, b] = [ids.indexOf(anchor), ids.indexOf(file)].sort((x, y) => x - y);
      if (a !== -1) {
        setSelected((prev) => Array.from(new Set([...prev, ...ids.slice(a, b + 1)])));
        return;
      }
    }
    setSelected((prev) => (prev.includes(file) ? prev.filter((id) => id !== file) : [...prev, file]));
    setAnchor(file);
  }

  function startPhotoDrag(event: React.DragEvent, file: string) {
    const ids = selected.includes(file) ? selected : [file];
    event.dataTransfer.setData(PHOTO_DRAG, JSON.stringify(ids));
    event.dataTransfer.effectAllowed = "move";
    if (ghost.current) {
      ghost.current.textContent = plural(ids.length, "photo");
      event.dataTransfer.setDragImage(ghost.current, 20, 20);
    }
    requestAnimationFrame(() => setDragIds(ids));
  }

  function endDrag() {
    setDragIds([]);
    setDropKey(null);
    setSetDrag(null);
  }

  function rowDropProps(key: string, setId: string | null, index: number | null) {
    return {
      onDragOver: (event: React.DragEvent<HTMLElement>) => {
        const types = event.dataTransfer.types;
        if (types.includes(SET_DRAG) && index !== null && setDrag) {
          event.preventDefault();
          const box = event.currentTarget.getBoundingClientRect();
          const insertAt = event.clientY < box.top + box.height / 2 ? index : index + 1;
          if (setDrag.insertAt !== insertAt) setSetDrag({ ...setDrag, insertAt });
          return;
        }
        if (types.includes(PHOTO_DRAG) || types.includes("Files")) {
          event.preventDefault();
          event.stopPropagation();
          event.dataTransfer.dropEffect = types.includes("Files") ? "copy" : "move";
          setDropKey(key);
          setFilesOver(false);
        }
      },
      onDragLeave: (event: React.DragEvent<HTMLElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) {
          setDropKey((current) => (current === key ? null : current));
        }
      },
      onDrop: (event: React.DragEvent<HTMLElement>) => {
        event.preventDefault();
        event.stopPropagation();
        if (event.dataTransfer.types.includes(SET_DRAG) && setDrag) {
          if (setDrag.insertAt !== null) reorder(setDrag.id, setDrag.insertAt);
        } else if (event.dataTransfer.files.length) {
          upload(event.dataTransfer.files, setId);
        } else {
          const raw = event.dataTransfer.getData(PHOTO_DRAG);
          if (raw) move(JSON.parse(raw) as string[], setId);
        }
        endDrag();
      },
    };
  }

  const mainDropProps = {
    onDragOver: (event: React.DragEvent) => {
      if (!event.dataTransfer.types.includes("Files")) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
      setFilesOver(true);
    },
    onDragLeave: (event: React.DragEvent<HTMLElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node)) setFilesOver(false);
    },
    onDrop: (event: React.DragEvent) => {
      if (!event.dataTransfer.files.length) return;
      event.preventDefault();
      setFilesOver(false);
      upload(event.dataTransfer.files, viewSetId);
    },
  };

  async function makeCover(file: string) {
    setMenu(null);
    const previous = meta.cover;
    setMeta((m) => ({ ...m, cover: file }));
    const res = await fetch(`/api/admin/galleries/${slug}`, jsonInit("PATCH", { cover: file }));
    if (res.ok) notify({ text: "Cover updated" });
    else {
      setMeta((m) => ({ ...m, cover: previous }));
      notify({ text: "Couldn't set the cover." });
    }
  }

  async function copyLink() {
    await navigator.clipboard.writeText(`${location.origin}/gallery/${slug}`).catch(() => {});
    notify({ text: "Client link copied" });
    setMenu(null);
  }

  /* ----- render ----- */

  const moveTargets = (current: string | null, onPick: (setId: string | null) => void) => (
    <>
      {sets.map((s) => (
        <MenuItem key={s.id} onClick={() => onPick(s.id)} checked={current === s.id}>
          {s.name}
        </MenuItem>
      ))}
      <MenuItem onClick={() => onPick(null)} checked={current === null}>
        <span className="italic">Unsorted</span>
      </MenuItem>
    </>
  );

  const setRow = (set: GallerySet, index: number) => {
    const active = tab === "photos" && view === set.id;
    const dropping = dropKey === set.id;
    if (renaming?.id === set.id) {
      return (
        <li key={set.id} className="px-3 py-2">
          <input
            autoFocus
            value={renaming.name}
            onChange={(e) => setRenaming({ id: set.id, name: e.target.value })}
            onBlur={saveRename}
            onKeyDown={(e) => {
              if (e.key === "Enter") saveRename();
              if (e.key === "Escape") setRenaming(null);
            }}
            aria-label="Set name"
            className="w-full rounded-md border border-brand px-3 py-2 text-[15px] focus:outline-none focus:ring-2 focus:ring-brand/30"
          />
        </li>
      );
    }
    return (
      <li key={set.id} className="relative" {...rowDropProps(set.id, set.id, index)}>
        {setDrag?.insertAt === index && <DropLine position="top" />}
        {setDrag?.insertAt === index + 1 && index === sets.length - 1 && <DropLine position="bottom" />}
        <div
          draggable
          onDragStart={(event) => {
            event.dataTransfer.setData(SET_DRAG, set.id);
            event.dataTransfer.effectAllowed = "move";
            setSetDrag({ id: set.id, insertAt: null });
          }}
          onDragEnd={endDrag}
          className={`group flex h-[52px] cursor-pointer items-center gap-3 pl-4 pr-2 transition-colors duration-150 ${
            dropping
              ? "bg-brand-soft shadow-[inset_0_0_0_2px_theme(colors.brand)]"
              : active
                ? "bg-panel"
                : "hover:bg-panel/70"
          } ${setDrag?.id === set.id ? "opacity-40" : ""}`}
          onClick={() => {
            setTab("photos");
            setView(set.id);
          }}
          onDoubleClick={() => setRenaming({ id: set.id, name: set.name })}
        >
          <span className="cursor-grab text-muted-light active:cursor-grabbing" title="Drag to reorder">
            <Icon d={icons.handle} className="size-4" />
          </span>
          <span className={`min-w-0 flex-1 truncate text-[15px] ${active ? "text-ink" : "text-ink-light"}`}>
            {set.name} <span className="text-muted">({set.photoIds.length})</span>
          </span>
          {dropping && dragIds.length > 0 && (
            <span className="shrink-0 rounded-full bg-brand px-2 py-0.5 text-xs text-white">+{dragIds.length}</span>
          )}
          <div className="relative" data-menu>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setMenu(menu === `set:${set.id}` ? null : `set:${set.id}`);
              }}
              aria-label={`${set.name} options`}
              className={`rounded-md p-1.5 text-muted transition-opacity hover:bg-white hover:text-ink ${
                menu === `set:${set.id}` ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus:opacity-100"
              }`}
            >
              <Icon d={icons.dots} className="size-5" />
            </button>
            {menu === `set:${set.id}` && (
              <Menu align="right">
                <MenuItem onClick={() => { setMenu(null); setRenaming({ id: set.id, name: set.name }); }}>Rename</MenuItem>
                <MenuItem onClick={() => { setMenu(null); fileInput.current?.setAttribute("data-set", set.id); fileInput.current?.click(); }}>
                  Upload photos
                </MenuItem>
                <MenuItem onClick={() => removeSet(set)} danger>
                  Delete set
                </MenuItem>
              </Menu>
            )}
          </div>
        </div>
      </li>
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-ink">
      <div ref={ghost} className="pointer-events-none fixed -left-[999px] top-0 rounded-full bg-brand px-3 py-1.5 text-sm font-medium text-white shadow-medium" />
      <input
        ref={fileInput}
        type="file"
        multiple
        accept={ACCEPTED_IMAGE_TYPES.join(",")}
        className="hidden"
        onChange={(e) => {
          const target = e.currentTarget.getAttribute("data-set");
          if (e.currentTarget.files?.length) upload(e.currentTarget.files, target === null ? viewSetId : target || null);
          e.currentTarget.removeAttribute("data-set");
          e.currentTarget.value = "";
        }}
      />

      {/* Top bar */}
      <header className="sticky top-0 z-30 flex h-[68px] shrink-0 items-center gap-4 border-b border-line bg-white/95 px-4 backdrop-blur sm:px-6">
        <a href="/admin" aria-label="Back to galleries" className="-ml-2 rounded-md p-2 text-ink-light hover:bg-panel hover:text-ink">
          <Icon d={icons.back} />
        </a>
        <div className="min-w-0">
          <p className="truncate text-lg leading-tight">{meta.title}</p>
          {meta.date && <p className="text-sm text-muted">{meta.date}</p>}
        </div>
        <button
          type="button"
          onClick={() => setTab("settings")}
          className="ml-2 hidden rounded-full bg-panel px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-ink-light hover:bg-line sm:block"
        >
          {meta.hidden ? "Hidden" : meta.locked ? "Password" : "Public"}
        </button>

        <div className="ml-auto flex items-center gap-1 sm:gap-3">
          <div className="flex items-center">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && (setQuery(""), setSearchOpen(false))}
              placeholder="Search file names"
              aria-label="Search photos by file name"
              className={`rounded-full bg-panel text-sm outline-none transition-all duration-300 ${
                searchOpen ? "mr-1 w-44 px-4 py-2 opacity-100 sm:w-56" : "w-0 px-0 py-2 opacity-0"
              }`}
              ref={searchInput}
              tabIndex={searchOpen ? 0 : -1}
            />
            <button
              type="button"
              onClick={() => {
                setSearchOpen((open) => !open);
                if (searchOpen) setQuery("");
              }}
              aria-label="Search"
              className="rounded-md p-2 text-ink-light hover:bg-panel hover:text-ink"
            >
              <Icon d={searchOpen ? icons.close : icons.search} />
            </button>
          </div>

          <div className="relative" data-menu>
            <button
              type="button"
              onClick={() => setMenu(menu === "more" ? null : "more")}
              className="flex items-center gap-1.5 rounded-md px-3 py-2 text-[15px] text-ink-light hover:bg-panel hover:text-ink"
            >
              More <Icon d={icons.chevron} className="size-4" />
            </button>
            {menu === "more" && (
              <Menu align="right">
                <MenuItem onClick={copyLink}>Copy client link</MenuItem>
                <MenuItem onClick={() => { setMenu(null); setTab("activity"); }}>Activity</MenuItem>
                <MenuItem onClick={() => { setMenu(null); setTab("settings"); }}>Settings</MenuItem>
                <MenuItem href="/admin/upload">Bulk upload page</MenuItem>
              </Menu>
            )}
          </div>

          <a
            href={`/gallery/${slug}`}
            target="_blank"
            rel="noopener"
            className="hidden rounded-md px-3 py-2 text-[15px] text-ink-light hover:bg-panel hover:text-ink sm:block"
          >
            Preview
          </a>
          <button
            type="button"
            onClick={copyLink}
            className="rounded-md bg-brand px-5 py-2.5 text-[15px] font-medium text-white transition-colors hover:bg-brand-dark"
          >
            Share
          </button>
        </div>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row">
        {/* Sidebar */}
        <aside className="shrink-0 border-b border-line lg:sticky lg:top-[68px] lg:h-[calc(100vh-68px)] lg:w-[260px] lg:overflow-y-auto lg:border-b-0 lg:border-r">
          <div className="relative hidden h-[180px] overflow-hidden bg-panel lg:block">
            {cover ? (
              <img key={cover.file} src={`/api/photos/${slug}/${cover.file}`} alt="" className="fade-in h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted">No cover yet</div>
            )}
          </div>

          <nav className="flex border-b border-line bg-white" aria-label="Editor sections">
            {([
              ["photos", icons.photos, "Photos"],
              ["activity", icons.activity, "Activity"],
              ["settings", icons.settings, "Settings"],
            ] as const).map(([key, d, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                aria-label={label}
                title={label}
                aria-current={tab === key}
                className={`relative flex flex-1 justify-center py-4 transition-colors ${
                  tab === key ? "text-ink" : "text-muted hover:text-ink"
                }`}
              >
                <Icon d={d} />
                <span
                  className={`absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-brand transition-transform duration-200 ${
                    tab === key ? "scale-x-100" : "scale-x-0"
                  }`}
                />
              </button>
            ))}
          </nav>

          <div className="flex items-center justify-between px-4 pb-2 pt-5">
            <span className="text-xs font-medium uppercase tracking-[0.12em] text-muted">Photos</span>
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="flex items-center gap-1.5 text-[15px] text-brand hover:text-brand-dark"
            >
              <Icon d={icons.plusCircle} className="size-[18px]" /> Add Set
            </button>
          </div>

          <ul onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setSetDrag((d) => d && { ...d, insertAt: null })}>
            {sets.map(setRow)}
            {adding && (
              <li className="px-3 py-2">
                <form onSubmit={addSet}>
                  <input
                    autoFocus
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    onBlur={addSet}
                    onKeyDown={(e) => e.key === "Escape" && (setAdding(false), setNewName(""))}
                    placeholder="Set name"
                    aria-label="New set name"
                    className="w-full rounded-md border border-brand px-3 py-2 text-[15px] focus:outline-none focus:ring-2 focus:ring-brand/30"
                  />
                </form>
              </li>
            )}
            {showUnsorted && (
              <li {...rowDropProps(UNSORTED, null, null)}>
                <button
                  type="button"
                  onClick={() => {
                    setTab("photos");
                    setView(UNSORTED);
                  }}
                  className={`flex h-[52px] w-full items-center gap-3 pl-4 pr-4 text-left transition-colors ${
                    dropKey === UNSORTED
                      ? "bg-brand-soft shadow-[inset_0_0_0_2px_theme(colors.brand)]"
                      : tab === "photos" && view === UNSORTED
                        ? "bg-panel"
                        : "hover:bg-panel/70"
                  }`}
                >
                  <span className="size-4" />
                  <span className="flex-1 truncate text-[15px] italic text-ink-light">
                    {sets.length ? "Unsorted" : "All photos"} <span className="not-italic text-muted">({unsortedCount})</span>
                  </span>
                </button>
              </li>
            )}
          </ul>

          {tab === "photos" && photos.length > 0 && (
            <p className="px-4 pb-6 pt-4 text-xs leading-relaxed text-muted-light">
              Drag photos onto a set to move them. Drag files from your computer onto a set to upload into it.
            </p>
          )}
        </aside>

        {/* Main */}
        <main className="relative min-w-0 flex-1 px-4 pb-28 pt-6 sm:px-8" {...(tab === "photos" ? mainDropProps : {})}>
          {tab === "photos" && (
            <>
              <div className="mb-6 flex items-center gap-2">
                <h1 className="min-w-0 flex-1 truncate text-2xl">
                  {viewName}
                  {query && <span className="ml-2 text-base text-muted">· {plural(visible.length, "match")}</span>}
                </h1>

                <div className="relative" data-menu>
                  <button
                    type="button"
                    onClick={() => setMenu(menu === "sort" ? null : "sort")}
                    aria-label="Sort photos"
                    title="Sort"
                    className="rounded-md p-2 text-ink-light hover:bg-panel hover:text-ink"
                  >
                    <Icon d={icons.sort} />
                  </button>
                  {menu === "sort" && (
                    <Menu align="right">
                      {([["uploaded", "Upload order"], ["name-asc", "File name A–Z"], ["name-desc", "File name Z–A"]] as const).map(([key, label]) => (
                        <MenuItem key={key} checked={sort === key} onClick={() => { setSort(key); setMenu(null); }}>
                          {label}
                        </MenuItem>
                      ))}
                    </Menu>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setDense((d) => !d)}
                  aria-label={dense ? "Larger thumbnails" : "Smaller thumbnails"}
                  title={dense ? "Larger thumbnails" : "Smaller thumbnails"}
                  className="rounded-md p-2 text-ink-light hover:bg-panel hover:text-ink"
                >
                  <Icon d={dense ? icons.grid : icons.gridSmall} />
                </button>
                <span className="mx-2 h-6 w-px bg-line" />
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="flex items-center gap-1.5 whitespace-nowrap text-[15px] text-brand hover:text-brand-dark"
                >
                  <Icon d={icons.plusCircle} className="size-[18px]" /> Add Media
                </button>
              </div>

              {visible.length === 0 && viewUploads.length === 0 ? (
                query ? (
                  <p className="py-24 text-center text-muted">No photos match “{query}”.</p>
                ) : (
                  <div
                    className={`flex min-h-[460px] flex-col items-center justify-center rounded-sm border-2 border-dashed px-6 text-center transition-colors duration-200 ${
                      filesOver ? "border-brand bg-brand-soft" : "border-line"
                    }`}
                  >
                    <span className={`mb-5 transition-colors ${filesOver ? "text-brand" : "text-muted-light"}`}>
                      <Icon d={icons.upload} className="size-12" />
                    </span>
                    <p className="text-lg font-medium text-ink-light">Drag photos here to upload</p>
                    <p className="mb-4 mt-5 text-sm text-ink-light">or upload files from:</p>
                    <button
                      type="button"
                      onClick={() => fileInput.current?.click()}
                      className="flex w-44 items-center justify-center gap-2 rounded-sm bg-panel py-2.5 text-[15px] text-ink-light transition-colors hover:bg-line"
                    >
                      <Icon d={icons.laptop} className="size-4" /> My Computer
                    </button>
                    {view !== UNSORTED && unsortedCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setView(UNSORTED)}
                        className="mt-6 text-sm text-brand hover:text-brand-dark"
                      >
                        Or move {plural(unsortedCount, "unsorted photo")} here →
                      </button>
                    )}
                  </div>
                )
              ) : (
                <ul
                  className={`grid ${dense ? "gap-2 [grid-template-columns:repeat(auto-fill,minmax(120px,1fr))]" : "gap-4 [grid-template-columns:repeat(auto-fill,minmax(190px,1fr))]"}`}
                >
                  {visible.map((photo) => {
                    const isSelected = selected.includes(photo.file);
                    const menuKey = `photo:${photo.file}`;
                    return (
                      <li
                        key={photo.file}
                        className={`group relative transition-opacity duration-200 ${dragIds.includes(photo.file) ? "opacity-30" : ""} ${menu === menuKey ? "z-20" : ""}`}
                      >
                        <div
                          draggable
                          onDragStart={(e) => startPhotoDrag(e, photo.file)}
                          onDragEnd={endDrag}
                          onClick={(e) => toggle(photo.file, e.shiftKey)}
                          onKeyDown={(e) => {
                            if (e.key === " " || e.key === "Enter") {
                              e.preventDefault();
                              toggle(photo.file, e.shiftKey);
                            }
                          }}
                          role="checkbox"
                          aria-checked={isSelected}
                          aria-label={photo.name}
                          tabIndex={0}
                          className={`relative flex aspect-square cursor-pointer items-center justify-center overflow-hidden bg-panel outline-none transition-shadow duration-150 focus-visible:ring-2 focus-visible:ring-brand ${
                            isSelected ? "shadow-[0_0_0_3px_theme(colors.brand)]" : ""
                          }`}
                        >
                          <img
                            src={`/api/photos/${slug}/${photo.file}`}
                            alt=""
                            loading="lazy"
                            draggable={false}
                            className={`fade-in max-h-full max-w-full object-contain transition-transform duration-300 ${isSelected ? "scale-[0.92]" : "group-hover:scale-[1.02]"}`}
                          />
                          <span className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/55 to-transparent px-2.5 pb-2 pt-6 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100">
                            {photo.name}
                          </span>
                          <span
                            aria-hidden="true"
                            className={`absolute left-2 top-2 flex size-6 items-center justify-center rounded-full border-2 transition-all duration-150 ${
                              isSelected
                                ? "scale-100 border-brand bg-brand text-white opacity-100"
                                : "scale-90 border-white bg-black/25 opacity-0 group-hover:scale-100 group-hover:opacity-100"
                            } ${selected.length > 0 && !isSelected ? "opacity-100" : ""}`}
                          >
                            {isSelected && <Icon d={icons.check} className="size-3.5" />}
                          </span>
                        </div>

                        <div className="absolute right-2 top-2" data-menu>
                          <button
                            type="button"
                            onClick={() => setMenu(menu === menuKey ? null : menuKey)}
                            aria-label={`Move ${photo.name}`}
                            title="Move to set"
                            className={`rounded-md bg-white/90 p-1 text-ink shadow-soft transition-opacity hover:bg-white ${
                              menu === menuKey ? "opacity-100" : "opacity-0 focus:opacity-100 group-hover:opacity-100"
                            }`}
                          >
                            <Icon d={icons.dots} className="size-5" />
                          </button>
                          {menu === menuKey && (
                            <Menu align="right" title="Move to">
                              {moveTargets(setOf.get(photo.file) ?? null, (setId) => {
                                setMenu(null);
                                move([photo.file], setId);
                              })}
                              <div className="my-1.5 border-t border-line" />
                              <MenuItem onClick={() => makeCover(photo.file)} checked={cover?.file === photo.file}>
                                Set as cover
                              </MenuItem>
                            </Menu>
                          )}
                        </div>
                      </li>
                    );
                  })}

                  {viewUploads.map((u) => (
                    <li key={u.key} className="scale-in relative">
                      <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-panel">
                        <img src={u.preview} alt="" className={`max-h-full max-w-full object-contain ${u.error ? "opacity-30" : "opacity-60"}`} />
                        {u.error ? (
                          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center">
                            <p className="text-xs font-medium text-heart">{u.error}</p>
                            <button type="button" onClick={() => dismissUpload(u.key)} className="text-xs text-ink underline">
                              Dismiss
                            </button>
                          </div>
                        ) : (
                          <div className="absolute inset-x-3 bottom-3 h-1 overflow-hidden rounded-full bg-white/70">
                            <div className="h-full rounded-full bg-brand transition-[width] duration-200" style={{ width: `${Math.round(u.progress * 100)}%` }} />
                          </div>
                        )}
                      </div>
                      <p className="mt-1 truncate text-xs text-muted">{u.name}</p>
                    </li>
                  ))}
                </ul>
              )}

              {filesOver && (visible.length > 0 || viewUploads.length > 0) && (
                <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-brand/10 backdrop-blur-[1px] lg:left-[260px] lg:top-[68px]">
                  <div className="scale-in rounded-lg border-2 border-dashed border-brand bg-white px-10 py-8 text-center shadow-medium">
                    <Icon d={icons.upload} className="mx-auto mb-3 size-10 text-brand" />
                    <p className="text-lg">Drop to upload to {viewName}</p>
                  </div>
                </div>
              )}
            </>
          )}

          {tab === "activity" && (
            <>
              <h1 className="mb-6 text-2xl">Activity</h1>
              <ActivityDashboard slug={slug} />
            </>
          )}

          {tab === "settings" && (
            <SettingsPanel
              slug={slug}
              meta={meta}
              onSaved={(next) => {
                setMeta(next);
                notify({ text: "Settings saved" });
              }}
              onError={(text) => notify({ text })}
            />
          )}
        </main>
      </div>

      {/* Selection bar */}
      {tab === "photos" && selected.length > 0 && (
        <div className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2 lg:ml-[130px]">
          <div className="scale-in flex items-center gap-1 rounded-full bg-ink py-1.5 pl-5 pr-1.5 text-sm text-white shadow-medium">
            <span className="mr-2 tabular-nums">{selected.length} selected</span>
            <div className="relative" data-menu>
              <button
                type="button"
                onClick={() => setMenu(menu === "bulk" ? null : "bulk")}
                className="flex items-center gap-1 rounded-full bg-brand px-4 py-2 font-medium hover:bg-brand-dark"
              >
                Move to <Icon d={icons.chevron} className="size-4 rotate-180" />
              </button>
              {menu === "bulk" && (
                <Menu align="left" up title={`Move ${plural(selected.length, "photo")} to`}>
                  {moveTargets(viewSetId, (setId) => {
                    setMenu(null);
                    move(selected, setId);
                  })}
                </Menu>
              )}
            </div>
            <button type="button" onClick={() => setSelected(visible.map((p) => p.file))} className="rounded-full px-3 py-2 hover:bg-white/10">
              Select all
            </button>
            <button type="button" onClick={() => setSelected([])} aria-label="Clear selection" className="rounded-full p-2 hover:bg-white/10">
              <Icon d={icons.close} className="size-4" />
            </button>
          </div>
        </div>
      )}

      {/* Toast */}
      <div role="status" aria-live="polite" className="fixed bottom-6 left-6 z-50">
        {toast && (
          <div key={toast.text} className="scale-in flex items-center gap-4 rounded-md bg-ink px-4 py-3 text-sm text-white shadow-medium">
            <span>{toast.text}</span>
            {toast.undo && (
              <button type="button" onClick={toast.undo} className="font-medium text-brand hover:text-white">
                Undo
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- Pieces ---------- */

function DropLine({ position }: { position: "top" | "bottom" }) {
  return (
    <span
      className={`pointer-events-none absolute inset-x-3 z-10 h-0.5 rounded-full bg-brand ${position === "top" ? "-top-px" : "-bottom-px"}`}
    />
  );
}

function Menu({
  children,
  align,
  up = false,
  title,
}: {
  children: React.ReactNode;
  align: "left" | "right";
  up?: boolean;
  title?: string;
}) {
  return (
    <div
      role="menu"
      className={`scale-in absolute z-50 max-h-80 min-w-48 overflow-y-auto rounded-md border border-line bg-white py-1.5 text-sm text-ink shadow-medium ${
        align === "right" ? "right-0" : "left-0"
      } ${up ? "bottom-full mb-2" : "top-full mt-1"}`}
    >
      {title && <p className="px-4 pb-1.5 pt-1 text-xs font-medium uppercase tracking-[0.1em] text-muted">{title}</p>}
      {children}
    </div>
  );
}

function MenuItem({
  children,
  onClick,
  href,
  checked,
  danger,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  href?: string;
  checked?: boolean;
  danger?: boolean;
}) {
  const className = `flex w-full items-center gap-3 px-4 py-2 text-left transition-colors hover:bg-panel ${danger ? "text-heart" : ""}`;
  const content = (
    <>
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {checked && <Icon d={icons.check} className="size-4 shrink-0 text-brand" />}
    </>
  );
  return href ? (
    <a role="menuitem" href={href} className={className}>
      {content}
    </a>
  ) : (
    <button role="menuitem" type="button" onClick={onClick} className={className}>
      {content}
    </button>
  );
}

function SettingsPanel({
  slug,
  meta,
  onSaved,
  onError,
}: {
  slug: string;
  meta: Meta;
  onSaved: (meta: Meta) => void;
  onError: (text: string) => void;
}) {
  const [title, setTitle] = useState(meta.title);
  const [date, setDate] = useState(meta.date);
  const [password, setPassword] = useState("");
  const [category, setCategory] = useState(meta.category);
  const [listed, setListed] = useState(!meta.hidden);
  const [knownCategories, setKnownCategories] = useState<string[]>([]);

  useEffect(() => {
    fetch("/api/admin/galleries")
      .then((res) => (res.ok ? res.json() : { galleries: [] }))
      .then(({ galleries }: { galleries: { category: string }[] }) =>
        setKnownCategories([...new Set(galleries.map((g) => g.category).filter(Boolean))].sort()),
      )
      .catch(() => {});
  }, []);
  const [saving, setSaving] = useState(false);

  async function save(body: Record<string, unknown>) {
    setSaving(true);
    const res = await fetch(`/api/admin/galleries/${slug}`, jsonInit("PATCH", body));
    setSaving(false);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return onError(data.error ?? "Couldn't save the settings.");
    setPassword("");
    const g = data.gallery;
    onSaved({ title: g.title, date: g.date, locked: g.locked, category: g.category, cover: g.cover, hidden: g.hidden });
  }

  const field =
    "w-full rounded-md border border-line px-4 py-2.5 text-[15px] focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

  return (
    <div className="max-w-xl">
      <h1 className="mb-8 text-2xl">Settings</h1>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save({ title, date, category, hidden: !listed, ...(password ? { password } : {}) });
        }}
        className="space-y-6"
      >
        <label className="block">
          <span className="mb-1.5 block text-sm text-muted">Gallery name</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required className={field} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm text-muted">Event date</span>
          <input value={date} onChange={(e) => setDate(e.target.value)} placeholder="September 20, 2026" className={field} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm text-muted">Category</span>
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            list="known-categories"
            placeholder="e.g. Wedding, Birthday, Corporate Event"
            className={field}
          />
          <datalist id="known-categories">
            {knownCategories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <span className="mt-1.5 block text-xs text-muted-light">Groups collections into tabs on your homepage.</span>
        </label>
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={listed}
            onChange={(e) => setListed(e.target.checked)}
            className="mt-0.5 size-4 accent-[#1fb895]"
          />
          <span>
            <span className="block text-[15px]">Show on homepage</span>
            <span className="block text-xs text-muted">
              {meta.locked
                ? "Visitors see the cover and title; the photos stay behind the password."
                : "Visitors can open this collection from your homepage."}
            </span>
          </span>
        </label>
        <div>
          <label className="block">
            <span className="mb-1.5 block text-sm text-muted">
              {meta.locked ? "Change password" : "Password (optional)"}
            </span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={4}
              autoComplete="new-password"
              placeholder={meta.locked ? "Leave blank to keep the current password" : "Leave blank for a public gallery"}
              className={field}
            />
          </label>
          {meta.locked && (
            <button
              type="button"
              disabled={saving}
              onClick={() => confirm("Remove the password? Anyone with the link will see the gallery.") && save({ password: null })}
              className="mt-2 text-sm text-heart hover:underline"
            >
              Remove password
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-brand px-6 py-2.5 text-[15px] font-medium text-white transition-colors hover:bg-brand-dark disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save"}
        </button>
      </form>
    </div>
  );
}
