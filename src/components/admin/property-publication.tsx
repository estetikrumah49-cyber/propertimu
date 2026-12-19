"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  BadgeCheckIcon,
  CheckCircle2Icon,
  CircleIcon,
  Loader2Icon,
  StarIcon,
  Trash2Icon,
} from "lucide-react";
import { CommissionPrompt } from "@/components/admin/commission-prompt";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  changeStatusAction,
  deletePropertyAction,
  setFeaturedAction,
  setVerifiedAction,
} from "@/app/admin/(panel)/properti/actions";
import { PROPERTY_STATUS_LABELS } from "@/lib/property-status";
import { STATUS_ACTION_LABELS, isPublicStatus } from "@/lib/publish-rules";
import type { PublicationState, StatusResult } from "@/lib/services/property-status";
import type { PropertyStatus } from "@/lib/validators/admin-property-list";

// "Publikasi" tab (PRD FR-16): publish requirements, status changes, featured/verified
// flags, archive and (admin only) delete. State comes from the server; after each change
// the page is refreshed so every tab shows the new status.

const dateFormat = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" });

const STATUS_HINTS: Partial<Record<PropertyStatus, string>> = {
  draft: "Belum tampil di situs.",
  published: "Tampil di situs dan bisa dicari.",
  negotiating: "Masih tampil di situs dengan label negosiasi.",
  sold: "Tampil di situs dengan label terjual; tidak bisa dihubungi lagi.",
  rented: "Tampil di situs dengan label tersewa; tidak bisa dihubungi lagi.",
  archived: "Disembunyikan dari situs dan dari daftar default.",
};

