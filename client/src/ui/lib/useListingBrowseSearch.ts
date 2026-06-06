import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { filterListingsBySearch, LISTING_SEARCH_QUERY_KEY } from "./listingSearch";
import type { ListingCardRow } from "./saleListingShared";

export function useListingBrowseSearch(listings: ListingCardRow[]) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get(LISTING_SEARCH_QUERY_KEY) ?? "";
  const [search, setSearch] = useState(initialQuery);

  useEffect(() => {
    setSearch(searchParams.get(LISTING_SEARCH_QUERY_KEY) ?? "");
  }, [searchParams]);

  const filteredListings = useMemo(
    () => filterListingsBySearch(listings, search),
    [listings, search],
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

  return {
    search,
    setSearch,
    filteredListings,
    applySearch,
    hasSearchQuery: search.trim().length > 0,
  };
}
