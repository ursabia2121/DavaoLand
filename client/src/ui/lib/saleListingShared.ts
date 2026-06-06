import { phpUiUrl } from "./phpUiBase";

export const SALE_LISTING_DETAILS_ENDPOINT =
  "http://localhost/restate/client/src/ui/admin/AddClients/GetSaleListingDetails.php";

export const RENT_LISTING_DETAILS_ENDPOINT =
  "http://localhost/restate/client/src/ui/admin/AddClients/GetRentListingDetails.php";

export const PUBLIC_SALE_LISTINGS_ENDPOINT =
  "http://localhost/restate/client/src/ui/pages/home/PropertyListing/GetPublicSaleListings.php";

export const PUBLIC_RENT_LISTINGS_ENDPOINT =
  "http://localhost/restate/client/src/ui/pages/home/PropertyListing/GetPublicRentListings.php";

export const PUBLIC_JUST_SOLD_LISTINGS_ENDPOINT =
  "http://localhost/restate/client/src/ui/pages/home/PropertyListing/GetPublicJustSoldListings.php";

export const ADMIN_CONTACT_ENDPOINT =
  "http://localhost/restate/client/src/ui/pages/home/PropertyListing/GetAdminContact.php";

export const SUBMIT_INQUIRY_ENDPOINT =
  "http://localhost/restate/client/src/ui/pages/home/PropertyListing/SubmitPropertyInquiry.php";

export const SUBMIT_SALE_INQUIRY_ENDPOINT =
  "http://localhost/restate/client/src/ui/pages/home/PropertyListing/SubmitSalePropertyInquiry.php";

export const INQUIRY_BUYER_SESSION_ENDPOINT =
  "http://localhost/restate/client/src/ui/pages/home/PropertyListing/GetInquiryBuyerSession.php";

/** Card row shape for featured + public listing grids (sale or rent). */
export type ListingCardRow = {
  id?: string | number;
  OwnersEmail?: string;
  OwnersFName?: string | null;
  OwnersLName?: string | null;
  City?: string | null;
  Province?: string | null;
  ZipCode?: string | null;
  FullAddress?: string | null;
  Purok?: string | null;
  Baranggay?: string | null;
  LotSize?: string | number | null;
  LotSizeUnit?: string | null;
  LotPrice?: string | number | null;
  Bedroom?: string | number | null;
  Rooms?: string | number | null;
  CR?: string | number | null;
  PropertyType?: string | null;
  FeaturedImage: string | null;
  FeaturedListing?: string | number | null;
  GpsLocation?: string | null;
};

/** Modal / card key: numeric id when valid, else OwnersEmail. */
export function listingDetailsKeyFromRow(listing: ListingCardRow): string {
  const rawId = listing.id;
  const parsedId = typeof rawId === "number" ? rawId : Number.parseInt(String(rawId ?? "").trim(), 10);
  if (Number.isFinite(parsedId) && parsedId > 0) return String(parsedId);
  return (listing.OwnersEmail ?? "").trim();
}

export function getSaleListingDetailsEndpoint(): string {
  const fromEnv = import.meta.env.VITE_SALE_LISTING_DETAILS_URL as string | undefined;
  if (fromEnv?.trim()) return fromEnv.trim();
  if (import.meta.env.DEV) {
    return phpUiUrl("/admin/AddClients/GetSaleListingDetails.php");
  }
  return SALE_LISTING_DETAILS_ENDPOINT;
}

export function getRentListingDetailsEndpoint(): string {
  const fromEnv = import.meta.env.VITE_RENT_LISTING_DETAILS_URL as string | undefined;
  if (fromEnv?.trim()) return fromEnv.trim();
  if (import.meta.env.DEV) {
    return phpUiUrl("/admin/AddClients/GetRentListingDetails.php");
  }
  return RENT_LISTING_DETAILS_ENDPOINT;
}

export function getListingDetailsEndpoint(kind: "Sale" | "Rent"): string {
  return kind === "Rent" ? getRentListingDetailsEndpoint() : getSaleListingDetailsEndpoint();
}

