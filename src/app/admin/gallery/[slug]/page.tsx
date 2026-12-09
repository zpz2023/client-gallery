"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ActivityDashboard from "@/components/ActivityDashboard";
import SetOrganizer from "@/components/SetOrganizer";

type Gallery = {
  slug: string;
  title: string;
  date: string;
  photos: Array<{ file: string; name: string; width: number; height: number }>;
  sets: Array<{ id: string; name: string; description?: string; photoIds: string[] }>;
};

type Tab = "organize" | "activity";

export default function AdminGalleryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const router = useRouter();
  const [gallery, setGallery] = useState<Gallery | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>("organize");

  useEffect(() => {
    (async () => {
      const res = await fetch(`/api/admin/galleries/${slug}`);
      if (res.status === 401) {
        router.push("/admin");
        return;
      }
      if (res.ok) setGallery((await res.json()).gallery);
      setLoading(false);
    })();
  }, [slug, router]);

  if (loading) {
    return <p className="px-6 py-24 text-center text-muted">Loading…</p>;
  }

  if (!gallery) {
    return (
      <div className="px-6 py-24 text-center">
        <h1 className="font-serif text-3xl">Gallery not found</h1>
        <a href="/admin" className="mt-4 inline-block text-ink underline">
          Back to admin
        </a>
      </div>
    );
  }

  const tabClass = (active: boolean) =>
    `border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
      active ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"
    }`;

  return (
    <>
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between px-6 sm:px-10">
          <a href="/admin" className="text-sm text-muted hover:text-ink">
            ← Upload page
          </a>
          <a href={`/gallery/${gallery.slug}`} target="_blank" rel="noopener" className="text-sm text-ink underline">
            View gallery
          </a>
        </div>
      </header>

      <div className="mx-auto max-w-[1600px] px-6 py-8 sm:px-10">
        <h1 className="font-serif text-4xl font-light">{gallery.title}</h1>
        <p className="mt-2 text-muted">
          {gallery.date && `${gallery.date} · `}
          {gallery.photos.length} {gallery.photos.length === 1 ? "photo" : "photos"}
        </p>

        <nav className="mb-8 mt-6 flex gap-1 border-b border-line">
          <button type="button" onClick={() => setActiveTab("organize")} className={tabClass(activeTab === "organize")}>
            Organize
          </button>
          <button type="button" onClick={() => setActiveTab("activity")} className={tabClass(activeTab === "activity")}>
            Activity
          </button>
        </nav>

        {activeTab === "organize" ? (
          <SetOrganizer slug={gallery.slug} photos={gallery.photos} initialSets={gallery.sets} />
        ) : (
          <ActivityDashboard slug={gallery.slug} />
        )}
      </div>
    </>
  );
}
