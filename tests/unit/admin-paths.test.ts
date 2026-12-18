import { describe, expect, it } from "vitest";
import { safeAdminPath } from "@/lib/admin-paths";

describe("safeAdminPath", () => {
  it("keeps admin paths", () => {
    expect(safeAdminPath("/admin")).toBe("/admin");
    expect(safeAdminPath("/admin/properti?page=2")).toBe("/admin/properti?page=2");
  });

  it("blocks open redirects and non-admin targets", () => {
    for (const bad of [
      "https://evil.example",
      "//evil.example",
      "/administrator",
      "/admin/../dijual",
      "/admin\\evil",
      "/",
      "",
      undefined,
      42,
    ]) {
      expect(safeAdminPath(bad)).toBe("/admin");
    }
  });

  it("never loops back to login or logout", () => {
    expect(safeAdminPath("/admin/login")).toBe("/admin");
    expect(safeAdminPath("/admin/keluar")).toBe("/admin");
  });
});
