import { describe, expect, it } from "vitest";
import { buildPropertySlug, generateShortId, shortIdFromSlug, slugify } from "@/lib/slug";

describe("slugify", () => {
  it("makes lowercase kebab-case", () => {
    expect(slugify("Rumah 2 Lantai Dekat Stasiun!")).toBe("rumah-2-lantai-dekat-stasiun");
    expect(slugify("  Kos Putri & AC, Margonda  ")).toBe("kos-putri-dan-ac-margonda");
    expect(slugify("Café Été")).toBe("cafe-ete");
  });

  it("caps long titles at a word boundary", () => {
    const slug = slugify("rumah ".repeat(30));
    expect(slug.length).toBeLessThanOrEqual(80);
    expect(slug.endsWith("-")).toBe(false);
  });
});

describe("short ids", () => {
  it("generates 8 unambiguous characters", () => {
    for (let i = 0; i < 50; i++) expect(generateShortId()).toMatch(/^[a-km-np-z2-9]{8}$/);
  });

  it("round-trips through the slug", () => {
    const id = generateShortId();
    const slug = buildPropertySlug("Rumah 2 Lantai Dekat Stasiun", id);
    expect(slug).toBe(`rumah-2-lantai-dekat-stasiun-${id}`);
    expect(shortIdFromSlug(slug)).toBe(id);
    expect(shortIdFromSlug(id)).toBe(id);
  });

  it("rejects malformed slugs", () => {
    expect(shortIdFromSlug("rumah")).toBeNull();
    expect(shortIdFromSlug("rumah-ABCDEFGH")).toBeNull();
    expect(shortIdFromSlug("rumahabcdefgh")).toBeNull();
  });
});
