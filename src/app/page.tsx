import type { Metadata } from "next";
import StudioHome from "@/components/StudioHome";
import { STUDIO } from "@/data/studio";
import { isAdmin } from "@/lib/auth";
import { listPublicCollections, ordinalDate } from "@/lib/galleries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: STUDIO.name,
  description: STUDIO.tagline,
};

export default async function Home() {
  const collections = (await listPublicCollections()).map((c) => ({ ...c, displayDate: ordinalDate(c.date) }));
  return <StudioHome studio={STUDIO} collections={collections} isAdmin={await isAdmin()} />;
}