export function getPublicSaleListingsEndpoint(): string {
  const fromEnv = import.meta.env.VITE_PUBLIC_SALE_LISTINGS_URL as string | undefined;
  if (fromEnv?.trim()) return fromEnv.trim();
  if (import.meta.env.DEV) {
    return phpUiUrl("/pages/home/PropertyListing/GetPublicSaleListings.php");
  }
  return PUBLIC_SALE_LISTINGS_ENDPOINT;
}

export function getPublicRentListingsEndpoint(): string {
  const fromEnv = import.meta.env.VITE_PUBLIC_RENT_LISTINGS_URL as string | undefined;
  if (fromEnv?.trim()) return fromEnv.trim();
  if (import.meta.env.DEV) {
    return phpUiUrl("/pages/home/PropertyListing/GetPublicRentListings.php");
  }
  return PUBLIC_RENT_LISTINGS_ENDPOINT;
}

export function getPublicJustSoldListingsEndpoint(): string {
  const fromEnv = import.meta.env.VITE_PUBLIC_JUST_SOLD_LISTINGS_URL as string | undefined;
  if (fromEnv?.trim()) return fromEnv.trim();
  if (import.meta.env.DEV) {
    return phpUiUrl("/pages/home/PropertyListing/GetPublicJustSoldListings.php");
  }
  return PUBLIC_JUST_SOLD_LISTINGS_ENDPOINT;
}

export function getAdminContactEndpoint(): string {
  if (import.meta.env.DEV) {
    return phpUiUrl("/pages/home/PropertyListing/GetAdminContact.php");
  }
  return ADMIN_CONTACT_ENDPOINT;
}

export function getSubmitInquiryEndpoint(): string {
  if (import.meta.env.DEV) {
    return phpUiUrl("/pages/home/PropertyListing/SubmitPropertyInquiry.php");
  }
  return SUBMIT_INQUIRY_ENDPOINT;
}

export function getSubmitSaleInquiryEndpoint(): string {
  if (import.meta.env.DEV) {
    return phpUiUrl("/pages/home/PropertyListing/SubmitSalePropertyInquiry.php");
  }
  return SUBMIT_SALE_INQUIRY_ENDPOINT;
}

export function getInquiryBuyerSessionEndpoint(): string {
  if (import.meta.env.DEV) {
    return phpUiUrl("/pages/home/PropertyListing/GetInquiryBuyerSession.php");
  }
  return INQUIRY_BUYER_SESSION_ENDPOINT;
}

export function getMailInquiriesEndpoint(): string {
  return import.meta.env.DEV ? phpUiUrl("/admin/GetMailInquiries.php") : phpUiUrl("/admin/GetMailInquiries.php");
}

export function getInquiryDetailEndpoint(): string {
  return phpUiUrl("/admin/GetInquiryDetail.php");
}

export function getPostInquiryReplyEndpoint(): string {
  return phpUiUrl("/admin/PostInquiryReply.php");
}

export type SaleListingDetails = {
  id?: string | number;
  OwnersFName?: string;
  OwnersLName?: string;
  OwnersContact?: string;
  OwnersEmail?: string;
  TypeClient?: string;
  Bedroom?: string | number | null;
  Rooms?: string | number | null;
  CR?: string | number | null;
  LotSize?: string | number | null;
  LotSizeUnit?: string | null;
  Baranggay?: string | null;
  City?: string | null;
  Purok?: string | null;
  Province?: string | null;
  ZipCode?: string | null;
  FullAddress?: string | null;
  GpsLocation?: string | null;
  LotPrice?: string | number | null;
  LotPapers?: string | null;
  Features1?: string | null;
  Features2?: string | null;
  Features3?: string | null;
  Features4?: string | null;
  Features5?: string | null;
  Features6?: string | null;
  Features7?: string | null;
  Features8?: string | null;
  FeaturedImage?: string | null;
  Gallery1?: string | null;
  Gallery2?: string | null;
  Gallery3?: string | null;
  Gallery4?: string | null;
  Gallery5?: string | null;
  Gallery6?: string | null;
  FeaturedListing?: string | number | null;
  PropertyType?: string | null;
  UserAccountId?: string | number | null;
  AvailableUnits?: string | number | null;
  MaxPerson?: string | number | null;
  Purpose?: string | null;
  CreatedOn?: string | null;
  LastActivity?: string | null;
  WhatsSpecial?: string | null;
};

