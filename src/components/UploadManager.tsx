"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BRAND } from "@/data/galleries";

type Summary = { slug: string; title: string; date: string; count: number; locked: boolean };
type Item = {
  key: string;
  name: string;
  status: "queued" | "uploading" | "done" | "error";
  progress: number;
  error?: string;
  setId?: string;
};

type GallerySet = {
  id: string;
  name: string;
  description?: string;
  photoIds: string[];
};

const NEW = "__new__";
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];
const CONCURRENCY = 3;

const field =
  "w-full rounded-md border border-line bg-white px-4 py-3 text-base focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink";
const primary =
  "rounded-full bg-ink px-6 py-2.5 text-sm text-paper transition-opacity hover:opacity-90 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
const secondary =
  "rounded-full border border-ink px-5 py-2 text-sm transition-colors hover:bg-ink hover:text-paper disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
const label = "mb-2 block text-sm text-muted";

async function readSize(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return { width: img.naturalWidth, height: img.naturalHeight };
  } catch {
    throw new Error("This file couldn't be read as an image.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

function sendFile(
  slug: string,
  file: File,
  size: { width: number; height: number },
  setId: string | null,
  onProgress: (fraction: number) => void,
) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/admin/galleries/${slug}/photos`);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve();
      let message = "Upload failed.";
      try {
        message = JSON.parse(xhr.responseText).error ?? message;
      } catch {}
      reject(new Error(message));
    };
    xhr.onerror = () => reject(new Error("Network error. Try again."));
    const body = new FormData();
    body.append("file", file);
    body.append("width", String(size.width));
    body.append("height", String(size.height));
    if (setId) body.append("setId", setId);
    xhr.send(body);
  });
}

export default function UploadManager() {
  const router = useRouter();
  const [galleries, setGalleries] = useState<Summary[] | null>(null);
  const [selected, setSelected] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  // Sets management
  const [sets, setSets] = useState<GallerySet[]>([]);
  const [uploadToSet, setUploadToSet] = useState<string | null>(null);
  const [showNewSetForm, setShowNewSetForm] = useState(false);
  const [newSetName, setNewSetName] = useState("");
  const [newSetDescription, setNewSetDescription] = useState("");

  const loadSets = useCallback(async (slug: string) => {
    try {
      const res = await fetch(`/api/gallery/${slug}/sets`);
      if (res.ok) {
        const data = await res.json();
        setSets(data.sets || []);
      }
    } catch (error) {
      console.error("Failed to load sets:", error);
    }
  }, []);

  const load = useCallback(
    async (select?: string) => {
      const res = await fetch("/api/admin/galleries");
      if (res.status === 401) {
        router.refresh();
        return;
      }
      const data = await res.json();
      const list: Summary[] = data.galleries;
      setGalleries(list);
      const selectedSlug = select ?? (list[0]?.slug || NEW);
      setSelected(selectedSlug);
      if (selectedSlug !== NEW) {
        loadSets(selectedSlug);
      }
    },
    [router, loadSets],
  );

  useEffect(() => {
    load();
  }, [load]);

  const current = galleries?.find((g) => g.slug === selected);
  const uploading = items.some((i) => i.status === "queued" || i.status === "uploading");

  async function request(url: string, method: string, body: unknown) {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, data };
  }

  async function createGallery(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    const { ok, data } = await request("/api/admin/galleries", "POST", { title, date, password });
    setBusy(false);
    if (!ok) return setMessage(data.error ?? "Couldn't create the gallery.");
    setTitle("");
    setDate("");
    setPassword("");
    await load(data.gallery.slug);
  }

  async function changePassword(value: string | null) {
    if (!current) return;
    setBusy(true);
    setMessage(null);
    const { ok, data } = await request(`/api/admin/galleries/${current.slug}`, "PATCH", { password: value });
    setBusy(false);
    if (!ok) return setMessage(data.error ?? "Couldn't update the password.");
    setNewPassword("");
    setMessage(value === null ? "Password removed." : "Password updated.");
    await load(current.slug);
  }

  async function uploadFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    if (!current || files.length === 0) return;
    const slug = current.slug;
    setMessage(null);

    const batch = files.map((file, i) => ({ file, key: `${Date.now()}-${i}-${file.name}` }));
    setItems((prev) => [
      ...batch.map((b) => ({ key: b.key, name: b.file.name, status: "queued" as const, progress: 0, setId: uploadToSet || undefined })),
      ...prev,
    ]);
    const patch = (key: string, change: Partial<Item>) =>
      setItems((prev) => prev.map((item) => (item.key === key ? { ...item, ...change } : item)));

    let next = 0;
    async function worker() {
      while (next < batch.length) {
        const { file, key } = batch[next++];
        try {
          if (!ACCEPTED.includes(file.type)) throw new Error("Only JPEG, PNG or WebP photos.");
          patch(key, { status: "uploading" });
          const size = await readSize(file);
          await sendFile(slug, file, size, uploadToSet, (p) => patch(key, { progress: p }));
          patch(key, { status: "done", progress: 1 });
        } catch (err) {
          patch(key, { status: "error", error: err instanceof Error ? err.message : "Upload failed." });
        }
      }
    }
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
    await load(slug);
    if (uploadToSet) {
      await loadSets(slug);
    }
  }

  async function createNewSet() {
    if (!current || !newSetName.trim()) return;
    try {
      const res = await fetch(`/api/gallery/${current.slug}/sets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newSetName,
          description: newSetDescription || undefined,
        }),
      });
      
      if (res.ok) {
        const data = await res.json();
        await loadSets(current.slug);
        setUploadToSet(data.set.id);
        setNewSetName("");
        setNewSetDescription("");
        setShowNewSetForm(false);
        setMessage(`Created set: ${data.set.name}`);
      }
    } catch (error) {
      setMessage("Failed to create set");
    }
  }

  async function copyLink() {
    if (!current) return;
    try {
      await navigator.clipboard.writeText(`${location.origin}/gallery/${current.slug}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setMessage("Couldn't copy. Open the gallery and copy the address from your browser.");
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.refresh();
  }

  return (
    <>
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-8">
          <p className="font-serif text-xl font-medium">{BRAND}</p>
          <button
            type="button"
            onClick={logout}
            className="text-sm text-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
          >
            Log out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-8 sm:py-16">
        <h1 className="font-serif text-4xl font-light sm:text-5xl">Upload photos</h1>

        {galleries === null ? (
          <p className="mt-10 text-muted">Loading…</p>
        ) : (
          <>
            <div className="mt-10">
              <label htmlFor="gallery-select" className={label}>
                Gallery
              </label>
              <select
                id="gallery-select"
                value={selected}
                disabled={uploading}
                onChange={(event) => {
                  const newValue = event.target.value;
                  setSelected(newValue);
                  setMessage(null);
                  setUploadToSet(null);
                  if (newValue !== NEW) {
                    loadSets(newValue);
                  } else {
                    setSets([]);
                  }
                }}
                className={field}
              >
                {galleries.map((g) => (
                  <option key={g.slug} value={g.slug}>
                    {g.title}
                  </option>
                ))}
                <option value={NEW}>New gallery…</option>
              </select>
            </div>

            {selected === NEW || !current ? (
              <form onSubmit={createGallery} className="mt-10 space-y-6">
                <div>
                  <label htmlFor="new-title" className={label}>
                    Gallery title
                  </label>
                  <input
                    id="new-title"
                    required
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="A Beautiful Celebration"
                    className={field}
                  />
                </div>
                <div className="grid gap-6 sm:grid-cols-2">
                  <div>
                    <label htmlFor="new-date" className={label}>
                      Event date
                    </label>
                    <input
                      id="new-date"
                      type="date"
                      value={date}
                      onChange={(event) => setDate(event.target.value)}
                      className={field}
                    />
                  </div>
                  <div>
                    <label htmlFor="new-password" className={label}>
                      Gallery password (optional)
                    </label>
                    <input
                      id="new-password"
                      type="text"
                      autoComplete="off"
                      minLength={4}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className={field}
                    />
                  </div>
                </div>
                <button type="submit" disabled={busy} className={primary}>
                  {busy ? "Creating…" : "Create gallery"}
                </button>
              </form>
            ) : (
              <div className="mt-10">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-muted">
                  <span>
                    {current.count} {current.count === 1 ? "photo" : "photos"}
                  </span>
                  <span>{current.locked ? "Password protected" : "No password"}</span>
                  <a
                    href={`/gallery/${current.slug}`}
                    target="_blank"
                    rel="noopener"
                    className="text-ink underline underline-offset-4"
                  >
                    View gallery
                  </a>
                  <a
                    href={`/admin/gallery/${current.slug}`}
                    className="text-ink underline underline-offset-4"
                  >
                    Activity & Sets
                  </a>
                  <button type="button" onClick={copyLink} className="text-ink underline underline-offset-4">
                    {copied ? "Link copied" : "Copy link"}
                  </button>
                </div>

                {/* Set Selector */}
                <div className="mt-6 rounded-2xl border-2 border-line bg-line-light/30 p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <label className="text-sm font-medium text-ink">Upload photos to:</label>
                    <button
                      type="button"
                      onClick={() => setShowNewSetForm(!showNewSetForm)}
                      className="btn-pill btn-secondary px-4 py-2 text-xs"
                    >
                      {showNewSetForm ? "Cancel" : "+ New Set"}
                    </button>
                  </div>

                  {showNewSetForm ? (
                    <div className="space-y-3">
                      <input
                        type="text"
                        value={newSetName}
                        onChange={(e) => setNewSetName(e.target.value)}
                        placeholder="Set name (e.g., Ceremony)"
                        className="w-full rounded-full border-2 border-line px-4 py-2 text-sm focus:border-ink focus:outline-none"
                      />
                      <input
                        type="text"
                        value={newSetDescription}
                        onChange={(e) => setNewSetDescription(e.target.value)}
                        placeholder="Description (optional)"
                        className="w-full rounded-full border-2 border-line px-4 py-2 text-sm focus:border-ink focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={createNewSet}
                        disabled={!newSetName.trim()}
                        className="btn-pill btn-primary w-full disabled:opacity-40"
                      >
                        Create & Upload to This Set
                      </button>
                    </div>
                  ) : (
                    <>
                      <select
                        value={uploadToSet || ""}
                        onChange={(e) => setUploadToSet(e.target.value || null)}
                        className="w-full rounded-full border-2 border-line bg-white px-6 py-3 text-base focus:border-ink focus:outline-none"
                      >
                        <option value="">📁 All Photos (No specific set)</option>
                        {sets.map((set) => (
                          <option key={set.id} value={set.id}>
                            📂 {set.name} ({set.photoIds.length} photos)
                          </option>
                        ))}
                      </select>

                      {uploadToSet && (
                        <div className="mt-3 rounded-full bg-accent/10 px-4 py-2 text-center text-sm text-accent">
                          ✓ Photos will be automatically added to{" "}
                          <strong>{sets.find((s) => s.id === uploadToSet)?.name}</strong>
                        </div>
                      )}

                      {sets.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2">
                          <span className="text-xs text-muted">Quick switch:</span>
                          {sets.map((set) => (
                            <button
                              key={set.id}
                              type="button"
                              onClick={() => setUploadToSet(set.id)}
                              className={`rounded-full px-3 py-1 text-xs transition-all ${
                                uploadToSet === set.id
                                  ? "bg-ink text-white"
                                  : "border border-line bg-white hover:border-ink"
                              }`}
                            >
                              {set.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>

                <label
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setDragging(false);
                    uploadFiles(event.dataTransfer.files);
                  }}
                  className={`mt-6 flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed px-6 py-16 text-center transition-colors focus-within:border-ink ${
                    dragging ? "border-ink bg-line/60" : "border-muted/60 hover:border-ink"
                  }`}
                >
                  <input
                    type="file"
                    multiple
                    accept={ACCEPTED.join(",")}
                    className="sr-only"
                    onChange={(event) => {
                      if (event.target.files) uploadFiles(event.target.files);
                      event.target.value = "";
                    }}
                  />
                  <span className="font-serif text-2xl">Drop photos here</span>
                  <span className="mt-2 text-sm text-muted">or click to choose files. JPEG, PNG or WebP, up to 40 MB each.</span>
                </label>

                {items.length > 0 && (
                  <ul className="mt-8 max-h-96 divide-y divide-line overflow-auto border-y border-line" aria-live="polite">
                    {items.map((item) => (
                      <li key={item.key} className="py-3">
                        <div className="flex items-baseline justify-between gap-4 text-sm">
                          <span className="truncate">{item.name}</span>
                          <span className={`shrink-0 ${item.status === "error" ? "text-heart" : "text-muted"}`}>
                            {item.status === "queued" && "Waiting"}
                            {item.status === "uploading" && `${Math.round(item.progress * 100)}%`}
                            {item.status === "done" && "Uploaded"}
                            {item.status === "error" && item.error}
                          </span>
                        </div>
                        {(item.status === "uploading" || item.status === "queued") && (
                          <div className="mt-2 h-px w-full bg-line">
                            <div
                              className="h-px bg-ink transition-[width] duration-200"
                              style={{ width: `${item.progress * 100}%` }}
                            />
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}

                <details className="mt-10 border-t border-line pt-6">
                  <summary className="cursor-pointer text-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">
                    Gallery password
                  </summary>
                  <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                    <label htmlFor="change-password" className="sr-only">
                      New password
                    </label>
                    <input
                      id="change-password"
                      type="text"
                      autoComplete="off"
                      placeholder={current.locked ? "New password" : "Set a password"}
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      className={field}
                    />
                    <button
                      type="button"
                      disabled={busy || newPassword.length < 4}
                      onClick={() => changePassword(newPassword)}
                      className={`${primary} shrink-0`}
                    >
                      {current.locked ? "Change" : "Set password"}
                    </button>
                    {current.locked && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => changePassword(null)}
                        className={`${secondary} shrink-0`}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </details>
              </div>
            )}

            <p role="status" className="mt-6 min-h-5 text-sm text-muted">
              {message}
            </p>
          </>
        )}
      </main>
    </>
  );
}
