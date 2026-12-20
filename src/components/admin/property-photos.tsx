"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ImagePlusIcon,
  Loader2Icon,
  StarIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import { cn } from "cn";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  deletePhotoAction,
  reorderPhotosAction,
  setCoverPhotoAction,
  updatePhotoAltTextAction,
} from "@/app/admin/(panel)/properti/actions";
import type { PhotoResult, PhotoView } from "@/lib/services/property-photos";
import { MAX_IMAGES_PER_PROPERTY } from "@/lib/storage-rules";
import {
  MAX_ALT_TEXT,
  MAX_ORIGINAL_IMAGE_BYTES,
  fitWithin,
  moveItem,
} from "@/lib/validators/property-photos";

// Photo manager (PRD FR-14): compress in the browser (max 1600 px, WebP/JPEG ~80%),
// upload one by one with progress, reorder (drag or arrow buttons), pick the cover,
// edit alt text, delete. Changes are saved immediately, separate from the form.

const ACCEPT = "image/jpeg,image/png,image/webp";
const QUALITY = 0.8;

type QueueItem = {
  key: string;
  name: string;
  status: "waiting" | "compressing" | "uploading" | "error";
  progress: number;
  error?: string;
};

type Compressed = { blob: Blob; width: number; height: number };

async function compressImage(file: File): Promise<Compressed> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("Format foto tidak didukung. Gunakan JPG, PNG, atau WebP.");
  }
  const { width, height } = fitWithin(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Browser tidak bisa memproses foto.");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const toBlob = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, QUALITY));
  // Older Safari silently returns PNG for WebP; fall back to JPEG then.
  let blob = await toBlob("image/webp");
  if (!blob || blob.type !== "image/webp") blob = await toBlob("image/jpeg");
  if (!blob) throw new Error("Gagal mengompres foto.");
  return { blob, width, height };
}

