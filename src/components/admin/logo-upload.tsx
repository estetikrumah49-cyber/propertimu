"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Loader2Icon, Trash2Icon, UploadIcon } from "lucide-react";
import { removeLogoAction } from "@/app/admin/(panel)/pengaturan/actions";
import { Button } from "@/components/ui/button";

// Logo upload for site settings (PRD FR-20): PNG, JPG or WebP up to 1 MB.

export function LogoUpload({ logoUrl, brandName }: { logoUrl: string | null; brandName: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [, startTransition] = useTransition();

  async function upload(file: File) {
    setError(null);
    if (file.size > 1024 * 1024) {
      setError("Logo terlalu besar (maks. 1 MB).");
      return;
    }
    setBusy(true);
    const body = new FormData();
    body.set("file", file);
    try {
      const res = await fetch("/api/admin/pengaturan/logo", { method: "POST", body });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!data.ok) setError(data.error ?? "Gagal mengunggah logo.");
      else router.refresh();
    } catch {
      setError("Gagal mengunggah logo. Periksa koneksi lalu coba lagi.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <section className="max-w-3xl space-y-4 rounded-xl border bg-background p-4 sm:p-6">
      <div>
        <h2 className="text-base font-semibold">Logo</h2>
        <p className="text-sm text-muted-foreground">
          PNG, JPG, atau WebP, maks. 1 MB. Sebaiknya berlatar transparan dan melebar (mis. 320 × 80
          px). Tanpa logo, situs menampilkan nama brand.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div className="grid h-16 min-w-40 place-items-center rounded-lg border bg-muted/40 px-4">
          {logoUrl ? (
            <Image
              src={logoUrl}
              alt={brandName}
              width={160}
              height={40}
              className="h-10 w-auto max-w-40 object-contain"
            />
          ) : (
            <span className="text-sm text-muted-foreground">Belum ada logo</span>
          )}
        </div>
        <input
          ref={input}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          id="logo-file"
          aria-label="Pilih file logo"
          tabIndex={-1}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void upload(file);
          }}
        />
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          {busy ? <Loader2Icon className="animate-spin" /> : <UploadIcon />}
          {logoUrl ? "Ganti logo" : "Unggah logo"}
        </Button>
        {logoUrl && (
          <Button
            type="button"
            variant="ghost"
            className="text-destructive"
            disabled={busy}
            onClick={() => {
              if (!confirm("Hapus logo? Situs akan menampilkan nama brand.")) return;
              startTransition(async () => {
                await removeLogoAction();
                router.refresh();
              });
            }}
          >
            <Trash2Icon /> Hapus
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}
