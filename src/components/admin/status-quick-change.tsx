"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Loader2Icon } from "lucide-react";
import { changeStatusAction } from "@/app/admin/(panel)/properti/actions";
import { CommissionPrompt } from "@/components/admin/commission-prompt";
import { selectClass } from "@/components/admin/form-field";
import type { ListingMode } from "@/lib/property-types";
import { PROPERTY_STATUS_LABELS } from "@/lib/property-status";
import { allowedNextStatuses } from "@/lib/publish-rules";
import type { PropertyStatus } from "@/lib/validators/admin-property-list";

// Quick status change in the admin listing table (PRD FR-12, FR-16). The server checks
// the publish requirements; when they are missing, the row links to the Publikasi tab.

export function StatusQuickChange({
  propertyId,
  title,
  status,
  mode,
  isAdmin,
}: {
  propertyId: string;
  title: string;
  status: PropertyStatus;
  mode: ListingMode;
  /** Admins get the "record commission?" prompt after sold/rented (FR-16). */
  isAdmin: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<"terjual" | "tersewa" | null>(null);
  const [pending, startTransition] = useTransition();
  const options = [status, ...allowedNextStatuses(status, mode)];

  return (
    <div className="min-w-32 space-y-1">
      <div className="flex items-center gap-1">
        <select
          aria-label={`Status: ${title}`}
          value={status}
          disabled={pending}
          className={`${selectClass} h-9`}
          onChange={(e) => {
            const next = e.target.value;
            setError(null);
            startTransition(async () => {
              const result = await changeStatusAction(propertyId, next);
              if (result.ok && isAdmin && (next === "sold" || next === "rented")) {
                setPrompt(next === "sold" ? "terjual" : "tersewa");
              }
              if (!result.ok) {
                setError(
                  result.missing ? `Belum lengkap: ${result.missing.join(", ")}` : result.error,
                );
              }
            });
          }}
        >
          {options.map((s) => (
            <option key={s} value={s}>
              {PROPERTY_STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        {pending && <Loader2Icon className="size-4 shrink-0 animate-spin" aria-label="Menyimpan" />}
      </div>
      {prompt && (
        <CommissionPrompt
          propertyId={propertyId}
          closedLabel={prompt}
          onClose={() => setPrompt(null)}
        />
      )}
      {error && (
        <p role="alert" className="text-xs whitespace-normal text-destructive">
          {error}{" "}
          <Link href={`/admin/properti/${propertyId}`} className="underline">
            Lengkapi
          </Link>
        </p>
      )}
    </div>
  );
}