export function imageUrlFromStoredSale(stored: string | null | undefined) {
  return imageUrlFromStoredListing(stored, "Sale");
}

/** Sale or rent listing image path (matches admin ClientsCRUDTable / upload folders). */
export function imageUrlFromStoredListing(stored: string | null | undefined, typeClient: "Sale" | "Rent") {
  const value = (stored ?? "").trim();
  if (!value) return "";
  if (value.startsWith("http://") || value.startsWith("https://")) return value;
  const folder = typeClient === "Sale" ? "SaleClientImages" : "RentClientImages";
  if (!value.includes("/") && !value.includes("\\")) {
    return `http://localhost/restate/client/src/ui/admin/AddClients/ClientImages/${folder}/${value}`;
  }
  const relative = value.replace(/^\/+/, "");
  return `http://localhost/restate/${relative}`;
}

export function formatSaleMoney(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return "—";
  const number = typeof value === "number" ? value : Number(String(value).replace(/,/g, ""));
  if (Number.isNaN(number)) return String(value);
  return new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", maximumFractionDigits: 0 }).format(number);
}

export function nonEmptySaleField(value: string | null | undefined) {
  const v = (value ?? "").trim();
  return v ? v : "";
}

/** e.g. "Digos City, Davao del Sur, 8002" — omits empty segments. */
export function joinCityProvinceZip(city?: string | null, province?: string | null, zipCode?: string | null): string {
  const parts = [nonEmptySaleField(city ?? ""), nonEmptySaleField(province ?? ""), nonEmptySaleField(zipCode ?? "")].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : "—";
}

function trimmedNumberOrString(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const s = String(value).trim();
  return s === "" ? "" : s;
}

/** Card line: "Apartment • 2 Rooms • 2 BR • 1 CR" (skips missing pieces). */
export function formatListingPropertyLine(options: {
  propertyType?: string | null;
  rooms?: string | number | null;
  bedroom?: string | number | null;
  cr?: string | number | null;
}): string {
  const pt = nonEmptySaleField(options.propertyType ?? "");
  const roomsStr = trimmedNumberOrString(options.rooms);
  const br = trimmedNumberOrString(options.bedroom);
  const cr = trimmedNumberOrString(options.cr);
  const parts: string[] = [];
  if (pt) parts.push(pt);
  if (roomsStr) {
    const n = Number(roomsStr);
    const label = Number.isFinite(n) && n === 1 ? "Room" : "Rooms";
    parts.push(`${roomsStr} ${label}`);
  }
  if (br) parts.push(`${br} BR`);
  if (cr) parts.push(`${cr} CR`);
  return parts.join(" • ") || "—";
}

/** Modal: "3 BR • 2 CR • Apartment" */
export function formatBrCrPropertyType(
  bedroom?: string | number | null,
  cr?: string | number | null,
  propertyType?: string | null
): string {
  const br = trimmedNumberOrString(bedroom);
  const c = trimmedNumberOrString(cr);
  const pt = nonEmptySaleField(propertyType ?? "");
  const parts: string[] = [];
  if (br) parts.push(`${br} BR`);
  if (c) parts.push(`${c} CR`);
  if (pt) parts.push(pt);
  return parts.join(" • ") || "—";
}

/** Comma-separated "lat,lng" as stored in `GpsLocation`. */
export type LatLngPair = readonly [number, number];

export function parseLatLngString(raw: string): LatLngPair | null {
  const m = raw.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return [lat, lng] as const;
}

/** Example: ₱ 2,500,000 */
export function formatLotPricePeso(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return "—";
  const number = typeof value === "number" ? value : Number(String(value).replace(/,/g, ""));
  if (Number.isNaN(number)) return String(value);
  const formatted = new Intl.NumberFormat("en-PH", { maximumFractionDigits: 0 }).format(number);
  return `₱ ${formatted}`;
}
