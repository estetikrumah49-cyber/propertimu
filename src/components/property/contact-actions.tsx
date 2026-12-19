"use client";

import { useEffect } from "react";
import { MessageCircleIcon, PhoneIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Contact CTAs on the detail page (PRD FR-03, FR-04). The click counter is sent with
// sendBeacon so it never delays opening WhatsApp; failures are ignored.

function track(path: string, id: string) {
  const body = JSON.stringify({ id });
  try {
    if (navigator.sendBeacon?.(path, new Blob([body], { type: "application/json" }))) return;
  } catch {
    // fall through to fetch
  }
  void fetch(path, { method: "POST", body, keepalive: true }).catch(() => {});
}

type Props = { propertyId: string; whatsappUrl: string; phone: string };

function WhatsAppLink({
  propertyId,
  whatsappUrl,
  className,
}: Omit<Props, "phone"> & { className?: string }) {
  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => track("/api/track/wa-click", propertyId)}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#075E54] px-4 font-semibold text-white outline-none hover:bg-[#064C44] focus-visible:ring-3 focus-visible:ring-ring/50",
        className,
      )}
    >
      <MessageCircleIcon className="size-5" aria-hidden /> WhatsApp
    </a>
  );
}

function PhoneLink({ phone, className }: { phone: string; className?: string }) {
  return (
    <a
      href={`tel:+${phone}`}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border bg-background px-4 font-semibold outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
        className,
      )}
    >
      <PhoneIcon className="size-5" aria-hidden /> Telepon
    </a>
  );
}

/** Buttons inside the summary card (all screen sizes). */
export function ContactButtons(props: Props) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <WhatsAppLink {...props} />
      <PhoneLink phone={props.phone} />
    </div>
  );
}

/** Bar fixed to the bottom of the screen on phones and tablets (FR-03). */
export function StickyContactBar(props: Props) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgb(0_0_0/0.06)] backdrop-blur lg:hidden">
      <div className="mx-auto grid max-w-xl grid-cols-[1fr_auto] gap-2">
        <WhatsAppLink {...props} />
        <PhoneLink phone={props.phone} />
      </div>
    </div>
  );
}

/** Counts one view per browser session per listing; the server also dedupes by IP. */
export function ViewTracker({ propertyId }: { propertyId: string }) {
  useEffect(() => {
    const key = `viewed:${propertyId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // storage blocked: still count, the server dedupes
    }
    track("/api/track/view", propertyId);
  }, [propertyId]);
  return null;
}
