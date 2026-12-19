"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeftIcon, ChevronRightIcon, ExpandIcon, ImageOffIcon, XIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Photo gallery (PRD FR-03): swipe on phones (scroll snap), thumbnails on larger screens,
// and a full-screen lightbox (native <dialog>: focus trap, Esc to close, arrow keys).

type Photo = { url: string; alt: string };

export function PropertyGallery({ photos, title }: { photos: Photo[]; title: string }) {
  const [index, setIndex] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const count = photos.length;

  function goTo(i: number, behavior: ScrollBehavior = "smooth") {
    const next = (i + count) % count;
    setIndex(next);
    const track = trackRef.current;
    track?.scrollTo({ left: next * track.clientWidth, behavior });
  }

  // Keep the counter in sync when the visitor swipes.
  function onScroll() {
    const track = trackRef.current;
    if (!track) return;
    const i = Math.round(track.scrollLeft / track.clientWidth);
    if (i !== index) setIndex(i);
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setIndex((i) => (i + 1) % count);
      if (e.key === "ArrowLeft") setIndex((i) => (i - 1 + count) % count);
    };
    dialog.addEventListener("keydown", onKey);
    return () => dialog.removeEventListener("keydown", onKey);
  }, [count]);

  if (count === 0) {
    return (
      <div className="flex aspect-[4/3] items-center justify-center rounded-xl bg-muted text-muted-foreground sm:aspect-[16/9]">
        <ImageOffIcon className="size-10" aria-label="Belum ada foto" />
      </div>
    );
  }

  const current = photos[index] ?? photos[0]!;

  return (
    <div className="space-y-2">
      <div className="relative overflow-hidden rounded-xl bg-muted">
        <div
          ref={trackRef}
          onScroll={onScroll}
          className="flex aspect-[4/3] snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto sm:aspect-[16/9] [&::-webkit-scrollbar]:hidden"
          aria-roledescription="galeri"
          aria-label={`Foto ${title}`}
        >
          {photos.map((p, i) => (
            <button
              key={p.url}
              type="button"
              className="relative h-full w-full shrink-0 snap-center outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
              onClick={() => {
                setIndex(i);
                dialogRef.current?.showModal();
              }}
              aria-label={`Perbesar foto ${i + 1} dari ${count}`}
            >
              <Image
                src={p.url}
                alt={p.alt}
                fill
                sizes="(min-width: 1024px) 760px, 100vw"
                className="object-cover"
                preload={i === 0}
              />
            </button>
          ))}
        </div>
        {count > 1 && (
          <>
            <NavButton side="left" onClick={() => goTo(index - 1)} />
            <NavButton side="right" onClick={() => goTo(index + 1)} />
          </>
        )}
        <span className="pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-xs text-white">
          <ExpandIcon className="size-3.5" aria-hidden /> {index + 1}/{count}
        </span>
      </div>

      {count > 1 && (
        <ul className="hidden gap-2 overflow-x-auto pb-1 sm:flex" aria-label="Pilih foto">
          {photos.map((p, i) => (
            <li key={p.url} className="shrink-0">
              <button
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Foto ${i + 1}`}
                aria-current={i === index ? "true" : undefined}
                className={cn(
                  "relative block h-16 w-24 overflow-hidden rounded-md border-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  i === index
                    ? "border-primary"
                    : "border-transparent opacity-75 hover:opacity-100",
                )}
              >
                <Image src={p.url} alt="" fill sizes="96px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <dialog
        ref={dialogRef}
        aria-label={`Foto ${title}`}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-black/95 p-0 text-white backdrop:bg-black/80"
        onClick={(e) => {
          if (e.target === e.currentTarget) dialogRef.current?.close();
        }}
      >
        <div className="relative flex h-full items-center justify-center">
          <div className="relative h-[80dvh] w-full">
            <Image
              key={current.url}
              src={current.url}
              alt={current.alt}
              fill
              sizes="100vw"
              className="object-contain"
            />
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="absolute top-3 right-3 inline-flex size-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
            aria-label="Tutup"
          >
            <XIcon />
          </button>
          {count > 1 && (
            <>
              <button
                type="button"
                onClick={() => setIndex((i) => (i - 1 + count) % count)}
                className="absolute left-2 inline-flex size-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
                aria-label="Foto sebelumnya"
              >
                <ChevronLeftIcon />
              </button>
              <button
                type="button"
                onClick={() => setIndex((i) => (i + 1) % count)}
                className="absolute right-2 inline-flex size-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
                aria-label="Foto berikutnya"
              >
                <ChevronRightIcon />
              </button>
            </>
          )}
          <p className="absolute bottom-4 text-sm text-white/80" aria-live="polite">
            {index + 1} / {count}
          </p>
        </div>
      </dialog>
    </div>
  );
}

function NavButton({ side, onClick }: { side: "left" | "right"; onClick: () => void }) {
  const Icon = side === "left" ? ChevronLeftIcon : ChevronRightIcon;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === "left" ? "Foto sebelumnya" : "Foto berikutnya"}
      className={cn(
        "absolute top-1/2 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full bg-background/85 text-foreground shadow outline-none hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/50 sm:inline-flex",
        side === "left" ? "left-3" : "right-3",
      )}
    >
      <Icon className="size-5" />
    </button>
  );
}
