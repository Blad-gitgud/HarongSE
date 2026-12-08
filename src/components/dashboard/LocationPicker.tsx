"use client";

import { useEffect } from "react";
import { SimMap } from "@/components/map/SimMap";
import type { Coordinates } from "@/lib/geo";
import { clampToRadius, distanceMeters, MAX_MAP_RADIUS_METERS } from "@/lib/geo";
import { NCF_LOCATION } from "@/lib/constants";

export { type Coordinates };

export function LocationPicker({
  value,
  onChange,
}: {
  value: Coordinates;
  onChange: (coordinates: Coordinates) => void;
}) {
  useEffect(() => {
    if (distanceMeters(NCF_LOCATION, value) > MAX_MAP_RADIUS_METERS) {
      onChange(clampToRadius(NCF_LOCATION, value));
    }
  }, [onChange, value]);

  return (
    <div className="location-picker">
      <SimMap editablePosition={value} onPositionChange={onChange} />
    </div>
  );
}
