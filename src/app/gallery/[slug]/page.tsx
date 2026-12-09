import type { Metadata } from "next";
import { notFound } from "next/navigation";
import GalleryView from "@/components/GalleryView";
import PasswordGate from "@/components/PasswordGate";
import { hasGalleryAccess } from "@/lib/auth";
import { loadGallery } from "@/lib/galleries";

type Props = { params: Promise<{ slug: string }> };

// Read on every request: uploads and passwords can change at any time.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const found = await loadGallery(slug);
  return {
    title: found ? `${found.gallery.title} | ${found.gallery.brand}` : "ZPZ Photography",
    robots: { index: false, follow: false },
  };
}

export default async function GalleryPage({ params }: Props) {
  const { slug } = await params;
  const found = await loadGallery(slug);
  if (!found) notFound();

  const { gallery, passwordHash } = found;
  if (!(await hasGalleryAccess(slug, passwordHash))) {
    return <PasswordGate slug={slug} brand={gallery.brand} title={gallery.title} />;
  }
  return <GalleryView gallery={gallery} />;
}
