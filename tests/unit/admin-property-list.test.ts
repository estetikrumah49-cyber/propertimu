import { describe, expect, it } from "vitest";
import {
  UNASSIGNED,
  adminPropertyListHref,
  parseAdminPropertyListQuery,
} from "@/lib/validators/admin-property-list";

describe("parseAdminPropertyListQuery", () => {
  it("uses defaults for an empty query", () => {
    expect(parseAdminPropertyListQuery({})).toEqual({
      q: undefined,
      status: undefined,
      jenis: undefined,
      mode: undefined,
      staff: undefined,
      urut: "diubah",
      hal: 1,
    });
  });

  it("parses valid values", () => {
    const q = parseAdminPropertyListQuery({
      q: "  depok ",
      status: "published",
      jenis: "kos",
      mode: "sewa",
      staff: "3f0c7a52-1d2e-4b8a-9c41-6a2f5e7d9b10",
      urut: "harga-terendah",
      hal: "3",
    });
    expect(q).toMatchObject({
      q: "depok",
      status: "published",
      jenis: "kos",
      mode: "sewa",
      staff: "3f0c7a52-1d2e-4b8a-9c41-6a2f5e7d9b10",
      urut: "harga-terendah",
      hal: 3,
    });
  });

  it("drops invalid values instead of failing", () => {
    const q = parseAdminPropertyListQuery({
      q: "   ",
      status: "deleted",
      jenis: "gudang",
      mode: "lelang",
      staff: "'; drop table",
      urut: "random",
      hal: "-2",
    });
    expect(q).toMatchObject({
      q: undefined,
      status: undefined,
      jenis: undefined,
      mode: undefined,
      staff: undefined,
      urut: "diubah",
      hal: 1,
    });
  });

  it("takes the first value of repeated params and accepts the unassigned marker", () => {
    const q = parseAdminPropertyListQuery({ status: ["draft", "sold"], staff: UNASSIGNED });
    expect(q.status).toBe("draft");
    expect(q.staff).toBe(UNASSIGNED);
  });
});

describe("adminPropertyListHref", () => {
  it("omits defaults", () => {
    expect(adminPropertyListHref(parseAdminPropertyListQuery({}))).toBe("/admin/properti");
  });

  it("keeps filters and applies overrides", () => {
    const query = parseAdminPropertyListQuery({ q: "rumah kayu", jenis: "rumah", hal: "2" });
    expect(adminPropertyListHref(query, { hal: 3 })).toBe(
      "/admin/properti?q=rumah+kayu&jenis=rumah&hal=3",
    );
  });
});
