import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  applyListingFilters,
  countActiveFilters,
  type ListingFilterState,
  type MinCountFilter,
} from "./listingFilters";
import { LISTING_SEARCH_QUERY_KEY } from "./listingSearch";
import type { ListingCardRow } from "./saleListingShared";

type PriceDefaults = { priceMin: number; priceMax: number };

export function useListingBrowseFilters(listings: ListingCardRow[], priceDefaults: PriceDefaults) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get(LISTING_SEARCH_QUERY_KEY) ?? "";
  const [search, setSearch] = useState(initialQuery);

  const [priceMin, setPriceMin] = useState(priceDefaults.priceMin);
  const [priceMax, setPriceMax] = useState(priceDefaults.priceMax);
  const [minBedrooms, setMinBedrooms] = useState<MinCountFilter>(null);
  const [minBathrooms, setMinBathrooms] = useState<MinCountFilter>(null);
  const [propertyTypes, setPropertyTypes] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    setSearch(searchParams.get(LISTING_SEARCH_QUERY_KEY) ?? "");
  }, [searchParams]);

  const filterState: ListingFilterState = useMemo(
    () => ({ priceMin, priceMax, minBedrooms, minBathrooms, propertyTypes }),
    [priceMin, priceMax, minBedrooms, minBathrooms, propertyTypes],
  );

  const filteredListings = useMemo(
    () => applyListingFilters(listings, search, filterState),
    [listings, search, filterState],
  );

  const activeFilterCount = useMemo(
    () => countActiveFilters(filterState, priceDefaults),
    [filterState, priceDefaults],
  );

  const applySearch = useCallback(() => {
    const q = search.trim();
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (q) next.set(LISTING_SEARCH_QUERY_KEY, q);
        else next.delete(LISTING_SEARCH_QUERY_KEY);
        return next;
      },
      { replace: true },
    );
  }, [search, setSearchParams]);

  const resetFilters = useCallback(() => {
    setPriceMin(priceDefaults.priceMin);
    setPriceMax(priceDefaults.priceMax);
    setMinBedrooms(null);
    setMinBathrooms(null);
    setPropertyTypes(new Set());
  }, [priceDefaults]);

  const togglePropertyType = useCallback((type: string) => {
    setPropertyTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  }, []);

  return {
    search,
    setSearch,
    applySearch,
    filteredListings,
    priceMin,
    priceMax,
    setPriceMin,
    setPriceMax,
    minBedrooms,
    setMinBedrooms,
    minBathrooms,
    setMinBathrooms,
    propertyTypes,
    setPropertyTypes,
    togglePropertyType,
    resetFilters,
    activeFilterCount,
    hasSearchQuery: search.trim().length > 0,
  };
}