export function PropertyPublication({
  propertyId,
  state,
  isAdmin,
}: {
  propertyId: string;
  state: PublicationState;
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<{ message: string; missing?: string[] } | null>(null);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<"terjual" | "tersewa" | null>(null);
  const [, startTransition] = useTransition();
  const missing = state.requirements.filter((r) => !r.met);

  function run(key: string, action: () => Promise<StatusResult>, after?: () => void) {
    setError(null);
    setPendingKey(key);
    startTransition(async () => {
      const result = await action();
      setPendingKey(null);
      if (!result.ok) {
        setError({ message: result.error, missing: result.missing });
        return;
      }
      if (after) after();
      else router.refresh();
    });
  }

  const busy = pendingKey !== null;
  const spinner = (key: string) => pendingKey === key && <Loader2Icon className="animate-spin" />;

  return (
    <div className="mt-3 space-y-4">
      <section className="space-y-4 rounded-xl border bg-background p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-semibold">Status</h2>
          <Badge variant="outline">{PROPERTY_STATUS_LABELS[state.status]}</Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          {STATUS_HINTS[state.status]}
          {state.publishedAt &&
            ` Pertama tayang ${dateFormat.format(new Date(state.publishedAt))}.`}
        </p>

        <div>
          <h3 className="mb-2 text-sm font-medium">Syarat tayang</h3>
          <ul className="grid gap-1.5 text-sm sm:grid-cols-2">
            {state.requirements.map((r) => (
              <li key={r.key} className="flex items-center gap-2">
                {r.met ? (
                  <CheckCircle2Icon className="size-4 text-primary" aria-label="Terpenuhi" />
                ) : (
                  <CircleIcon className="size-4 text-destructive" aria-label="Belum" />
                )}
                <span className={r.met ? undefined : "text-destructive"}>{r.label}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">
            Dihitung dari data yang sudah tersimpan. Simpan perubahan di tab lain lebih dulu.
          </p>
        </div>

        {error && (
          <Alert variant="destructive" role="alert">
            <AlertDescription>
              {error.message}
              {error.missing && (
                <ul className="mt-1 list-disc pl-5">
                  {error.missing.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              )}
            </AlertDescription>
          </Alert>
        )}

        <div className="flex flex-wrap gap-2">
          {state.allowedNext.map((next) => {
            const blocked = isPublicStatus(next) && missing.length > 0;
            return (
              <Button
                key={next}
                type="button"
                variant={next === "published" ? "default" : "outline"}
                disabled={busy}
                aria-disabled={blocked || undefined}
                title={
                  blocked ? `Belum lengkap: ${missing.map((m) => m.label).join(", ")}` : undefined
                }
                onClick={() => {
                  if (
                    next === "archived" &&
                    !confirm("Arsipkan listing ini? Listing hilang dari situs.")
                  ) {
                    return;
                  }
                  run(
                    next,
                    () => changeStatusAction(propertyId, next),
                    isAdmin && (next === "sold" || next === "rented")
                      ? () => {
                          router.refresh();
                          setPrompt(next === "sold" ? "terjual" : "tersewa");
                        }
                      : undefined,
                  );
                }}
              >
                {spinner(next)}
                {STATUS_ACTION_LABELS[next]}
              </Button>
            );
          })}
        </div>
        {isAdmin && (state.status === "sold" || state.status === "rented") && (
          <p className="text-xs text-muted-foreground">
            Komisi transaksi ini bisa dicatat di{" "}
            <a
              href={`/admin/komisi/baru?properti=${propertyId}`}
              className="text-primary underline"
            >
              menu Komisi
            </a>
            .
          </p>
        )}
        {prompt && (
          <CommissionPrompt
            propertyId={propertyId}
            closedLabel={prompt}
            onClose={() => setPrompt(null)}
          />
        )}
      </section>

      <section className="space-y-3 rounded-xl border bg-background p-4 sm:p-6">
        <h2 className="text-base font-semibold">Penanda</h2>
        <FlagRow
          icon={
            <StarIcon className={state.isFeatured ? "fill-current text-accent-foreground" : ""} />
          }
          title="Unggulan"
          description="Ditampilkan di bagian unggulan beranda. Hanya untuk listing yang tayang."
          active={state.isFeatured}
          disabled={busy || (!state.isFeatured && !isPublicStatus(state.status))}
          pending={pendingKey === "featured"}
          onToggle={() => run("featured", () => setFeaturedAction(propertyId, !state.isFeatured))}
        />
        <FlagRow
          icon={<BadgeCheckIcon className={state.isVerified ? "text-primary" : ""} />}
          title="Terverifikasi"
          description={
            state.isVerified && state.verifiedAt
              ? `Diverifikasi ${dateFormat.format(new Date(state.verifiedAt))}. Lencana tampil di situs.`
              : "Dokumen dan kondisi properti sudah dicek tim. Lencana tampil di situs."
          }
          active={state.isVerified}
          disabled={busy || !isAdmin}
          note={isAdmin ? undefined : "Hanya admin yang bisa mengubah."}
          pending={pendingKey === "verified"}
          onToggle={() => run("verified", () => setVerifiedAction(propertyId, !state.isVerified))}
        />
      </section>

      {isAdmin && (
        <section className="space-y-3 rounded-xl border border-destructive/40 bg-background p-4 sm:p-6">
          <h2 className="text-base font-semibold">Hapus listing</h2>
          <p className="text-sm text-muted-foreground">
            Listing hilang dari situs dan panel admin. Foto, dokumen, dan data internal tetap
            tersimpan di database. Untuk menyembunyikan sementara, pakai Arsipkan.
          </p>
          <Button
            type="button"
            variant="destructive"
            disabled={busy}
            onClick={() => {
              if (!confirm("Hapus listing ini? Listing tidak bisa dibuka lagi dari panel.")) return;
              run(
                "delete",
                () => deletePropertyAction(propertyId),
                () => router.push("/admin/properti"),
              );
            }}
          >
            {spinner("delete") || <Trash2Icon />} Hapus listing
          </Button>
        </section>
      )}
    </div>
  );
}

function FlagRow({
  icon,
  title,
  description,
  note,
  active,
  disabled,
  pending,
  onToggle,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  note?: string;
  active: boolean;
  disabled: boolean;
  pending: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 flex-1 items-start gap-2 [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0">
        {icon}
        <div>
          <p className="text-sm font-medium">
            {title}: {active ? "Ya" : "Tidak"}
          </p>
          <p className="text-xs text-muted-foreground">{description}</p>
          {note && <p className="text-xs text-muted-foreground">{note}</p>}
        </div>
      </div>
      <Button type="button" variant="outline" disabled={disabled} onClick={onToggle}>
        {pending && <Loader2Icon className="animate-spin" />}
        {active ? "Batalkan" : "Aktifkan"}
      </Button>
    </div>
  );
}
