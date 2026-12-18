import { describe, expect, it } from "vitest";
import {
  MAX_IMAGE_BYTES,
  buildObjectPath,
  checkDocumentFile,
  checkImageFile,
  publicImageUrl,
  sniffMime,
} from "@/lib/storage-rules";

const bytes = (...values: number[]) => new Uint8Array(values);
const ascii = (s: string) => new TextEncoder().encode(s);
const jpeg = bytes(0xff, 0xd8, 0xff, 0xe0, 0, 0);
const png = bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0);
const webp = ascii("RIFF\0\0\0\0WEBPVP8 ");
const pdf = ascii("%PDF-1.7\n");

describe("sniffMime", () => {
  it("detects by magic bytes", () => {
    expect(sniffMime(jpeg)).toBe("image/jpeg");
    expect(sniffMime(png)).toBe("image/png");
    expect(sniffMime(webp)).toBe("image/webp");
    expect(sniffMime(pdf)).toBe("application/pdf");
    expect(sniffMime(ascii("<svg xmlns=..."))).toBeNull();
    expect(sniffMime(ascii("MZ executable"))).toBeNull();
  });
});

describe("file checks", () => {
  it("accepts images, rejects PDFs and disguised files as photos", () => {
    expect(checkImageFile(webp)).toEqual({ ok: true, mime: "image/webp" });
    expect(checkImageFile(pdf).ok).toBe(false);
    expect(checkImageFile(ascii("<html>")).ok).toBe(false);
  });

  it("accepts PDFs and images as documents", () => {
    expect(checkDocumentFile(pdf)).toEqual({ ok: true, mime: "application/pdf" });
    expect(checkDocumentFile(jpeg).ok).toBe(true);
  });

  it("rejects empty and oversized files", () => {
    expect(checkImageFile(new Uint8Array()).ok).toBe(false);
    const big = new Uint8Array(MAX_IMAGE_BYTES + 1);
    big.set(jpeg);
    expect(checkImageFile(big)).toEqual({ ok: false, error: "Foto terlalu besar (maks. 5 MB)." });
  });
});

describe("paths and urls", () => {
  it("randomizes object names per property", () => {
    const a = buildObjectPath("prop-1", "image/webp");
    expect(a).toMatch(/^prop-1\/[0-9a-f-]{36}\.webp$/);
    expect(buildObjectPath("prop-1", "image/webp")).not.toBe(a);
  });

  it("builds public image URLs", () => {
    expect(publicImageUrl("https://x.supabase.co/", "p/a b.webp")).toBe(
      "https://x.supabase.co/storage/v1/object/public/property-images/p/a%20b.webp",
    );
  });
});