function uploadWithProgress(
  propertyId: string,
  photo: Compressed,
  onProgress: (percent: number) => void,
): Promise<PhotoResult> {
  return new Promise((resolve) => {
    const body = new FormData();
    body.append("file", photo.blob, photo.blob.type === "image/webp" ? "foto.webp" : "foto.jpg");
    body.append("width", String(photo.width));
    body.append("height", String(photo.height));

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/admin/properti/${propertyId}/foto`);
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      const res = xhr.response as PhotoResult | null;
      resolve(
        res && typeof res === "object" ? res : { ok: false, error: "Gagal mengunggah foto." },
      );
    };
    xhr.onerror = () => resolve({ ok: false, error: "Koneksi terputus. Coba lagi." });
    xhr.send(body);
  });
}

export function PropertyPhotos({
  propertyId,
  initialPhotos,
}: {
  propertyId: string;
  initialPhotos: PhotoView[];
}) {
  const router = useRouter();
  const [photos, setPhotos] = useState(initialPhotos);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [busy, startTransition] = useTransition();
  const uploading = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const photoCount = useRef(initialPhotos.length);
  const uploadSeq = useRef(0);

  const pendingUploads = queue.filter((q) => q.status !== "error").length;
  const slotsLeft = MAX_IMAGES_PER_PROPERTY - photos.length - pendingUploads;

  function applyResult(result: PhotoResult) {
    if (result.ok) {
      setPhotos(result.photos);
      photoCount.current = result.photos.length;
      // Other tabs (Publikasi requirements) render from server data.
      router.refresh();
      return true;
    }
    setError(result.error);
    return false;
  }

  const updateItem = (key: string, patch: Partial<QueueItem>) =>
    setQueue((q) => q.map((item) => (item.key === key ? { ...item, ...patch } : item)));

  async function processQueue(items: { key: string; file: File }[]) {
    if (uploading.current) return;
    uploading.current = true;
    let uploaded = false;
    for (const { key, file } of items) {
      try {
        updateItem(key, { status: "compressing" });
        const compressed = await compressImage(file);
        updateItem(key, { status: "uploading", progress: 0 });
        const result = await uploadWithProgress(propertyId, compressed, (progress) =>
          updateItem(key, { progress }),
        );
        if (result.ok) {
          setPhotos(result.photos);
          photoCount.current = result.photos.length;
          setQueue((q) => q.filter((item) => item.key !== key));
          uploaded = true;
        } else {
          updateItem(key, { status: "error", error: result.error });
        }
      } catch (e) {
        updateItem(key, {
          status: "error",
          error: e instanceof Error ? e.message : "Gagal memproses foto.",
        });
      }
    }
    uploading.current = false;
    if (uploaded) router.refresh();
  }

  function addFiles(list: FileList | null) {
    if (!list || list.length === 0) return;
    setError(null);
    if (uploading.current) {
      setError("Tunggu unggahan sebelumnya selesai.");
      return;
    }
    const files = [...list];
    const accepted: { key: string; file: File }[] = [];
    const rejected: QueueItem[] = [];
    let slots = MAX_IMAGES_PER_PROPERTY - photoCount.current;

    for (const file of files) {
      const key = `upload-${++uploadSeq.current}`;
      const reject = (msg: string) =>
        rejected.push({ key, name: file.name, status: "error", progress: 0, error: msg });
      if (!ACCEPT.split(",").includes(file.type)) reject("Format tidak didukung (JPG, PNG, WebP).");
      else if (file.size > MAX_ORIGINAL_IMAGE_BYTES) reject("Lebih dari 10 MB.");
      else if (slots <= 0) reject(`Melebihi batas ${MAX_IMAGES_PER_PROPERTY} foto.`);
      else {
        slots--;
        accepted.push({ key, file });
      }
    }

    setQueue((q) => [
      ...q.filter((item) => item.status !== "error"),
      ...accepted.map(({ key, file }) => ({
        key,
        name: file.name,
        status: "waiting" as const,
        progress: 0,
      })),
      ...rejected,
    ]);
    if (inputRef.current) inputRef.current.value = "";
    void processQueue(accepted);
  }

  function run(action: () => Promise<PhotoResult>, rollback?: PhotoView[]) {
    setError(null);
    startTransition(async () => {
      const ok = applyResult(await action());
      if (!ok && rollback) setPhotos(rollback);
    });
  }

  function move(from: number, to: number) {
    if (to < 0 || to >= photos.length || from === to) return;
    const before = photos;
    const next = moveItem(photos, from, to);
    setPhotos(next);
    run(
      () =>
        reorderPhotosAction(
          propertyId,
          next.map((p) => p.id),
        ),
      before,
    );
  }

  function remove(photo: PhotoView) {
    if (!window.confirm("Hapus foto ini? Tindakan ini tidak bisa dibatalkan.")) return;
    run(() => deletePhotoAction(propertyId, photo.id));
  }

  function saveAlt(photo: PhotoView, value: string) {
    if (value.trim() === photo.altText) return;
    run(() => updatePhotoAltTextAction(propertyId, photo.id, value));
  }

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          if (dragIndex !== null) return;
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          if (dragIndex !== null) return;
          e.preventDefault();
          setDragOver(false);
          addFiles(e.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center gap-3 rounded-xl border-2 border-dashed p-6 text-center",
          dragOver ? "border-primary bg-primary/5" : "border-border",
        )}
      >
        <ImagePlusIcon className="size-8 text-muted-foreground" aria-hidden />
        <div>
          <p className="font-medium">Seret foto ke sini atau pilih dari perangkat</p>
          <p className="text-xs text-muted-foreground">
            JPG, PNG, atau WebP, maks. 10 MB per file. Foto dikompres otomatis sebelum diunggah.
            Sisa {Math.max(0, slotsLeft)} dari {MAX_IMAGES_PER_PROPERTY} foto.
          </p>
        </div>
        <input
          ref={inputRef}
          id="photo-input"
          type="file"
          accept={ACCEPT}
          multiple
          className="sr-only"
          onChange={(e) => addFiles(e.target.files)}
        />
        <Button
          type="button"
          variant="outline"
          disabled={slotsLeft <= 0}
          onClick={() => inputRef.current?.click()}
        >
          Pilih foto
        </Button>
      </div>

      {queue.length > 0 && (
        <ul className="space-y-2" aria-label="Antrean unggah">
          {queue.map((item) => (
            <li key={item.key} className="rounded-lg border bg-background p-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate">{item.name}</span>
                {item.status === "error" ? (
                  <button
                    type="button"
                    className="inline-flex size-8 items-center justify-center rounded-md hover:bg-muted"
                    aria-label={`Tutup pesan untuk ${item.name}`}
                    onClick={() => setQueue((q) => q.filter((x) => x.key !== item.key))}
                  >
                    <XIcon className="size-4" />
                  </button>
                ) : (
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {item.status === "waiting" && "Menunggu…"}
                    {item.status === "compressing" && "Mengompres…"}
                    {item.status === "uploading" && `Mengunggah ${item.progress}%`}
                  </span>
                )}
              </div>
              {item.status === "error" ? (
                <p className="mt-1 text-xs text-destructive">{item.error}</p>
              ) : (
                <div
                  className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
                  role="progressbar"
                  aria-label={`Progres ${item.name}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={item.progress}
                >
                  <div
                    className="h-full bg-primary transition-[width]"
                    style={{ width: `${item.status === "uploading" ? item.progress : 0}%` }}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {photos.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Belum ada foto. Listing butuh minimal 1 foto sebelum dipublikasikan.
        </p>
      ) : (
        <>
          <p className="text-xs text-muted-foreground">
            Seret foto untuk mengubah urutan, atau pakai tombol panah. Urutan pertama tampil lebih
            dulu di galeri.
          </p>
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy={busy}>
            {photos.map((photo, index) => (
              <li
                key={photo.id}
                draggable={!busy}
                onDragStart={(e) => {
                  setDragIndex(index);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragOver={(e) => {
                  if (dragIndex !== null) e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIndex !== null) move(dragIndex, index);
                  setDragIndex(null);
                }}
                onDragEnd={() => setDragIndex(null)}
                className={cn(
                  "overflow-hidden rounded-xl border bg-background",
                  dragIndex === index && "opacity-50",
                  photo.isCover && "ring-2 ring-primary",
                )}
              >
                <div className="relative aspect-[4/3] cursor-grab bg-muted active:cursor-grabbing">
                  <Image
                    src={photo.url}
                    alt={photo.altText || `Foto ${index + 1}`}
                    fill
                    sizes="(min-width: 1024px) 280px, (min-width: 640px) 45vw, 90vw"
                    className="object-cover"
                    draggable={false}
                  />
                  <span className="absolute top-2 left-2 rounded-md bg-background/90 px-2 py-0.5 text-xs font-medium">
                    {index + 1}
                  </span>
                  {photo.isCover && (
                    <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-md bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
                      <StarIcon className="size-3 fill-current" /> Sampul
                    </span>
                  )}
                </div>
                <div className="space-y-2 p-3">
                  <label className="sr-only" htmlFor={`alt-${photo.id}`}>
                    Teks alternatif foto {index + 1}
                  </label>
                  <Input
                    id={`alt-${photo.id}`}
                    defaultValue={photo.altText}
                    maxLength={MAX_ALT_TEXT}
                    placeholder="Teks alternatif (opsional), mis. Ruang tamu"
                    className="h-10"
                    onBlur={(e) => saveAlt(photo, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        e.currentTarget.blur();
                      }
                    }}
                  />
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={busy || index === 0}
                      aria-label={`Geser foto ${index + 1} ke kiri`}
                      onClick={() => move(index, index - 1)}
                    >
                      <ArrowLeftIcon />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={busy || index === photos.length - 1}
                      aria-label={`Geser foto ${index + 1} ke kanan`}
                      onClick={() => move(index, index + 1)}
                    >
                      <ArrowRightIcon />
                    </Button>
                    {!photo.isCover && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={busy}
                        className="h-10"
                        onClick={() => run(() => setCoverPhotoAction(propertyId, photo.id))}
                      >
                        <StarIcon /> Jadikan sampul
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={busy}
                      className="ml-auto text-destructive hover:text-destructive"
                      aria-label={`Hapus foto ${index + 1}`}
                      onClick={() => remove(photo)}
                    >
                      {busy ? <Loader2Icon className="animate-spin" /> : <Trash2Icon />}
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
