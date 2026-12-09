"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BRAND } from "@/data/galleries";

export default function AdminLogin() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        router.refresh();
        return;
      }
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Something went wrong. Try again.");
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    }
    setBusy(false);
  }

  return (
    <main className="flex min-h-svh flex-col items-center justify-center px-6 py-16 text-center">
      <p className="font-serif text-xl font-medium sm:text-2xl">{BRAND}</p>
      <h1 className="mt-10 font-serif text-4xl font-light sm:text-5xl">Upload photos</h1>
      <p className="mt-4 text-muted">Log in to add photos to your galleries.</p>
      <form onSubmit={submit} className="mt-8 flex w-full max-w-xs flex-col gap-3">
        <label htmlFor="admin-password" className="sr-only">
          Admin password
        </label>
        <input
          id="admin-password"
          type="password"
          autoComplete="current-password"
          autoFocus
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="w-full rounded-md border border-line bg-white px-4 py-3 text-center text-base focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink"
        />
        <button
          type="submit"
          disabled={busy}
          className="rounded-full bg-ink px-6 py-3 text-sm text-paper transition-opacity hover:opacity-90 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {busy ? "Checking…" : "Log in"}
        </button>
        <p role="alert" className="min-h-5 text-sm text-heart">
          {error}
        </p>
      </form>
    </main>
  );
}
