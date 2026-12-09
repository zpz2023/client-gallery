"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import ActivityDashboard from "@/components/ActivityDashboard";
import AdminSetManager from "@/components/AdminSetManager";

type Gallery = {
  slug: string;
  brand: string;
  title: string;
  date: string;
  photos: Array<{ file: string; name: string; width: number; height: number }>;
};

type Tab = "activity" | "sets";

export default function AdminGalleryPage({ params }: { params: Promise<{ slug: string }> }) {
  const router = useRouter();
  const [gallery, setGallery] = useState<Gallery | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>("activity");
  const [slug, setSlug] = useState<string | null>(null);
  
  useEffect(() => {
    params.then((p) => setSlug(p.slug));
  }, [params]);

  useEffect(() => {
    if (slug) loadGallery();
  }, [slug]);

  async function loadGallery() {
    if (!slug) return;
    try {
      const res = await fetch(`/api/admin/galleries/${slug}`);
      if (res.status === 401) {
        router.push("/admin");
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setGallery(data.gallery);
      }
    } catch (error) {
      console.error("Failed to load gallery:", error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-24 text-center">
        <p className="text-muted">Loading...</p>
      </div>
    );
  }

  if (!gallery) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-24 text-center">
        <h1 className="font-serif text-3xl">Gallery not found</h1>
        <a href="/admin" className="mt-4 inline-block text-ink underline">
          Back to admin
        </a>
      </div>
    );
  }

  const tabClass = (active: boolean) =>
    `border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
      active
        ? "border-ink text-ink"
        : "border-transparent text-muted hover:text-ink"
    }`;

  return (
    <>
      <header className="border-b border-line">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <div className="flex h-16 items-center justify-between">
            <a href="/admin" className="font-serif text-xl font-medium hover:text-ink/80">
              ← Back to Galleries
            </a>
            <a
              href={`/gallery/${gallery.slug}`}
              target="_blank"
              rel="noopener"
              className="text-sm text-ink underline"
            >
              View Gallery
            </a>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
        <div className="mb-8">
          <h1 className="font-serif text-4xl">{gallery.title}</h1>
          <p className="mt-2 text-muted">
            {gallery.date} · {gallery.photos.length} photo{gallery.photos.length !== 1 ? "s" : ""}
          </p>
        </div>

        <div className="mb-6 border-b border-line">
          <nav className="flex gap-1">
            <button
              onClick={() => setActiveTab("activity")}
              className={tabClass(activeTab === "activity")}
            >
              Activity & Analytics
            </button>
            <button
              onClick={() => setActiveTab("sets")}
              className={tabClass(activeTab === "sets")}
            >
              Photo Sets
            </button>
          </nav>
        </div>

        {activeTab === "activity" && <ActivityDashboard slug={gallery.slug} />}
        {activeTab === "sets" && <AdminSetManager slug={gallery.slug} photos={gallery.photos} />}
      </div>
    </>
  );
}
