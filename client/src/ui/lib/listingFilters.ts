import { filterListingsBySearch } from "./listingSearch";
import type { ListingCardRow } from "./saleListingShared";

export type MinCountFilter = number | null;

export type ListingFilterState = {
  priceMin: number;
  priceMax: number;
  minBedrooms: MinCountFilter;
  minBathrooms: MinCountFilter;
  propertyTypes: Set<string>;
};

export const SALE_PRICE_MIN = 50_000;
export const SALE_PRICE_MAX = 50_000_000;
export const RENT_MONTHLY_MIN = 1_000;
export const RENT_MONTHLY_MAX = 50_000;

export const SALE_PROPERTY_TYPES = [
  "Apartment",
  "Condominium",
  "House and Lot",
  "Lot Only",
  "Boarding House",
] as const;

export const RENT_PROPERTY_TYPES = [
  "Apartment",
  "Condominium",
  "House and Lot",
  "Lot Only",
  "Boarding House",
  "House",
  "Lot/Land",
] as const;

const PROPERTY_TYPE_ALIASES: Record<string, string[]> = {
  Apartment: ["apartment", "apartments", "apt"],
  Condominium: ["condominium", "condo", "condos", "co-op", "co op", "condos/co-ops", "condos co ops"],
  "House and Lot": ["house and lot", "house & lot", "house lot", "houses", "house"],
  "Lot Only": ["lot only", "lot/land", "lots/land", "lot land", "land", "lot"],
  "Boarding House": ["boarding house", "boarding", "boardinghouse"],
  House: ["house", "houses"],
  "Lot/Land": ["lot/land", "lots/land", "lot land", "land"],
};

function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ").replace(/&/g, "and");
}

export function parseLotPrice(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(String(value).replace(/,/g, "").trim());
  return Number.isFinite(n) ? n : null;
}

export function parseCount(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(String(value).trim());
  return Number.isFinite(n) ? n : null;
}

function propertyTypeMatchesSelection(dbType: string | null | undefined, selected: Set<string>): boolean {
  if (selected.size === 0) return true;
  const dbNorm = normalizeText(dbType ?? "");
  if (!dbNorm) return false;

  for (const label of selected) {
    const aliases = PROPERTY_TYPE_ALIASES[label] ?? [normalizeText(label)];
    if (aliases.some((a) => dbNorm === a || dbNorm.includes(a) || a.includes(dbNorm))) {
      return true;
    }
  }
  return false;
}

function matchesMinCount(value: string | number | null | undefined, min: MinCountFilter): boolean {
  if (min === null) return true;
  const n = parseCount(value);
  if (n === null) return false;
  return n >= min;
}

function matchesPrice(row: ListingCardRow, min: number, max: number): boolean {
  const price = parseLotPrice(row.LotPrice);
  if (price === null) return false;
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  return price >= lo && price <= hi;
}

export function applyListingFilters(
  listings: ListingCardRow[],
  searchQuery: string,
  filters: ListingFilterState,
): ListingCardRow[] {
  let rows = filterListingsBySearch(listings, searchQuery);
  rows = rows.filter((row) => matchesPrice(row, filters.priceMin, filters.priceMax));
  rows = rows.filter((row) => matchesMinCount(row.Bedroom, filters.minBedrooms));
  rows = rows.filter((row) => matchesMinCount(row.CR, filters.minBathrooms));
  rows = rows.filter((row) => propertyTypeMatchesSelection(row.PropertyType, filters.propertyTypes));
  return rows;
}

export function countActiveFilters(filters: ListingFilterState, defaults: { priceMin: number; priceMax: number }): number {
  let n = 0;
  if (filters.priceMin > defaults.priceMin || filters.priceMax < defaults.priceMax) n += 1;
  if (filters.minBedrooms !== null) n += 1;
  if (filters.minBathrooms !== null) n += 1;
  if (filters.propertyTypes.size > 0) n += 1;
  return n;
}

export function formatPesoShort(value: number): string {
  if (value >= 1_000_000) {
    const m = value / 1_000_000;
    return m % 1 === 0 ? `₱${m}M` : `₱${m.toFixed(1)}M`;
  }
  if (value >= 1_000) {
    const k = value / 1_000;
    return k % 1 === 0 ? `₱${k}k` : `₱${k.toFixed(0)}k`;
  }
  return `₱${value.toLocaleString("en-PH")}`;
}
