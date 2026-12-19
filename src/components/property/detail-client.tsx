"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { CheckIcon, LinkIcon, Share2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

// Client pieces of the detail page (PRD FR-03): lazy map and share buttons.

export const LazyPublicMap = dynamic(() => import("@/components/property/public-map"), {
  ssr: false,
  loading: () => <Skeleton className="h-72 w-full rounded-xl sm:h-80" />,
});

/** Copy link + share to WhatsApp. Uses the page's own URL, so no site URL is needed. */
export function ShareButtons({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Salin tautan ini:", window.location.href);
    }
  }

  function shareWhatsApp() {
    const text = `${title}\n${window.location.href}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" onClick={copy}>
        {copied ? <CheckIcon /> : <LinkIcon />}
        {copied ? "Tautan disalin" : "Salin tautan"}
      </Button>
      <Button type="button" variant="outline" onClick={shareWhatsApp}>
        <Share2Icon /> Bagikan via WhatsApp
      </Button>
      <span className="sr-only" aria-live="polite">
        {copied ? "Tautan disalin" : ""}
      </span>
    </div>
  );
}
