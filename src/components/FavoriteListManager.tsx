"use client";

import { useState, useEffect } from "react";

export type FavoriteList = {
  id: string;
  name: string;
  clientEmail: string;
  createdAt: string;
  selectionLimit?: number;
  items: Array<{
    photoId: string;
    note?: string;
    addedAt: string;
  }>;
  submitted: boolean;
  submittedAt?: string;
};

type Props = {
  slug: string;
  clientEmail: string;
  onListChange: (lists: FavoriteList[]) => void;
};

export default function FavoriteListManager({ slug, clientEmail, onListChange }: Props) {
  const [lists, setLists] = useState<FavoriteList[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewListForm, setShowNewListForm] = useState(false);
  const [newListName, setNewListName] = useState("");
  const [newListLimit, setNewListLimit] = useState<number | undefined>();

  useEffect(() => {
    loadLists();
  }, [slug, clientEmail]);

  async function loadLists() {
    try {
      const res = await fetch(`/api/gallery/${slug}/favorites?clientEmail=${encodeURIComponent(clientEmail)}`);
      if (res.ok) {
        const data = await res.json();
        setLists(data.favoriteLists || []);
        onListChange(data.favoriteLists || []);
      }
    } catch (error) {
      console.error("Failed to load favorite lists:", error);
    } finally {
      setLoading(false);
    }
  }

  async function createList() {
    if (!newListName.trim()) return;

    try {
      const res = await fetch(`/api/gallery/${slug}/favorites`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          clientEmail,
          name: newListName,
          selectionLimit: newListLimit || undefined,
        }),
      });

      if (res.ok) {
        await loadLists();
        setNewListName("");
        setNewListLimit(undefined);
        setShowNewListForm(false);
      }
    } catch (error) {
      console.error("Failed to create list:", error);
    }
  }

  if (loading) {
    return (
      <div className="rounded-lg border border-line bg-paper p-6">
        <p className="text-muted">Loading your favorite lists...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {lists.length > 0 && (
        <div className="space-y-3">
          {lists.map((list) => (
            <div
              key={list.id}
              className="rounded-lg border border-line bg-paper p-4 transition-colors hover:border-ink"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-medium text-ink">{list.name}</h3>
                  <p className="mt-1 text-sm text-muted">
                    {list.items.length} photo{list.items.length !== 1 ? "s" : ""}
                    {list.selectionLimit && ` (max ${list.selectionLimit})`}
                  </p>
                  {list.submitted && (
                    <p className="mt-1 text-xs text-muted">
                      Submitted {new Date(list.submittedAt!).toLocaleDateString()}
                    </p>
                  )}
                </div>
                {list.items.length > 0 && (
                  <a
                    href={`/api/gallery/${slug}/download?favoriteListId=${list.id}&clientEmail=${encodeURIComponent(clientEmail)}`}
                    className="rounded border border-ink px-3 py-1 text-sm transition-colors hover:bg-ink hover:text-paper"
                  >
                    Download
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showNewListForm ? (
        <div className="rounded-lg border border-line bg-paper p-4">
          <h3 className="mb-3 font-medium text-ink">New Favorite List</h3>
          <input
            type="text"
            value={newListName}
            onChange={(e) => setNewListName(e.target.value)}
            placeholder="List name (e.g., 'My Top Picks')"
            className="w-full rounded border border-line bg-paper px-3 py-2 text-ink focus:border-ink focus:outline-none"
          />
          <div className="mt-3">
            <label className="block text-sm text-muted">
              Selection limit (optional)
              <input
                type="number"
                min="1"
                value={newListLimit || ""}
                onChange={(e) => setNewListLimit(e.target.value ? parseInt(e.target.value) : undefined)}
                placeholder="No limit"
                className="mt-1 w-full rounded border border-line bg-paper px-3 py-2 text-ink focus:border-ink focus:outline-none"
              />
            </label>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              onClick={createList}
              disabled={!newListName.trim()}
              className="rounded bg-ink px-4 py-2 text-sm text-paper transition-colors hover:bg-ink/90 disabled:opacity-50"
            >
              Create List
            </button>
            <button
              onClick={() => {
                setShowNewListForm(false);
                setNewListName("");
                setNewListLimit(undefined);
              }}
              className="rounded border border-line px-4 py-2 text-sm transition-colors hover:bg-line"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setShowNewListForm(true)}
          className="w-full rounded-lg border border-dashed border-line bg-paper p-4 text-sm text-muted transition-colors hover:border-ink hover:text-ink"
        >
          + Create New Favorite List
        </button>
      )}
    </div>
  );
}
