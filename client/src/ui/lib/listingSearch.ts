import type { ListingCardRow } from "./saleListingShared";

export const LISTING_SEARCH_QUERY_KEY = "q";

export const LISTING_BROWSE_ROUTES = {
  sale: "/For-Sale",
  rent: "/For-Rent",
  justSold: "/Just-Sold",
} as const;

export type ListingBrowseKind = keyof typeof LISTING_BROWSE_ROUTES;

const SEARCH_STOP_WORDS = new Set(["in", "at", "the", "a", "an", "and", "or", "for", "of", "near", "on"]);

function fieldText(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

/** Searchable text blob from listing row (location + owner + type). */
export function buildListingSearchBlob(row: ListingCardRow): string {
  const first = fieldText(row.OwnersFName);
  const last = fieldText(row.OwnersLName);
  const fullName = [first, last].filter(Boolean).join(" ");
  const parts = [
    first,
    last,
    fullName,
    fieldText(row.FullAddress),
    fieldText(row.Purok),
    fieldText(row.Baranggay),
    fieldText(row.ZipCode),
    fieldText(row.City),
    fieldText(row.Province),
    fieldText(row.PropertyType),
    fieldText(row.OwnersEmail),
    fieldText(row.LotSize),
    fieldText(row.LotSizeUnit),
    fieldText(row.id),
    fieldText(row.Baranggay) ? `barangay ${fieldText(row.Baranggay)}` : "",
    fieldText(row.Purok) ? `purok ${fieldText(row.Purok)}` : "",
  ];
  return parts
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .replace(/\s+/g, " ");
}

/**
 * Match if full phrase appears OR every word/token appears in the blob (e.g. "House in Davao").
 */
export function listingMatchesSearch(row: ListingCardRow, query: string): boolean {
  const q = query.trim().toLowerCase().replace(/\s+/g, " ");
  if (!q) return true;

  const blob = buildListingSearchBlob(row);
  if (!blob) return false;

  if (blob.includes(q)) return true;

  const tokens = q.split(" ").filter((t) => t.length > 0 && !SEARCH_STOP_WORDS.has(t));
  if (tokens.length === 0) return blob.includes(q);

  return tokens.every((token) => blob.includes(token));
}

export function filterListingsBySearch(listings: ListingCardRow[], query: string): ListingCardRow[] {
  const q = query.trim();
  if (!q) return listings;
  return listings.filter((row) => listingMatchesSearch(row, q));
}

export function browseRouteForHeroTab(tab: string): string | null {
  switch (tab) {
    case "Sell":
      return LISTING_BROWSE_ROUTES.sale;
    case "Rent":
      return LISTING_BROWSE_ROUTES.rent;
    case "Just sold":
      return LISTING_BROWSE_ROUTES.justSold;
    default:
      return null;
  }
}
