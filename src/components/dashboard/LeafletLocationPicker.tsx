"use client";

import { useEffect, useRef } from "react";
import { divIcon, type Marker as LeafletMarker } from "leaflet";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import type { Coordinates } from "@/components/dashboard/LocationPicker";

const pinIcon = divIcon({
  className: "map-pin-icon",
  html: '<span class="map-pin map-pin-home" aria-hidden="true">⌂</span>',
  iconSize: [34, 34],
  iconAnchor: [17, 17],
});

export default function LeafletLocationPicker({
  value,
  onChange,
}: {
  value: Coordinates;
  onChange: (coordinates: Coordinates) => void;
}) {
  return (
    <div className="location-picker">
      <MapContainer center={[value.lat, value.lng]} zoom={16} scrollWheelZoom={false}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Recenter value={value} />
        <ClickToMove onChange={onChange} />
        <DraggablePin value={value} onChange={onChange} />
      </MapContainer>
    </div>
  );
}

function Recenter({ value }: { value: Coordinates }) {
  const map = useMap();
  useEffect(() => {
    map.setView([value.lat, value.lng]);
  }, [map, value.lat, value.lng]);
  return null;
}

function ClickToMove({ onChange }: { onChange: (coordinates: Coordinates) => void }) {
  useMapEvents({
    click(event) {
      onChange({ lat: event.latlng.lat, lng: event.latlng.lng });
    },
  });
  return null;
}

function DraggablePin({
  value,
  onChange,
}: {
  value: Coordinates;
  onChange: (coordinates: Coordinates) => void;
}) {
  const marker = useRef<LeafletMarker>(null);
  return (
    <Marker
      position={[value.lat, value.lng]}
      icon={pinIcon}
      draggable
      ref={marker}
      eventHandlers={{
        dragend() {
          const position = marker.current?.getLatLng();
          if (position) onChange({ lat: position.lat, lng: position.lng });
        },
      }}
    />
  );
}
