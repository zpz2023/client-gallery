import type { Metadata } from "next";
import AdminLogin from "@/components/AdminLogin";
import UploadManager from "@/components/UploadManager";
import { adminConfigured, isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Upload photos | ZPZ Photography",
  robots: { index: false, follow: false },
};

export default async function AdminUploadPage() {
  if (!adminConfigured()) {
    return (
      <main className="mx-auto max-w-xl px-6 py-24">
        <h1 className="font-serif text-4xl font-light">Set an admin password</h1>
        <p className="mt-4 leading-relaxed text-muted">
          The upload page needs a password before it can be used. Create a file named{" "}
          <code className="rounded bg-line px-1.5 py-0.5 text-sm text-ink">.env.local</code> in the
          project folder with this line, then restart the server:
        </p>
        <pre className="mt-5 overflow-x-auto rounded-md bg-line p-4 text-sm">ADMIN_PASSWORD=choose-a-long-password</pre>
      </main>
    );
  }
  if (!(await isAdmin())) return <AdminLogin />;
  return <UploadManager />;
}
