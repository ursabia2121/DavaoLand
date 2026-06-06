import { useCallback, useEffect, useMemo, useState } from "react";
import {
  LISTINGS_PAGE_SIZE,
  getPaginationRange,
  getTotalPages,
  listingRangeLabel,
  paginateSlice,
} from "./listingPagination";

export function useListingPagination<T extends { id?: string | number }>(
  items: T[],
  pageSize: number = LISTINGS_PAGE_SIZE,
) {
  const [currentPage, setCurrentPage] = useState(1);

  const itemsSignature = useMemo(
    () => `${items.length}:${items.map((row) => String(row.id ?? "")).join(",")}`,
    [items],
  );

  const totalPages = getTotalPages(items.length, pageSize);

  useEffect(() => {
    setCurrentPage(1);
  }, [itemsSignature]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const pageItems = useMemo(
    () => paginateSlice(items, currentPage, pageSize),
    [items, currentPage, pageSize],
  );

  const pageNumbers = useMemo(
    () => getPaginationRange(currentPage, totalPages),
    [currentPage, totalPages],
  );

  const rangeLabel = useMemo(
    () => listingRangeLabel(currentPage, pageSize, items.length),
    [currentPage, pageSize, items.length],
  );

  const goToPage = useCallback(
    (page: number) => {
      setCurrentPage(Math.min(Math.max(1, page), totalPages));
    },
    [totalPages],
  );

  const goToPrevious = useCallback(() => {
    setCurrentPage((p) => Math.max(1, p - 1));
  }, []);

  const goToNext = useCallback(() => {
    setCurrentPage((p) => Math.min(totalPages, p + 1));
  }, [totalPages]);

  return {
    currentPage,
    totalPages,
    pageItems,
    pageNumbers,
    rangeLabel,
    goToPage,
    goToPrevious,
    goToNext,
    hasPrevious: currentPage > 1,
    hasNext: currentPage < totalPages,
    showPagination: items.length > pageSize,
  };
}
