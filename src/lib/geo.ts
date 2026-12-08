import { NCF_LOCATION } from "@/lib/constants";
import type { Listing } from "@/types";

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface MeterOffset {
  dx: number;
  dy: number;
}

export interface MapSize {
  width: number;
  height: number;
}

export const MAX_MAP_RADIUS_METERS = 2000;

export function metersFrom(center: Coordinates, point: Coordinates): MeterOffset {
  return {
    dx: (point.lng - center.lng) * Math.cos((center.lat * Math.PI) / 180) * 111320,
    dy: (point.lat - center.lat) * 110540,
  };
}

export function distanceMeters(a: Coordinates, b: Coordinates): number {
  const { dx, dy } = metersFrom(a, b);
  return Math.hypot(dx, dy);
}

export function bearing(a: Coordinates, b: Coordinates): number {
  const { dx, dy } = metersFrom(a, b);
  return (Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360;
}

export function compassLabel(degrees: number): string {
  const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return directions[Math.round((((degrees % 360) + 360) % 360) / 45) % directions.length];
}

export function clampToRadius(
  center: Coordinates,
  point: Coordinates,
  maxRadius = MAX_MAP_RADIUS_METERS,
): Coordinates {
  const offset = metersFrom(center, point);
  const distance = Math.hypot(offset.dx, offset.dy);
  if (distance <= maxRadius || distance === 0) return point;
  const ratio = maxRadius / distance;
  const lat = center.lat + (offset.dy * ratio) / 110540;
  const lng = center.lng + (offset.dx * ratio) / (Math.cos((center.lat * Math.PI) / 180) * 111320);
  return { lat, lng };
}

export function fitScale(
  points: MeterOffset[],
  size: MapSize,
  minRadius = 600,
  padding = 48,
): number {
  const maxPointRadius = points.reduce(
    (max, point) => Math.max(max, Math.hypot(point.dx, point.dy)),
    0,
  );
  const radius = Math.max(minRadius, maxPointRadius);
  const availableRadius = Math.max(1, Math.min(size.width, size.height) / 2 - padding);
  return availableRadius / radius;
}

export function listingDirectionLabel(listing: Pick<Listing, "lat" | "lng">): string {
  const distance = Math.round(distanceMeters(NCF_LOCATION, listing));
  const direction = compassLabel(bearing(NCF_LOCATION, listing));
  return `${distance} m ${direction}`;
}
