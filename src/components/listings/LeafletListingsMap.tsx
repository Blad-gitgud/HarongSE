"use client";

import { useState } from "react";
import { divIcon } from "leaflet";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import Link from "next/link";
import { distanceInKm } from "@/lib/api";
import { NCF_LOCATION } from "@/lib/constants";
import type { Listing } from "@/types";

const homeIcon = divIcon({
  className: "map-pin-icon",
  html: '<span class="map-pin map-pin-home" aria-hidden="true">⌂</span>',
  iconSize: [34, 34],
  iconAnchor: [17, 17],
});
const campusIcon = divIcon({
  className: "map-pin-icon",
  html: '<span class="map-pin map-pin-campus" aria-hidden="true">NCF</span>',
  iconSize: [42, 30],
  iconAnchor: [21, 15],
});

export default function LeafletListingsMap({ listings }: { listings: Listing[] }) {
  const [tilesUnavailable, setTilesUnavailable] = useState(false);

  if (tilesUnavailable) {
    return (
      <div className="listing-map map-fallback">
        <p className="map-fallback-note">Map tiles unavailable. Approximate listing locations:</p>
        <svg viewBox="0 0 600 360" role="img" aria-label="Approximate map of NCF and nearby listings">
          <circle cx="300" cy="180" r="13" className="scatter-campus" />
          <text x="300" y="157" textAnchor="middle">NCF</text>
          {listings.map((listing) => {
            const x = Math.max(30, Math.min(570, 300 + (listing.lng - NCF_LOCATION.lng) * 52000));
            const y = Math.max(35, Math.min(325, 180 - (listing.lat - NCF_LOCATION.lat) * 52000));
            return (
              <a href={`/listings/${listing.id}`} key={listing.id} aria-label={`View ${listing.name}`}>
                <circle cx={x} cy={y} r="9" className="scatter-listing" />
                <title>{listing.name} · ₱{listing.price.toLocaleString()}</title>
              </a>
            );
          })}
        </svg>
        <div className="map-fallback-list">
          {listings.map((listing) => (
            <Link href={`/listings/${listing.id}`} key={listing.id}>{listing.name}</Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="listing-map">
      <MapContainer center={[NCF_LOCATION.lat, NCF_LOCATION.lng]} zoom={15} scrollWheelZoom={false}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          eventHandlers={{ tileerror: () => setTilesUnavailable(true) }}
        />
        <Marker position={[NCF_LOCATION.lat, NCF_LOCATION.lng]} icon={campusIcon}>
          <Popup>National College of Science</Popup>
        </Marker>
        {listings.map((listing) => (
          <Marker key={listing.id} position={[listing.lat, listing.lng]} icon={homeIcon}>
            <Popup>
              <div className="map-popup">
                <strong>{listing.name}</strong>
                <span>₱{listing.price.toLocaleString()} / month · {listing.vacancy}</span>
                <span>{Math.round(distanceInKm(listing.lat, listing.lng) * 1000)} m from NCF</span>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${listing.lat},${listing.lng}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Get directions
                </a>
                <Link href={`/listings/${listing.id}`}>View details</Link>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
