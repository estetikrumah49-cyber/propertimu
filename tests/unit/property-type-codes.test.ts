import { describe, expect, it } from "vitest";
import { parseEnabledPropertyTypes } from "@/lib/property-types/codes";

describe("parseEnabledPropertyTypes", () => {
  it("falls back to the launch default when empty", () => {
    expect(parseEnabledPropertyTypes(undefined)).toEqual(["rumah", "kavling", "kontrakan", "kos"]);
    expect(parseEnabledPropertyTypes(" , ")).toEqual(["rumah", "kavling", "kontrakan", "kos"]);
  });

  it("trims, lowercases, dedupes, and keeps canonical order", () => {
    expect(parseEnabledPropertyTypes("kos, RUMAH,kos , villa")).toEqual(["rumah", "villa", "kos"]);
  });

  it("rejects unknown codes", () => {
    expect(() => parseEnabledPropertyTypes("rumah,ruko")).toThrow(/ruko/);
  });
});
