"use client";

import "./globals.css";

// Last-resort 500 (PRD FR-08) when the root layout itself fails. It replaces the whole
// document, so it uses plain links instead of the site header.

export default function GlobalError({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <html lang="id">
      <body className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center font-sans">
        <title>Terjadi kesalahan</title>
        <p className="text-sm font-semibold tracking-widest text-primary">500</p>
        <h1 className="text-3xl font-bold tracking-tight">Terjadi kesalahan</h1>
        <p className="max-w-md text-muted-foreground">
          Maaf, situs gagal dimuat. Silakan coba lagi sebentar lagi.
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => retry()}
            className="h-11 rounded-lg bg-primary px-4 font-medium text-primary-foreground"
          >
            Coba lagi
          </button>
          {/* A full reload is wanted here: the app shell itself failed. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="inline-flex h-11 items-center rounded-lg border px-4 font-medium">
            Ke beranda
          </a>
        </div>
      </body>
    </html>
  );
}
