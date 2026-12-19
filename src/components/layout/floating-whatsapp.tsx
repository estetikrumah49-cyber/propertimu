import { MessageCircleIcon } from "lucide-react";

/** Floating WhatsApp button (PRD FR-01), kept clear of the iOS home indicator. */
export function FloatingWhatsApp({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Hubungi via WhatsApp"
      className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 inline-flex size-14 items-center justify-center rounded-full bg-[#075E54] text-white shadow-lg transition-transform outline-none hover:scale-105 focus-visible:ring-4 focus-visible:ring-ring/50"
    >
      <MessageCircleIcon className="size-7" aria-hidden />
    </a>
  );
}
