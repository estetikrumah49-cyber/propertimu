"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { WalletIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

// Shown to admins right after a listing becomes sold/rented (PRD FR-16 → FR-19): record
// the commission now, or skip and fill it in later from the Komisi menu.

export function CommissionPrompt({
  propertyId,
  closedLabel,
  onClose,
}: {
  propertyId: string;
  closedLabel: "terjual" | "tersewa";
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="commission-prompt-title"
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-xl border bg-background p-6 text-foreground shadow-lg backdrop:bg-black/40"
    >
      <div className="space-y-3">
        <p className="inline-flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <WalletIcon className="size-5" aria-hidden />
        </p>
        <h2 id="commission-prompt-title" className="text-lg font-semibold">
          Listing ditandai {closedLabel}. Catat komisinya sekarang?
        </h2>
        <p className="text-sm text-muted-foreground">
          Anda bisa melewati langkah ini dan mencatatnya nanti dari menu Komisi.
        </p>
        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={() => ref.current?.close()}>
            Nanti saja
          </Button>
          <Button asChild>
            <Link href={`/admin/komisi/baru?properti=${propertyId}`}>Catat komisi</Link>
          </Button>
        </div>
      </div>
    </dialog>
  );
}
