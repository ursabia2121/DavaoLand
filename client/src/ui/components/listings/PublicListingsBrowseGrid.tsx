import {
  formatListingPropertyLine,
  formatSaleMoney,
  imageUrlFromStoredListing,
  joinCityProvinceZip,
  listingDetailsKeyFromRow,
  nonEmptySaleField,
  type ListingCardRow
} from "../../lib/saleListingShared";

export type PublicListingsBrowseGridProps = {
  listings: ListingCardRow[];
  listingClientType: "Sale" | "Rent";
  isLoading: boolean;
  error: string;
  emptyMessage: string;
  onViewDetails: (key: string) => void;
  /** Tailwind grid classes for the listing cards (default suits For Sale / Rent results). */
  gridClassName?: string;
  /** Number of skeleton cards while loading. */
  skeletonCount?: number;
  /** Visual treatment for recently sold sale listings. */
  cardVariant?: "default" | "just-sold";
};

function formatMoney(value: string | number | null | undefined) {
  return formatSaleMoney(value);
}

export function PublicListingsBrowseGrid({
  listings,
  listingClientType,
  isLoading,
  error,
  emptyMessage,
  onViewDetails,
  gridClassName = "grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-4",
  skeletonCount = 6,
  cardVariant = "default",
}: PublicListingsBrowseGridProps) {
  const isJustSold = cardVariant === "just-sold";
  const kindLabel = isJustSold ? "Just Sold" : listingClientType === "Rent" ? "For Rent" : "For Sale";
  const featuredBadgeClass =
    listingClientType === "Rent" ? "bg-brand-800/95 ring-white/10" : "bg-brand-900/95 ring-white/10";

  return (
    <div className={gridClassName}>
      {isLoading ? (
        Array.from({ length: skeletonCount }).map((_, idx) => (
          <div key={idx} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="h-44 w-full animate-pulse bg-slate-100 sm:h-48" />
            <div className="space-y-2 p-3 sm:p-3.5">
              <div className="h-3 w-2/3 animate-pulse rounded bg-slate-100" />
              <div className="h-2.5 w-1/2 animate-pulse rounded bg-slate-100" />
              <div className="h-6 w-full animate-pulse rounded-lg bg-slate-100" />
            </div>
          </div>
        ))
      ) : error ? (
        <div className="col-span-full rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
      ) : listings.length === 0 ? (
        <div className="col-span-full rounded-2xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-600">{emptyMessage}</div>
      ) : (
        listings.map((listing) => {
          const title = `${listing.OwnersFName ?? ""} ${listing.OwnersLName ?? ""}`.trim() || "Property";
          const cityLine = joinCityProvinceZip(listing.City ?? "", listing.Province ?? "", listing.ZipCode ?? "");
          const propertyTypeLabel = nonEmptySaleField(listing.PropertyType ?? "") || "—";
          const layoutWithoutType = formatListingPropertyLine({
            propertyType: "",
            rooms: listing.Rooms,
            bedroom: listing.Bedroom,
            cr: listing.CR
          });
          const rank = Number(listing.FeaturedListing ?? 0);
          const showFeatured = Number.isFinite(rank) && rank >= 1 && rank <= 8;
          const imageUrl = imageUrlFromStoredListing(listing.FeaturedImage, listingClientType);
          const key = listingDetailsKeyFromRow(listing);

          function openDetails() {
            if (!key) return;
            onViewDetails(key);
          }

          return (
            <article
              key={`${listing.id ?? "x"}-${listing.OwnersEmail ?? ""}-${rank}`}
              className={[
                "listing-card group flex flex-col overflow-hidden rounded-2xl border bg-white shadow-[0_8px_30px_-8px_rgba(15,23,42,0.12)] ring-1 transition duration-300 hover:-translate-y-1",
                isJustSold
                  ? "border-emerald-200/90 ring-emerald-100 hover:shadow-[0_16px_40px_-12px_rgba(5,150,105,0.2)]"
                  : "border-slate-200/90 ring-slate-100 hover:shadow-[0_16px_40px_-12px_rgba(15,23,42,0.18)]",
              ].join(" ")}
            >
              <button
                type="button"
                onClick={openDetails}
                disabled={!key}
                className={[
                  "relative block w-full overflow-hidden rounded-t-2xl text-left transition",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700",
                  key ? "cursor-pointer" : "cursor-not-allowed",
                ].join(" ")}
                aria-label={key ? `View details for ${title}` : "Listing unavailable"}
              >
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt=""
                    className={[
                      "aspect-[4/3] w-full min-h-[11rem] max-h-[14rem] object-cover object-center transition duration-500 ease-out will-change-transform sm:min-h-[12rem] sm:max-h-[15rem]",
                      isJustSold ? "opacity-90 saturate-[0.9] group-hover:scale-[1.03]" : "group-hover:scale-[1.06]",
                    ].join(" ")}
                    loading="lazy"
                  />
                ) : (
                  <div className="aspect-[4/3] min-h-[11rem] w-full bg-[linear-gradient(145deg,#f1f5f9,#e2e8f0)] sm:min-h-[12rem]" />
                )}

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />

                {isJustSold ? (
                  <div className="pointer-events-none absolute right-0 top-0 z-10 h-20 w-20 overflow-hidden" aria-hidden>
                    <span className="absolute right-[-2.5rem] top-[1.1rem] block w-32 rotate-45 bg-emerald-600 py-1 text-center text-[9px] font-extrabold uppercase tracking-[0.18em] text-white shadow-md">
                      Sold
                    </span>
                  </div>
                ) : null}

                <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-wrap items-center gap-1.5 sm:left-3 sm:top-3">
                  <span
                    className={[
                      "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide shadow-sm ring-1 ring-black/5 sm:text-[11px]",
                      isJustSold ? "bg-emerald-600 text-white" : "bg-white/95 text-slate-800",
                    ].join(" ")}
                  >
                    {kindLabel}
                  </span>
                  {isJustSold ? (
                    <span className="rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-800 shadow-sm ring-1 ring-emerald-200 sm:text-[11px]">
                      SOLD
                    </span>
                  ) : null}
                  {!isJustSold && showFeatured ? (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold text-white shadow-sm ring-1 sm:text-[11px] ${featuredBadgeClass}`}
                    >
                      Featured #{rank}
                    </span>
                  ) : null}
                </div>

                <div className="pointer-events-none absolute inset-x-0 bottom-0 p-2.5 sm:p-3.5">
                  <div className="flex items-end justify-between gap-2 sm:gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-xs font-bold leading-tight !text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)] sm:text-sm">
                        {title}
                      </h3>
                      <p
                        className="mt-0.5 line-clamp-2 text-[10px] font-medium leading-snug text-white/90 drop-shadow-sm sm:text-[11px]"
                        title={cityLine}
                      >
                        {cityLine}
                      </p>
                    </div>
                    <div className="shrink-0 rounded-lg bg-white/95 px-2 py-1 text-[10px] font-bold tabular-nums text-slate-900 shadow-md ring-1 ring-black/5 backdrop-blur-sm sm:px-2.5 sm:py-1.5 sm:text-[11px]">
                      {formatMoney(listing.LotPrice)}
                    </div>
                  </div>
                </div>
              </button>

              <div className="flex flex-1 flex-col gap-2 p-3 sm:gap-2.5 sm:p-3.5">
                <div className="rounded-lg border border-slate-100 bg-gradient-to-b from-slate-50/90 to-white px-2.5 py-2 shadow-sm sm:rounded-xl sm:px-3 sm:py-2.5">
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-500 sm:text-[10px]">Details</p>
                  <p className="mt-0.5 text-[11px] font-medium leading-snug text-slate-700 sm:text-xs">{layoutWithoutType}</p>
                </div>
                <div className="rounded-lg border border-slate-100 bg-gradient-to-b from-slate-50/90 to-white px-2.5 py-2 shadow-sm sm:rounded-xl sm:px-3 sm:py-2.5">
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-500 sm:text-[10px]">Property type</p>
                  <p className="mt-0.5 text-[11px] font-semibold leading-snug text-slate-900 sm:text-xs">{propertyTypeLabel}</p>
                </div>

                <div className="mt-auto flex items-end justify-between gap-2 border-t border-slate-100 pt-2 sm:pt-2.5">
                  <span className="text-[9px] font-medium text-slate-400 sm:text-[10px]">
                    {showFeatured ? `Featured #${rank}` : listing.id != null ? `Ref #${listing.id}` : "Listing"}
                  </span>
                  <button
                    type="button"
                    onClick={openDetails}
                    disabled={!key}
                    className="rounded-md bg-brand-900 px-2.5 py-1 text-[10px] font-semibold text-white shadow-sm transition hover:bg-brand-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:rounded-lg sm:px-3 sm:py-1.5 sm:text-[11px]"
                  >
                    View details
                  </button>
                </div>
              </div>
            </article>
          );
        })
      )}
    </div>
  );
}
