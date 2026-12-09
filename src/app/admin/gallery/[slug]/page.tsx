"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import GalleryEditor, { type EditorGallery } from "@/components/GalleryEditor";

export default function AdminGalleryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const router = useRouter();
  const [gallery, setGallery] = useState<EditorGallery | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    (async () => {
      const res = await fetch(`/api/admin/galleries/${slug}`);
      if (res.status === 401) return router.push("/admin");
      if (!res.ok) return setMissing(true);
      setGallery((await res.json()).gallery);
    })();
  }, [slug, router]);

  if (missing) {
    return (
      <div className="px-6 py-24 text-center">
        <h1 className="font-serif text-3xl">Gallery not found</h1>
        <a href="/admin" className="mt-4 inline-block text-ink underline">
          Back to admin
        </a>
      </div>
    );
  }

  if (!gallery) {
    return (
      <div className="flex min-h-screen flex-col">
        <div className="h-[68px] border-b border-line" />
        <div className="flex flex-1">
          <div className="hidden w-[260px] border-r border-line lg:block">
            <div className="skeleton h-[180px]" />
          </div>
          <div className="grid flex-1 gap-4 p-8 [grid-template-columns:repeat(auto-fill,minmax(190px,1fr))]">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="skeleton aspect-square" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return <GalleryEditor initial={gallery} />;
}
