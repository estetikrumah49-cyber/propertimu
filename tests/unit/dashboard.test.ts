import { describe, expect, it } from "vitest";
import { ageLabel, staleDraftCutoff, windowStartDay } from "@/lib/dashboard";

describe("windowStartDay", () => {
  it("counts calendar days in WIB, today included", () => {
    // 19 Dec 2026 23:30 WIB = 16:30 UTC; 30-day window starts 20 Nov.
    expect(windowStartDay(new Date("2026-12-19T16:30:00Z"), 30).toISOString()).toBe(
      "2026-11-20T00:00:00.000Z",
    );
    // 20 Dec 2026 00:30 WIB = 19 Dec 17:30 UTC; already the next WIB day.
    expect(windowStartDay(new Date("2026-12-19T17:30:00Z"), 1).toISOString()).toBe(
      "2026-12-20T00:00:00.000Z",
    );
  });
});

describe("staleDraftCutoff and ageLabel", () => {
  const now = new Date("2026-12-19T12:00:00Z");
  it("uses 7 days for drafts", () => {
    expect(staleDraftCutoff(now).toISOString()).toBe("2026-12-12T12:00:00.000Z");
  });
  it("formats ages in Indonesian", () => {
    expect(ageLabel(new Date("2026-12-19T11:59:50Z"), now)).toBe("1 menit lalu");
    expect(ageLabel(new Date("2026-12-19T09:00:00Z"), now)).toBe("3 jam lalu");
    expect(ageLabel(new Date("2026-12-16T11:00:00Z"), now)).toBe("3 hari lalu");
  });
});
