"use client";

import dynamic from "next/dynamic";

export interface Coordinates {
  lat: number;
  lng: number;
}

const LeafletLocationPicker = dynamic(
  () => import("@/components/dashboard/LeafletLocationPicker"),
  {
    ssr: false,
    loading: () => <div className="location-picker map-loading" role="status">Loading location picker…</div>,
  },
);

export function LocationPicker({
  value,
  onChange,
}: {
  value: Coordinates;
  onChange: (coordinates: Coordinates) => void;
}) {
  return <LeafletLocationPicker value={value} onChange={onChange} />;
}
