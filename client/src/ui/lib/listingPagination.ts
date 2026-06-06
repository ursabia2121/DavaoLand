export const LISTINGS_PAGE_SIZE = 10;

export function getTotalPages(itemCount: number, pageSize: number = LISTINGS_PAGE_SIZE): number {
  if (itemCount <= 0) return 1;
  return Math.ceil(itemCount / pageSize);
}

export function paginateSlice<T>(items: T[], page: number, pageSize: number = LISTINGS_PAGE_SIZE): T[] {
  if (items.length === 0) return [];
  const totalPages = getTotalPages(items.length, pageSize);
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  return items.slice(start, start + pageSize);
}

/** Up to `maxVisible` page numbers centered on the current page (e.g. 2 3 4 5 6). */
export function getPaginationRange(current: number, total: number, maxVisible = 5): number[] {
  if (total <= 0) return [];
  if (total <= maxVisible) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  let start = current - Math.floor(maxVisible / 2);
  let end = start + maxVisible - 1;
  if (start < 1) {
    start = 1;
    end = maxVisible;
  }
  if (end > total) {
    end = total;
    start = total - maxVisible + 1;
  }
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

export function listingRangeLabel(page: number, pageSize: number, total: number): string {
  if (total === 0) return "0 properties";
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  const noun = total === 1 ? "property" : "properties";
  return `${start}–${end} of ${total.toLocaleString()} ${noun}`;
}
