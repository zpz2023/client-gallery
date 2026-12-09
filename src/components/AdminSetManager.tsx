"use client";

import { useState, useEffect } from "react";

type GallerySet = {
  id: string;
  name: string;
  description?: string;
  photoIds: string[];
};

type Photo = {
  file: string;
  name: string;
  width: number;
  height: number;
};

type Props = {
  slug: string;
  photos: Photo[];
};

export default function AdminSetManager({ slug, photos }: Props) {
  const [sets, setSets] = useState<GallerySet[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [newSetName, setNewSetName] = useState("");
  const [newSetDescription, setNewSetDescription] = useState("");
  const [selectedPhotos, setSelectedPhotos] = useState<string[]>([]);
  const [showPhotoPicker, setShowPhotoPicker] = useState(false);

  useEffect(() => {
    loadSets();
  }, [slug]);

  async function loadSets() {
    try {
      const res = await fetch(`/api/gallery/${slug}/sets`);
      if (res.ok) {
        const data = await res.json();
        setSets(data.sets || []);
      }
    } catch (error) {
      console.error("Failed to load sets:", error);
    } finally {
      setLoading(false);
    }
  }

  async function createSet() {
    if (!newSetName.trim()) return;

    try {
      const res = await fetch(`/api/gallery/${slug}/sets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newSetName,
          description: newSetDescription,
        }),
      });

      if (res.ok) {
        await loadSets();
        setNewSetName("");
        setNewSetDescription("");
      }
    } catch (error) {
      console.error("Failed to create set:", error);
    }
  }

  async function updateSet(setId: string, photoIds: string[]) {
    try {
      const res = await fetch(`/api/gallery/${slug}/sets`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ setId, photoIds }),
      });

      if (res.ok) {
        await loadSets();
        setEditing(null);
        setSelectedPhotos([]);
        setShowPhotoPicker(false);
      }
    } catch (error) {
      console.error("Failed to update set:", error);
    }
  }

  async function deleteSet(setId: string) {
    if (!confirm("Delete this set? Photos will not be deleted.")) return;

    try {
      const res = await fetch(`/api/gallery/${slug}/sets?setId=${setId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        await loadSets();
      }
    } catch (error) {
      console.error("Failed to delete set:", error);
    }
  }

  if (loading) {
    return <p className="text-muted">Loading sets...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl">Photo Sets</h2>
        <p className="mt-1 text-sm text-muted">
          Organize photos into sub-galleries (e.g., Ceremony, Reception, Portraits)
        </p>
      </div>

      {sets.length > 0 && (
        <div className="space-y-3">
          {sets.map((set) => (
            <div key={set.id} className="rounded-lg border border-line bg-paper p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-medium text-ink">{set.name}</h3>
                  {set.description && (
                    <p className="mt-1 text-sm text-muted">{set.description}</p>
                  )}
                  <p className="mt-2 text-sm text-muted">
                    {set.photoIds.length} photo{set.photoIds.length !== 1 ? "s" : ""}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setEditing(set.id);
                      setSelectedPhotos(set.photoIds);
                      setShowPhotoPicker(true);
                    }}
                    className="rounded border border-ink px-3 py-1 text-sm transition-colors hover:bg-ink hover:text-paper"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => deleteSet(set.id)}
                    className="rounded border border-heart px-3 py-1 text-sm text-heart transition-colors hover:bg-heart hover:text-paper"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-lg border border-line bg-paper p-4">
        <h3 className="mb-3 font-medium text-ink">Create New Set</h3>
        <input
          type="text"
          value={newSetName}
          onChange={(e) => setNewSetName(e.target.value)}
          placeholder="Set name (e.g., 'Ceremony')"
          className="w-full rounded border border-line bg-paper px-3 py-2 text-ink focus:border-ink focus:outline-none"
        />
        <textarea
          value={newSetDescription}
          onChange={(e) => setNewSetDescription(e.target.value)}
          placeholder="Description (optional)"
          className="mt-3 w-full rounded border border-line bg-paper px-3 py-2 text-ink focus:border-ink focus:outline-none"
          rows={2}
        />
        <button
          onClick={createSet}
          disabled={!newSetName.trim()}
          className="mt-3 rounded bg-ink px-4 py-2 text-sm text-paper transition-colors hover:bg-ink/90 disabled:opacity-50"
        >
          Create Set
        </button>
      </div>

      {showPhotoPicker && editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-auto rounded-lg bg-paper p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-serif text-2xl">Select Photos for Set</h3>
              <button
                onClick={() => {
                  setShowPhotoPicker(false);
                  setEditing(null);
                  setSelectedPhotos([]);
                }}
                className="text-sm text-muted hover:text-ink"
              >
                Cancel
              </button>
            </div>

            <div className="mb-4 text-sm text-muted">
              {selectedPhotos.length} photo{selectedPhotos.length !== 1 ? "s" : ""} selected
            </div>

            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5">
              {photos.map((photo) => {
                const isSelected = selectedPhotos.includes(photo.file);
                return (
                  <button
                    key={photo.file}
                    onClick={() => {
                      setSelectedPhotos((prev) =>
                        isSelected
                          ? prev.filter((id) => id !== photo.file)
                          : [...prev, photo.file]
                      );
                    }}
                    className={`relative overflow-hidden rounded border-2 transition-all ${
                      isSelected ? "border-ink" : "border-transparent"
                    }`}
                  >
                    <img
                      src={`/api/photos/${slug}/${photo.file}`}
                      alt={photo.name}
                      className="aspect-square w-full object-cover"
                    />
                    {isSelected && (
                      <div className="absolute inset-0 flex items-center justify-center bg-ink/30">
                        <span className="text-2xl text-white">✓</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowPhotoPicker(false);
                  setEditing(null);
                  setSelectedPhotos([]);
                }}
                className="rounded border border-line px-4 py-2 text-sm transition-colors hover:bg-line"
              >
                Cancel
              </button>
              <button
                onClick={() => updateSet(editing, selectedPhotos)}
                className="rounded bg-ink px-4 py-2 text-sm text-paper transition-colors hover:bg-ink/90"
              >
                Save Set
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
