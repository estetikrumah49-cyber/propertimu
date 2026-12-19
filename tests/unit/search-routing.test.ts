import { describe, expect, it } from "vitest";
import { resolvePropertyTypes } from "@/lib/property-types";
import { decideSearchRoute, searchParamsToRecord } from "@/lib/search-routing";

const types = resolvePropertyTypes(["rumah", "kavling", "kontrakan", "kos"]);
const decide = (path: string, query = "") =>
  decideSearchRoute(
    path.split("/").filter(Boolean),
    searchParamsToRecord(new URLSearchParams(query)),
    types,
  );

describe("decideSearchRoute", () => {
  it("accepts valid listing paths", () => {
    expect(decide("/dijual")).toMatchObject({ kind: "ok", mode: "jual" });
    expect(decide("/disewa/kos/depok")).toMatchObject({
      kind: "ok",
      mode: "sewa",
      city: { name: "Kota Depok", slug: "depok" },
    });
    expect(decide("/dijual/rumah/kabupaten-bogor")).toMatchObject({
      city: { name: "Kabupaten Bogor" },
    });
  });

  it("404s unknown modes, types that do not fit the mode, and unknown cities", () => {
    expect(decide("/jualan").kind).toBe("not-found");
    expect(decide("/dijual/kos").kind).toBe("not-found"); // kos is rent only
    expect(decide("/dijual/villa").kind).toBe("not-found"); // not active
    expect(decide("/dijual/rumah/atlantis").kind).toBe("not-found");
    expect(decide("/dijual/rumah/depok/slug/lebih").kind).toBe("not-found");
  });

  it("only validates type and city for detail pages", () => {
    expect(decide("/dijual/rumah/depok/rumah-a1b2c3d4", "jenis=kos").kind).toBe("ok");
  });

  it("redirects a form submit to the canonical path", () => {
    expect(decide("/dijual", "jenis=rumah&kota=depok&kt=2&asal=&urut=")).toEqual({
      kind: "redirect",
      location: "/dijual/rumah/depok?kt=2",
    });
    expect(decide("/dijual", "jenis=&kota=bogor&asal=")).toEqual({
      kind: "redirect",
      location: "/dijual?kota=bogor",
    });
    expect(decide("/dijual", "jenis=&kota=&q=hook")).toEqual({
      kind: "redirect",
      location: "/dijual?q=hook",
    });
  });

  it("keeps the district only when the city did not change", () => {
    expect(decide("/dijual", "jenis=rumah&kota=depok&asal=depok&kec=Beji")).toMatchObject({
      location: "/dijual/rumah/depok?kec=Beji",
    });
    expect(decide("/dijual", "jenis=rumah&kota=bogor&asal=depok&kec=Beji")).toMatchObject({
      location: "/dijual/rumah/bogor",
    });
  });

  it("drops filters of the previous type and type changes that do not fit the mode", () => {
    expect(decide("/disewa", "jenis=kontrakan&kota=&gender=putri&pets_allowed=ya")).toMatchObject({
      location: "/disewa/kontrakan?pets_allowed=ya",
    });
    expect(decide("/dijual", "jenis=kos&kota=")).toMatchObject({ location: "/dijual" });
  });

  it("uses ?kota= as the city filter on type-less pages", () => {
    expect(decide("/dijual", "kota=depok")).toMatchObject({ kind: "ok", city: { slug: "depok" } });
    expect(decide("/dijual", "kota=atlantis")).toMatchObject({ kind: "ok", city: undefined });
  });
});
