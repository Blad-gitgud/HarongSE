"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Filter, List, Map as MapIcon, Search, X } from "lucide-react";
import { FilterPanel } from "@/components/listings/FilterPanel";
import { ListingCard } from "@/components/listings/ListingCard";
import { CompareBar } from "@/components/listings/CompareBar";
import { ListingMap } from "@/components/listings/ListingMap";
import { Button, EmptyState, Input, Modal, Skeleton } from "@/components/ui";
import { useAppState } from "@/components/ui/AppState";
import { getListing, getListings, type ListingFilters } from "@/lib/api";
import { serializeListingFilters } from "@/lib/listing-filters";
import { isListingSort, LISTING_SORT_OPTIONS, sortListings, type ListingSort } from "@/lib/sort";
import type { Listing } from "@/types";

export function ListingsView({
  initialFilters,
  initialSort,
}: {
  initialFilters: ListingFilters;
  initialSort: ListingSort;
}) {
  const router = useRouter();
  const [filters, setFilters] = useState(initialFilters);
  const [sort, setSort] = useState(initialSort);
  const [listings, setListings] = useState<Listing[]>([]);
  const [recentListings, setRecentListings] = useState<Listing[]>([]);
  const [loadedRecentIds, setLoadedRecentIds] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(8);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchText, setSearchText] = useState(initialFilters.q ?? "");
  const [searchOptions, setSearchOptions] = useState<string[]>([]);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const [view, setView] = useState<"list" | "map">("list");
  const { recentlyViewedIds, clearRecentlyViewed } = useAppState();

  const replaceQuery = useCallback((nextFilters: ListingFilters, nextSort: ListingSort) => {
    const params = new URLSearchParams(serializeListingFilters(nextFilters));
    if (nextSort !== "closest") params.set("sort", nextSort);
    const query = params.toString();
    router.replace(query ? `/listings?${query}` : "/listings", { scroll: false });
  }, [router]);

  const applyFilters = useCallback((updates: ListingFilters) => {
    setLoading(true);
    setVisibleCount(8);
    const next = { ...filters, ...updates };
    setFilters(next);
    replaceQuery(next, sort);
  }, [filters, replaceQuery, sort]);

  const clearFilters = useCallback(() => {
    setLoading(true);
    setVisibleCount(8);
    setFilters({});
    setSearchText("");
    replaceQuery({}, sort);
  }, [replaceQuery, sort]);

  const changeSort = (nextSort: ListingSort) => {
    setVisibleCount(8);
    setSort(nextSort);
    replaceQuery(filters, nextSort);
  };

  useEffect(() => {
    let active = true;
    const timeout = window.setTimeout(() => {
      getListings(filters).then((result) => {
        if (active) {
          setListings(result);
          setLoading(false);
        }
      });
    }, 280);
    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [filters]);

  useEffect(() => {
    let active = true;
    getListings({}).then((result) => {
      if (active) {
        setSearchOptions([...new Set(result.flatMap((listing) => [listing.name, listing.street]))]);
      }
    }).catch((error: unknown) => {
      console.error("Unable to load listing search suggestions.", error);
    });
    return () => { active = false; };
  }, []);

  const recentIdsKey = JSON.stringify(recentlyViewedIds);
  useEffect(() => {
    let active = true;
    if (!recentlyViewedIds.length) return () => { active = false; };
    Promise.all(recentlyViewedIds.map((id) => getListing(id)))
      .then((result) => {
        if (active) {
          setRecentListings(result.filter((listing): listing is Listing => listing !== null));
          setLoadedRecentIds(recentIdsKey);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          console.error("Unable to load recently viewed listings.", error);
          setRecentListings([]);
          setLoadedRecentIds(recentIdsKey);
        }
      });
    return () => { active = false; };
  }, [recentIdsKey, recentlyViewedIds]);

  const activeFilters = useMemo(
    () =>
      Number(Boolean(filters.street)) +
      Number(Boolean(filters.type)) +
      Number(Boolean(filters.minPrice !== undefined || filters.maxPrice !== undefined)) +
      (filters.facilities?.length ?? 0) +
      Number(Boolean(filters.roomSharing)) +
      (filters.safety?.length ?? 0) +
      Number(Boolean(filters.availableOnly)),
    [filters],
  );
  const sortedListings = useMemo(() => sortListings(listings, sort), [listings, sort]);
  const visibleListings = sortedListings.slice(0, visibleCount);
  const suggestions = searchText.trim()
    ? searchOptions.filter((option) => option.toLocaleLowerCase().includes(searchText.trim().toLocaleLowerCase())).slice(0, 6)
    : [];
  const chooseSuggestion = (suggestion: string) => {
    setSearchText(suggestion);
    setSuggestionsOpen(false);
    setActiveSuggestion(-1);
    applyFilters({ q: suggestion });
  };
  const filterChips: { id: string; label: string; remove: () => void }[] = [];
  if (filters.q) {
    filterChips.push({
      id: "query",
      label: `Search: ${filters.q}`,
      remove: () => {
        setSearchText("");
        applyFilters({ q: undefined });
      },
    });
  }
  if (filters.street) {
    filterChips.push({ id: "street", label: filters.street, remove: () => applyFilters({ street: undefined }) });
  }
  if (filters.type) {
    filterChips.push({ id: "type", label: filters.type, remove: () => applyFilters({ type: undefined }) });
  }
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    filterChips.push({
      id: "price",
      label: `Price: ${filters.minPrice === undefined ? "Any" : `₱${filters.minPrice.toLocaleString()}`}–${filters.maxPrice === undefined ? "Any" : `₱${filters.maxPrice.toLocaleString()}`}`,
      remove: () => applyFilters({ minPrice: undefined, maxPrice: undefined }),
    });
  }
  filters.facilities?.forEach((facility) => {
    filterChips.push({
      id: `facility-${facility}`,
      label: facility,
      remove: () => applyFilters({ facilities: filters.facilities?.filter((item) => item !== facility) }),
    });
  });
  if (filters.roomSharing) {
    filterChips.push({
      id: "room-sharing",
      label: filters.roomSharing,
      remove: () => applyFilters({ roomSharing: undefined }),
    });
  }
  filters.safety?.forEach((safety) => {
    filterChips.push({
      id: `safety-${safety}`,
      label: safety,
      remove: () => applyFilters({ safety: filters.safety?.filter((item) => item !== safety) }),
    });
  });
  if (filters.availableOnly) {
    filterChips.push({
      id: "available",
      label: "Available only",
      remove: () => applyFilters({ availableOnly: false }),
    });
  }

  const filterPanel = (
    <FilterPanel
      filters={filters}
      onChange={applyFilters}
      onClear={clearFilters}
    />
  );

  return (
    <main className="content-container listings-page">
      <div className="page-heading-row">
        <div>
          <p className="eyebrow">Find your place near campus</p>
          <h1>Browse listings</h1>
          <p className="page-intro">Student-friendly places around NCF, all in one place.</p>
        </div>
      </div>
      <div className="listings-search-row">
        <form
          className="listings-search"
          onSubmit={(event) => {
            event.preventDefault();
            applyFilters({ q: searchText.trim() || undefined });
          }}
        >
          <Search size={19} aria-hidden="true" />
          <Input
            id="listing-search"
            label="Search by name or street"
            className="search-input"
            placeholder="Try “Peñafrancia”"
            value={searchText}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={suggestionsOpen && suggestions.length > 0}
            aria-controls="listing-search-suggestions"
            aria-activedescendant={activeSuggestion >= 0 ? `listing-suggestion-${activeSuggestion}` : undefined}
            onFocus={() => setSuggestionsOpen(true)}
            onBlur={() => setSuggestionsOpen(false)}
            onChange={(event) => {
              setSearchText(event.target.value);
              setSuggestionsOpen(true);
              setActiveSuggestion(-1);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setSuggestionsOpen(false);
                setActiveSuggestion(-1);
              } else if (event.key === "ArrowDown" && suggestions.length) {
                event.preventDefault();
                setSuggestionsOpen(true);
                setActiveSuggestion((current) => (current + 1) % suggestions.length);
              } else if (event.key === "ArrowUp" && suggestions.length) {
                event.preventDefault();
                setSuggestionsOpen(true);
                setActiveSuggestion((current) => (current <= 0 ? suggestions.length - 1 : current - 1));
              } else if (event.key === "Enter" && suggestionsOpen && activeSuggestion >= 0) {
                event.preventDefault();
                chooseSuggestion(suggestions[activeSuggestion]);
              }
            }}
          />
          {suggestionsOpen && suggestions.length > 0 && (
            <ul id="listing-search-suggestions" className="search-suggestions" role="listbox" aria-label="Listing suggestions">
              {suggestions.map((suggestion, index) => (
                <li
                  id={`listing-suggestion-${index}`}
                  key={suggestion}
                  role="option"
                  aria-selected={index === activeSuggestion}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => chooseSuggestion(suggestion)}
                >
                  {suggestion}
                </li>
              ))}
            </ul>
          )}
          {searchText && (
            <button type="button" className="icon-button" aria-label="Clear search" onClick={() => {
              setSearchText("");
              applyFilters({ q: undefined });
            }}>
              <X size={16} />
            </button>
          )}
          <Button type="submit" className="search-submit">Search</Button>
        </form>
        <Button
          variant="outline"
          className="mobile-filter-trigger"
          onClick={() => setFiltersOpen(true)}
        >
          <Filter size={17} /> Filters {activeFilters > 0 && <span className="filter-count">{activeFilters}</span>}
        </Button>
      </div>
      <div className="listing-view-toggle" role="group" aria-label="Listing view">
        <Button
          variant={view === "list" ? "primary" : "outline"}
          aria-pressed={view === "list"}
          onClick={() => setView("list")}
        >
          <List size={17} /> List
        </Button>
        <Button
          variant={view === "map" ? "primary" : "outline"}
          aria-pressed={view === "map"}
          onClick={() => setView("map")}
        >
          <MapIcon size={17} /> Map
        </Button>
      </div>
      {recentlyViewedIds.length > 0 && loadedRecentIds === recentIdsKey && recentListings.length > 0 && (
        <section className="recently-viewed" aria-labelledby="recently-viewed-heading">
          <div className="recently-viewed-heading">
            <h2 id="recently-viewed-heading">Recently viewed</h2>
            <Button variant="ghost" onClick={clearRecentlyViewed}>Clear</Button>
          </div>
          <div className="recently-viewed-strip">
            {recentListings.map((listing) => (
              <Link className="recently-viewed-item" href={`/listings/${listing.id}`} key={listing.id}>
                <strong>{listing.name}</strong>
                <span>{listing.street} · ₱{listing.price.toLocaleString()} / mo</span>
              </Link>
            ))}
          </div>
        </section>
      )}
      <div className="listings-layout">
        <aside className="desktop-filter card">{filterPanel}</aside>
        <section className="listing-results" aria-live="polite">
          {filterChips.length > 0 && (
            <div className="filter-summary" aria-label="Active filters">
              <strong>Active filters</strong>
              <div className="filter-summary-chips">
                {filterChips.map((filter) => (
                  <button
                    className="filter-summary-chip"
                    key={filter.id}
                    type="button"
                    onClick={filter.remove}
                    aria-label={`Remove ${filter.label} filter`}
                  >
                    {filter.label}<X size={13} aria-hidden="true" />
                  </button>
                ))}
                <Button variant="ghost" className="clear-all-filters" onClick={clearFilters}>Clear all</Button>
              </div>
            </div>
          )}
          <div className="results-heading">
            <h2>{loading ? "Finding places…" : `Showing ${Math.min(visibleCount, sortedListings.length)} of ${sortedListings.length}`}</h2>
            <label className="listing-sort-label">
              <span>Sort by</span>
              <select
                className="text-input listing-sort-select"
                aria-label="Sort listings"
                value={sort}
                onChange={(event) => {
                  if (isListingSort(event.target.value)) changeSort(event.target.value);
                }}
              >
                {LISTING_SORT_OPTIONS.map((option) => (
                  <option value={option.value} key={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
          </div>
          {loading ? (
            <div className="listing-grid">
              {Array.from({ length: 3 }, (_, index) => (
                <div className="skeleton-card card" key={index}>
                  <Skeleton className="skeleton-photo" />
                  <Skeleton className="skeleton-line" />
                  <Skeleton className="skeleton-line short" />
                </div>
              ))}
            </div>
          ) : sortedListings.length && view === "list" ? (
            <>
              <div className="listing-grid">
                {visibleListings.map((listing) => <ListingCard key={listing.id} listing={listing} />)}
              </div>
              {visibleListings.length < sortedListings.length && (
                <Button
                  className="load-more-button"
                  variant="outline"
                  onClick={() => setVisibleCount((current) => current + 8)}
                >
                  Load more
                </Button>
              )}
            </>
          ) : sortedListings.length ? (
            <ListingMap listings={sortedListings} />
          ) : (
            <EmptyState
              title="No matching listings found"
              description="Try changing a filter or clearing them to see more places."
              action={<Button variant="outline" onClick={clearFilters}>Clear filters</Button>}
            />
          )}
        </section>
      </div>
      {filtersOpen && (
        <Modal title="Filters" onClose={() => setFiltersOpen(false)}>
          <div className="mobile-filter-panel">{filterPanel}</div>
          <Button className="filter-done" onClick={() => setFiltersOpen(false)}>Show results</Button>
        </Modal>
      )}
      <CompareBar />
    </main>
  );
}
