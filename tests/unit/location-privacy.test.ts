import { describe, expect, it } from "vitest";
import {
  APPROX_RADIUS_M,
  MAX_OFFSET_M,
  approximateLocation,
  distanceM,
} from "@/lib/location-privacy";

describe("approximateLocation", () => {
  const exact = { lat: -6.3911, lng: 106.8197 };

  it("is stable per listing and differs between listings", () => {
    expect(approximateLocation("a", exact.lat, exact.lng)).toEqual(
      approximateLocation("a", exact.lat, exact.lng),
    );
    expect(approximateLocation("a", exact.lat, exact.lng)).not.toEqual(
      approximateLocation("b", exact.lat, exact.lng),
    );
  });

  it("moves the centre away from the house but keeps it inside the circle", () => {
    for (let i = 0; i < 200; i++) {
      const shifted = approximateLocation(`listing-${i}`, exact.lat, exact.lng);
      const d = distanceM(exact, shifted);
      expect(d).toBeGreaterThan(MAX_OFFSET_M * 0.35);
      expect(d).toBeLessThan(MAX_OFFSET_M + 5);
      expect(d).toBeLessThan(APPROX_RADIUS_M);
    }
  });
});
