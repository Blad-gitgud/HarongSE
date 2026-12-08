"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { NCF_LOCATION } from "@/lib/constants";
import { bearing, clampToRadius, compassLabel, distanceMeters, fitScale, metersFrom } from "@/lib/geo";
import type { Coordinates } from "@/lib/geo";
import type { Listing } from "@/types";

const WIDTH = 720;
const HEIGHT = 440;
const CENTER_X = WIDTH / 2;
const CENTER_Y = HEIGHT / 2;
const PADDING = 56;
const GRID_SIZE = 24;
const RINGS = [250, 500, 1000];

export function SimMap({
  listings = [],
  selectedListingId,
  onSelectListing,
  editablePosition,
  onPositionChange,
  mini = false,
}: {
  listings?: Listing[];
  selectedListingId?: string | null;
  onSelectListing?: (listing: Listing | null) => void;
  editablePosition?: Coordinates;
  onPositionChange?: (point: Coordinates) => void;
  mini?: boolean;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const gridId = `sim-map-grid-${useId().replace(/:/g, "")}`;
  const focusPinOnUpdate = useRef(false);
  const [uncontrolledSelection, setUncontrolledSelection] = useState<string | null | undefined>(undefined);
  const [zoom, setZoom] = useState(1);
  const [activePin, setActivePin] = useState(0);
  const [stepMeters, setStepMeters] = useState(50);
  const [dragging, setDragging] = useState(false);
  const editable = editablePosition !== undefined && onPositionChange !== undefined;
  const visibleListings = useMemo(() => listings.filter((listing) => !listing.hidden), [listings]);
  const isSelectionControlled = selectedListingId !== undefined;
  const requestedSelection = isSelectionControlled
    ? selectedListingId
    : uncontrolledSelection === undefined
      ? visibleListings[0]?.id ?? null
      : uncontrolledSelection;
  const currentSelection = requestedSelection && !visibleListings.some((item) => item.id === requestedSelection)
    ? visibleListings[0]?.id ?? null
    : requestedSelection;
  const selectedListing = visibleListings.find((listing) => listing.id === currentSelection) ?? null;
  const editableOffset = editablePosition ? metersFrom(NCF_LOCATION, clampToRadius(NCF_LOCATION, editablePosition)) : null;
  const offsets = editableOffset
    ? [editableOffset]
    : visibleListings.map((listing) => metersFrom(NCF_LOCATION, clampToRadius(NCF_LOCATION, listing)));
  const scale = fitScale(
    editable ? [{ dx: 2000, dy: 0 }] : offsets,
    { width: WIDTH, height: HEIGHT },
    editable ? 2000 : 1200,
    PADDING,
  ) * zoom;
  const selectedOffset = selectedListing
    ? metersFrom(NCF_LOCATION, clampToRadius(NCF_LOCATION, selectedListing))
    : null;
  const selectedLabel = selectedListing ? mapLabel(selectedListing) : "";

  useEffect(() => {
    if (!focusPinOnUpdate.current) return;
    focusPinOnUpdate.current = false;
    svgRef.current?.querySelectorAll<SVGGElement>("[data-sim-pin]")[activePin]?.focus();
  }, [activePin]);

  const chooseListing = (listing: Listing | null) => {
    if (!isSelectionControlled) setUncontrolledSelection(listing?.id ?? null);
    onSelectListing?.(listing);
  };

  const positionFromPointer = (clientX: number, clientY: number): Coordinates | null => {
    const svg = svgRef.current;
    if (!svg || !editable) return null;
    const rect = svg.getBoundingClientRect();
    const pointX = ((clientX - rect.left) / rect.width) * WIDTH;
    const pointY = ((clientY - rect.top) / rect.height) * HEIGHT;
    const dx = (pointX - CENTER_X) / scale;
    const dy = (CENTER_Y - pointY) / scale;
    const point = {
      lat: NCF_LOCATION.lat + dy / 110540,
      lng: NCF_LOCATION.lng + dx / (Math.cos(NCF_LOCATION.lat * Math.PI / 180) * 111320),
    };
    return clampToRadius(NCF_LOCATION, point);
  };

  const moveEditablePin = (event: React.PointerEvent<SVGSVGElement>) => {
    const point = positionFromPointer(event.clientX, event.clientY);
    if (point) onPositionChange?.(point);
  };

  const handlePinKeys = (event: React.KeyboardEvent<SVGGElement>, index: number, listing: Listing) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      chooseListing(listing);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      chooseListing(null);
      return;
    }
    const movement = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1
      : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1
        : 0;
    if (!movement) return;
    event.preventDefault();
    const next = (index + (movement > 0 ? 1 : visibleListings.length - 1)) % visibleListings.length;
    focusPinOnUpdate.current = true;
    setActivePin(next);
  };

  const moveWithKeyboard = (event: React.KeyboardEvent<SVGGElement>) => {
    if (!editable || !editablePosition) return;
    const offset = event.key === "ArrowUp" ? { dx: 0, dy: stepMeters }
      : event.key === "ArrowDown" ? { dx: 0, dy: -stepMeters }
        : event.key === "ArrowRight" ? { dx: stepMeters, dy: 0 }
          : event.key === "ArrowLeft" ? { dx: -stepMeters, dy: 0 }
            : null;
    if (!offset) return;
    event.preventDefault();
    const point = {
      lat: editablePosition.lat + offset.dy / 110540,
      lng: editablePosition.lng + offset.dx / (Math.cos(NCF_LOCATION.lat * Math.PI / 180) * 111320),
    };
    onPositionChange?.(clampToRadius(NCF_LOCATION, point));
  };

  return (
    <div className={`sim-map ${mini ? "sim-map-mini" : ""} ${editable ? "sim-map-editable" : ""}`}>
      <div className="sim-map-controls" aria-label="Map controls">
        {!mini && editable && (
          <label className="sim-map-step">
            Keyboard move step
            <select value={stepMeters} onChange={(event) => setStepMeters(Number(event.target.value))}>
              <option value={25}>25 m</option>
              <option value={50}>50 m</option>
              <option value={100}>100 m</option>
            </select>
          </label>
        )}
        {!mini && (
          <>
            <button type="button" aria-label="Zoom in" onClick={() => setZoom((value) => Math.min(2.5, value * 1.25))}>+</button>
            <button type="button" aria-label="Zoom out" onClick={() => setZoom((value) => Math.max(0.65, value / 1.25))}>−</button>
            <button type="button" onClick={() => setZoom(1)}>Reset view</button>
          </>
        )}
      </div>
      <svg
        ref={svgRef}
        className="sim-map-canvas"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="group"
        aria-label="Schematic map centered on NCF"
        onClick={(event) => {
          if (editable) {
            const point = positionFromPointer(event.clientX, event.clientY);
            if (point) onPositionChange?.(point);
          }
        }}
        onPointerMove={(event) => {
          if (dragging) moveEditablePin(event);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
      >
        <defs>
          <pattern id={gridId} width={GRID_SIZE} height={GRID_SIZE} patternUnits="userSpaceOnUse">
            <path d={`M ${GRID_SIZE} 0 L 0 0 0 ${GRID_SIZE}`} className="sim-map-grid-line" />
          </pattern>
        </defs>
        <rect className="sim-map-background" width={WIDTH} height={HEIGHT} />
        <rect className="sim-map-grid" width={WIDTH} height={HEIGHT} fill={`url(#${gridId})`} />
        <g aria-hidden="true">
          {RINGS.map((distance) => (
            <g key={distance}>
              <circle cx={CENTER_X} cy={CENTER_Y} r={distance * scale} className="sim-map-ring" />
              <text x={CENTER_X + 6} y={CENTER_Y - distance * scale + 14} className="sim-map-ring-label">{distance} m</text>
            </g>
          ))}
          <text x={WIDTH - 42} y={38} className="sim-map-compass">N</text>
          <path d={`M ${WIDTH - 38} 48 l -7 17 h 14 z`} className="sim-map-compass-arrow" />
        </g>
        {selectedOffset && selectedListing && (
          <g aria-hidden="true">
            <line
              x1={CENTER_X}
              y1={CENTER_Y}
              x2={CENTER_X + selectedOffset.dx * scale}
              y2={CENTER_Y - selectedOffset.dy * scale}
              className="sim-map-route"
            />
            <text
              x={(CENTER_X + CENTER_X + selectedOffset.dx * scale) / 2}
              y={(CENTER_Y + CENTER_Y - selectedOffset.dy * scale) / 2 - 7}
              className="sim-map-route-label"
            >
              {selectedLabel}
            </text>
          </g>
        )}
        <g aria-hidden="true" className="sim-map-campus">
          <circle cx={CENTER_X} cy={CENTER_Y} r="11" />
          <circle cx={CENTER_X} cy={CENTER_Y} r="4" />
          <text x={CENTER_X} y={CENTER_Y - 18} textAnchor="middle">NCF</text>
        </g>
        {visibleListings.map((listing, index) => {
          const offset = metersFrom(NCF_LOCATION, clampToRadius(NCF_LOCATION, listing));
          const x = CENTER_X + offset.dx * scale;
          const y = CENTER_Y - offset.dy * scale;
          const selected = listing.id === currentSelection;
          const label = mapLabel(listing);
          return (
            <g
              key={listing.id}
              data-sim-pin
              className={`sim-map-pin ${selected ? "is-selected" : ""} ${listing.vacancy === "Full" ? "is-full" : ""}`}
              role="button"
              tabIndex={activePin === index ? 0 : -1}
              aria-label={`${listing.name}, ${label}, ${listing.vacancy}`}
              aria-pressed={selected}
              onFocus={() => setActivePin(index)}
              onClick={(event) => {
                event.stopPropagation();
                chooseListing(listing);
              }}
              onKeyDown={(event) => handlePinKeys(event, index, listing)}
            >
              <circle cx={x} cy={y} r={selected ? 14 : 9} />
              <path d={`M ${x - 3} ${y + 3} L ${x} ${y - 4} L ${x + 3} ${y + 3} Z`} />
              <title>{listing.name} · {listing.street} · {label}</title>
              {selected && <text x={x + 16} y={y + 4} className="sim-map-pin-label">{listing.name}</text>}
              <text x={x + 12} y={y + 16} className="sim-map-street-label">{listing.street}</text>
            </g>
          );
        })}
        {editable && editablePosition && editableOffset && (
          <g
            className="sim-map-pin sim-map-edit-pin is-selected"
            role="button"
            tabIndex={0}
            aria-label={`Selected location, ${Math.round(distanceMeters(NCF_LOCATION, editablePosition))} m ${compassLabel(bearing(NCF_LOCATION, editablePosition))} from NCF. Use arrow keys to move.`}
            onKeyDown={moveWithKeyboard}
            onPointerDown={(event) => {
              setDragging(true);
              event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId);
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <circle cx={CENTER_X + editableOffset.dx * scale} cy={CENTER_Y - editableOffset.dy * scale} r="15" />
            <path d={`M ${CENTER_X + editableOffset.dx * scale - 4} ${CENTER_Y - editableOffset.dy * scale + 4} L ${CENTER_X + editableOffset.dx * scale} ${CENTER_Y - editableOffset.dy * scale - 5} L ${CENTER_X + editableOffset.dx * scale + 4} ${CENTER_Y - editableOffset.dy * scale + 4} Z`} />
            <title>Drag or use arrow keys to move the location pin</title>
          </g>
        )}
        <g aria-hidden="true" className="sim-map-scale">
          <line x1="30" y1={HEIGHT - 28} x2={30 + 200 * scale} y2={HEIGHT - 28} />
          <line x1="30" y1={HEIGHT - 33} x2="30" y2={HEIGHT - 23} />
          <line x1={30 + 200 * scale} y1={HEIGHT - 33} x2={30 + 200 * scale} y2={HEIGHT - 23} />
          <text x="30" y={HEIGHT - 36}>200 m</text>
        </g>
      </svg>
      <div className="sim-map-summary">
        {editablePosition
          ? <span aria-live="polite">{Math.round(distanceMeters(NCF_LOCATION, editablePosition))} m {compassLabel(bearing(NCF_LOCATION, editablePosition))} from NCF</span>
          : selectedListing && <span>{selectedListing.name} · {selectedLabel}</span>}
        <small>Schematic map. Positions are approximate sample data.</small>
      </div>
      <ul className="visually-hidden" aria-label="Listings on the map">
        {visibleListings.map((listing) => (
          <li key={listing.id}>
            <button type="button" onClick={() => chooseListing(listing)}>
              {listing.name}, {mapLabel(listing)}, {listing.vacancy}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function mapLabel(listing: Pick<Listing, "lat" | "lng">): string {
  const distance = Math.round(distanceMeters(NCF_LOCATION, listing));
  return `${distance} m ${compassLabel(bearing(NCF_LOCATION, listing))}`;
}
