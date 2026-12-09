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
  const [quickMode, setQuickMode] = useState(false);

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

  const categoryTemplates = [
    { name: "Ceremony", description: "Wedding ceremony photos" },
    { name: "Reception", description: "Reception and party photos" },
    { name: "Portraits", description: "Couple and family portraits" },
    { name: "Details", description: "Rings, decorations, and details" },
    { name: "Getting Ready", description: "Preparation photos" },
    { name: "Highlights", description: "Best moments" },
  ];

  async function quickCreateCategory(template: { name: string; description: string }) {
    try {
      const res = await fetch(`/api/gallery/${slug}/sets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: template.name,
          description: template.description,
        }),
      });

      if (res.ok) {
        await loadSets();
      }
    } catch (error) {
      console.error("Failed to create category:", error);
    }
  }

  if (loading) {
    return <p className="text-muted">Loading categories...</p>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-hero">Photo Categories</h2>
        <p className="mt-2 text-base text-muted">
          Organize your gallery into sections for better client experience
        </p>
      </div>

      {/* Quick Category Templates */}
      {sets.length === 0 && !quickMode && (
        <div className="rounded-2xl border-2 border-dashed border-line bg-line-light/30 p-8">
          <h3 className="mb-4 text-center font-serif text-2xl">Quick Start</h3>
          <p className="mb-6 text-center text-sm text-muted">
            Create common categories for your event
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {categoryTemplates.map((template) => (
              <button
                key={template.name}
                onClick={() => quickCreateCategory(template)}
                className="btn-pill btn-secondary px-4 py-3 text-sm"
              >
                + {template.name}
              </button>
            ))}
          </div>
          <p className="mt-6 text-center text-xs text-muted">
            Or create your own category below
          </p>
        </div>
      )}

      {sets.length > 0 && (
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-serif text-xl">Your Categories ({sets.length})</h3>
            <p className="text-sm text-muted">
              {photos.length} total photos
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sets.map((set) => (
              <div key={set.id} className="group rounded-2xl border border-line bg-white p-6 shadow-soft transition-all hover:shadow-medium">
                <div className="mb-4">
                  <h3 className="font-serif text-2xl text-ink">{set.name}</h3>
                  {set.description && (
                    <p className="mt-2 text-sm text-muted">{set.description}</p>
                  )}
                </div>
                
                <div className="mb-4 flex items-center gap-2">
                  <div className="flex-1 rounded-full bg-line-light">
                    <div 
                      className="h-2 rounded-full bg-accent transition-all"
                      style={{ width: `${(set.photoIds.length / photos.length) * 100}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium text-muted">
                    {set.photoIds.length}
                  </span>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setEditing(set.id);
                      setSelectedPhotos(set.photoIds);
                      setShowPhotoPicker(true);
                    }}
                    className="btn-pill btn-secondary flex-1 px-4 py-2 text-sm"
                  >
                    Edit Photos
                  </button>
                  <button
                    onClick={() => deleteSet(set.id)}
                    className="rounded-full border-2 border-heart px-4 py-2 text-sm text-heart transition-all hover:bg-heart hover:text-white"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-2xl border-2 border-line bg-line-light/30 p-8">
        <h3 className="mb-6 font-serif text-2xl">Create New Category</h3>
        
        {/* Quick templates */}
        {newSetName === "" && (
          <div className="mb-6">
            <p className="mb-3 text-sm text-muted">Quick templates:</p>
            <div className="flex flex-wrap gap-2">
              {categoryTemplates.map((template) => (
                <button
                  key={template.name}
                  onClick={() => {
                    setNewSetName(template.name);
                    setNewSetDescription(template.description);
                  }}
                  className="rounded-full border border-line bg-white px-4 py-1.5 text-sm transition-colors hover:border-ink hover:bg-line-light"
                >
                  {template.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-ink">
              Category Name *
            </label>
            <input
              type="text"
              value={newSetName}
              onChange={(e) => setNewSetName(e.target.value)}
              placeholder="e.g., Ceremony, Reception, Portraits..."
              className="w-full rounded-full border-2 border-line bg-white px-6 py-3 text-ink transition-all focus:border-ink focus:outline-none focus:shadow-soft"
            />
          </div>
          
          <div>
            <label className="mb-2 block text-sm font-medium text-ink">
              Description <span className="text-muted">(optional)</span>
            </label>
            <textarea
              value={newSetDescription}
              onChange={(e) => setNewSetDescription(e.target.value)}
              placeholder="Brief description of this category..."
              className="w-full rounded-2xl border-2 border-line bg-white px-6 py-3 text-ink transition-all focus:border-ink focus:outline-none focus:shadow-soft"
              rows={3}
            />
          </div>

          <button
            onClick={createSet}
            disabled={!newSetName.trim()}
            className="btn-pill btn-primary w-full disabled:opacity-40 disabled:hover:scale-100"
          >
            Create Category
          </button>
        </div>
      </div>

      {showPhotoPicker && editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6 backdrop-blur-md">
          <div className="max-h-[90vh] w-full max-w-6xl overflow-auto rounded-3xl bg-white p-8 shadow-medium">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-hero">Select Photos</h3>
                <p className="mt-1 text-sm text-muted">
                  Click photos to add them to this category
                </p>
              </div>
              <button
                onClick={() => {
                  setShowPhotoPicker(false);
                  setEditing(null);
                  setSelectedPhotos([]);
                }}
                className="btn-pill btn-ghost px-5 py-2"
              >
                Cancel
              </button>
            </div>

            <div className="mb-6 flex items-center justify-between rounded-full bg-line-light px-6 py-3">
              <span className="text-sm font-medium text-ink">
                {selectedPhotos.length} of {photos.length} photos selected
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedPhotos(photos.map((p) => p.file))}
                  className="text-sm text-accent hover:underline"
                >
                  Select All
                </button>
                <span className="text-muted">•</span>
                <button
                  onClick={() => setSelectedPhotos([])}
                  className="text-sm text-muted hover:text-ink hover:underline"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-6">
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
                    className={`group relative overflow-hidden rounded-xl border-2 transition-all duration-300 ${
                      isSelected 
                        ? "border-accent shadow-medium scale-95" 
                        : "border-transparent hover:border-line hover:shadow-soft"
                    }`}
                  >
                    <img
                      src={`/api/photos/${slug}/${photo.file}`}
                      alt={photo.name}
                      className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    {isSelected && (
                      <div className="absolute inset-0 flex items-center justify-center bg-accent/40 backdrop-blur-[1px]">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-white shadow-medium">
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20 6 9 17 4 12"></polyline>
                          </svg>
                        </div>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-8 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowPhotoPicker(false);
                  setEditing(null);
                  setSelectedPhotos([]);
                }}
                className="btn-pill btn-ghost px-6 py-3"
              >
                Cancel
              </button>
              <button
                onClick={() => updateSet(editing, selectedPhotos)}
                className="btn-pill btn-primary px-6 py-3"
              >
                Save Category ({selectedPhotos.length} photos)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
