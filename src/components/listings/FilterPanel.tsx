"use client";

import {
  DECLARED_SAFETY,
  FACILITIES,
  LISTING_TYPES,
  ROOM_SHARING,
  STREETS,
} from "@/lib/constants";
import type { ListingFilters } from "@/lib/api";
import { Checkbox, Input } from "@/components/ui";

export function FilterPanel({
  filters,
  onChange,
  onClear,
}: {
  filters: ListingFilters;
  onChange: (filters: ListingFilters) => void;
  onClear: () => void;
}) {
  const toggleValue = <T extends string>(
    key: "facilities" | "safety",
    value: T,
    current: T[] | undefined,
  ) => {
    const values = current ?? [];
    onChange({
      [key]: values.includes(value)
        ? values.filter((item) => item !== value)
        : [...values, value],
    });
  };

  return (
    <div className="filter-panel">
      <div className="filter-panel-heading">
        <h2>Filters</h2>
        <button type="button" className="text-button" onClick={onClear}>Clear all</button>
      </div>
      <fieldset className="filter-group">
        <legend>Monthly price (₱)</legend>
        <div className="price-fields">
          <Input
            id="min-price"
            label="Minimum"
            type="number"
            min="0"
            inputMode="numeric"
            placeholder="Any"
            value={filters.minPrice ?? ""}
            onChange={(event) =>
              onChange({ minPrice: event.target.value ? Number(event.target.value) : undefined })
            }
          />
          <Input
            id="max-price"
            label="Maximum"
            type="number"
            min="0"
            inputMode="numeric"
            placeholder="Any"
            value={filters.maxPrice ?? ""}
            onChange={(event) =>
              onChange({ maxPrice: event.target.value ? Number(event.target.value) : undefined })
            }
          />
        </div>
      </fieldset>
      <fieldset className="filter-group">
        <legend>Street</legend>
        <label className="field-label" htmlFor="filter-street">Choose a street</label>
        <select
          id="filter-street"
          className="text-input"
          value={filters.street ?? ""}
          onChange={(event) => onChange({ street: event.target.value as ListingFilters["street"] || undefined })}
        >
          <option value="">All streets</option>
          {STREETS.map((street) => <option key={street}>{street}</option>)}
        </select>
      </fieldset>
      <fieldset className="filter-group">
        <legend>Type</legend>
        <label className="field-label" htmlFor="filter-type">Choose a type</label>
        <select
          id="filter-type"
          className="text-input"
          value={filters.type ?? ""}
          onChange={(event) => onChange({ type: event.target.value as ListingFilters["type"] || undefined })}
        >
          <option value="">All types</option>
          {LISTING_TYPES.map((type) => <option key={type}>{type}</option>)}
        </select>
      </fieldset>
      <fieldset className="filter-group">
        <legend>Facilities</legend>
        <div className="filter-options">
          {FACILITIES.map((facility) => (
            <Checkbox
              key={facility}
              id={`facility-${facility}`}
              label={facility}
              checked={filters.facilities?.includes(facility) ?? false}
              onChange={() => toggleValue("facilities", facility, filters.facilities)}
            />
          ))}
        </div>
      </fieldset>
      <fieldset className="filter-group">
        <legend>Room-sharing</legend>
        <label className="field-label" htmlFor="filter-sharing">Choose room-sharing</label>
        <select
          id="filter-sharing"
          className="text-input"
          value={filters.roomSharing ?? ""}
          onChange={(event) =>
            onChange({ roomSharing: event.target.value as ListingFilters["roomSharing"] || undefined })
          }
        >
          <option value="">Any</option>
          {ROOM_SHARING.map((sharing) => <option key={sharing}>{sharing}</option>)}
        </select>
      </fieldset>
      <fieldset className="filter-group">
        <legend>Safety (declared)</legend>
        <div className="filter-options">
          {DECLARED_SAFETY.map((item) => (
            <Checkbox
              key={item}
              id={`safety-${item}`}
              label={item}
              checked={filters.safety?.includes(item) ?? false}
              onChange={() => toggleValue("safety", item, filters.safety)}
            />
          ))}
        </div>
      </fieldset>
      <div className="filter-group">
        <Checkbox
          id="available-only"
          label="Available only"
          checked={filters.availableOnly ?? false}
          onChange={() => onChange({ availableOnly: !filters.availableOnly })}
        />
      </div>
    </div>
  );
}
