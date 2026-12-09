"use client";

import { useState, useEffect } from "react";

type ActivityLog = {
  timestamp: string;
  type: "view" | "download" | "favorite" | "unfavorite" | "unlock";
  clientEmail?: string;
  photoId?: string;
  favoriteListId?: string;
  metadata?: Record<string, unknown>;
};

type Stats = {
  totalViews: number;
  totalDownloads: number;
  totalFavorites: number;
  uniqueVisitors: number;
  favoriteLists: number;
  submittedLists: number;
};

type Props = {
  slug: string;
};

export default function ActivityDashboard({ slug }: Props) {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<string>("all");

  useEffect(() => {
    loadActivity();
  }, [slug, filterType]);

  async function loadActivity() {
    try {
      const typeParam = filterType !== "all" ? `&type=${filterType}` : "";
      const res = await fetch(`/api/gallery/${slug}/activity?limit=100${typeParam}`);
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs);
        setStats(data.stats);
      }
    } catch (error) {
      console.error("Failed to load activity:", error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-lg border border-line bg-paper p-6">
        <p className="text-muted">Loading activity...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {stats && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-lg border border-line bg-paper p-4">
            <p className="text-2xl font-semibold text-ink">{stats.totalViews}</p>
            <p className="mt-1 text-sm text-muted">Total Views</p>
          </div>
          <div className="rounded-lg border border-line bg-paper p-4">
            <p className="text-2xl font-semibold text-ink">{stats.uniqueVisitors}</p>
            <p className="mt-1 text-sm text-muted">Unique Visitors</p>
          </div>
          <div className="rounded-lg border border-line bg-paper p-4">
            <p className="text-2xl font-semibold text-ink">{stats.totalDownloads}</p>
            <p className="mt-1 text-sm text-muted">Downloads</p>
          </div>
          <div className="rounded-lg border border-line bg-paper p-4">
            <p className="text-2xl font-semibold text-ink">{stats.totalFavorites}</p>
            <p className="mt-1 text-sm text-muted">Favorites</p>
          </div>
          <div className="rounded-lg border border-line bg-paper p-4">
            <p className="text-2xl font-semibold text-ink">{stats.favoriteLists}</p>
            <p className="mt-1 text-sm text-muted">Favorite Lists</p>
          </div>
          <div className="rounded-lg border border-line bg-paper p-4">
            <p className="text-2xl font-semibold text-ink">{stats.submittedLists}</p>
            <p className="mt-1 text-sm text-muted">Submitted</p>
          </div>
        </div>
      )}

      <div className="rounded-lg border border-line bg-paper p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-2xl">Recent Activity</h2>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="rounded border border-line bg-paper px-3 py-1 text-sm focus:border-ink focus:outline-none"
          >
            <option value="all">All Activity</option>
            <option value="view">Views</option>
            <option value="download">Downloads</option>
            <option value="favorite">Favorites</option>
            <option value="unlock">Unlocks</option>
          </select>
        </div>

        {logs.length === 0 ? (
          <p className="py-8 text-center text-muted">No activity yet</p>
        ) : (
          <div className="space-y-2">
            {logs.map((log, i) => (
              <div
                key={i}
                className="flex items-start justify-between border-b border-line pb-2 last:border-0"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-line px-2 py-0.5 text-xs font-medium uppercase">
                      {log.type}
                    </span>
                    {log.clientEmail && (
                      <span className="text-sm text-muted">{log.clientEmail}</span>
                    )}
                  </div>
                  {log.photoId && (
                    <p className="mt-1 text-xs text-muted">Photo: {log.photoId}</p>
                  )}
                  {log.metadata && Object.keys(log.metadata).length > 0 && (
                    <p className="mt-1 text-xs text-muted">
                      {JSON.stringify(log.metadata, null, 2)}
                    </p>
                  )}
                </div>
                <time className="text-xs text-muted">
                  {new Date(log.timestamp).toLocaleString()}
                </time>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
