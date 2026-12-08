import { describe, expect, it } from "vitest";
import { NCF_LOCATION } from "@/lib/constants";
import { LISTINGS } from "@/data/demo";
import { bearing, clampToRadius, compassLabel, distanceMeters, fitScale, metersFrom, MAX_MAP_RADIUS_METERS } from "@/lib/geo";

describe("offline map geometry", () => {
  it("calculates known north, east, and diagonal offsets", () => {
    const north = { lat: NCF_LOCATION.lat + 100 / 110540, lng: NCF_LOCATION.lng };
    const east = { lat: NCF_LOCATION.lat, lng: NCF_LOCATION.lng + 100 / (Math.cos(NCF_LOCATION.lat * Math.PI / 180) * 111320) };
    const diagonal = { lat: north.lat, lng: east.lng };
    expect(metersFrom(NCF_LOCATION, north).dy).toBeCloseTo(100, 0);
    expect(metersFrom(NCF_LOCATION, east).dx).toBeCloseTo(100, 0);
    expect(distanceMeters(NCF_LOCATION, diagonal)).toBeCloseTo(Math.sqrt(20000), 0);
    expect(bearing(NCF_LOCATION, north)).toBeCloseTo(0, 0);
    expect(bearing(NCF_LOCATION, east)).toBeCloseTo(90, 0);
    expect(bearing(NCF_LOCATION, diagonal)).toBeCloseTo(45, 0);
  });

  it("maps bearings to compass labels", () => {
    expect([0, 45, 90, 135, 180, 225, 270, 315].map(compassLabel))
      .toEqual(["N", "NE", "E", "SE", "S", "SW", "W", "NW"]);
  });

  it("fits all points inside the map", () => {
    const points = [{ dx: 1600, dy: 300 }, { dx: -350, dy: -900 }];
    const size = { width: 720, height: 440 };
    const scale = fitScale(points, size, 600, 48);
    for (const point of points) {
      expect(Math.abs(point.dx * scale)).toBeLessThanOrEqual(size.width / 2 - 48);
      expect(Math.abs(point.dy * scale)).toBeLessThanOrEqual(size.height / 2 - 48);
    }
    expect(fitScale([{ dx: 5000, dy: 0 }], size)).toBeCloseTo((220 - 48) / 5000);
  });

  it("clamps map positions to 2 km from NCF", () => {
    const outside = { lat: NCF_LOCATION.lat + 3000 / 110540, lng: NCF_LOCATION.lng };
    const clamped = clampToRadius(NCF_LOCATION, outside);
    expect(distanceMeters(NCF_LOCATION, clamped)).toBeCloseTo(MAX_MAP_RADIUS_METERS, 0);
  });

  it("keeps all sample listings inside the 2 km schematic map radius", () => {
    expect(LISTINGS.every((listing) =>
      distanceMeters(NCF_LOCATION, listing) <= MAX_MAP_RADIUS_METERS)).toBe(true);
  });
});
