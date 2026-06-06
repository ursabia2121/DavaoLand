import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ListingDetailsModal } from "../../../components/listings/ListingDetailsModal";
import { ListingBrowseMapLayout } from "../../../components/listings/ListingBrowseMapLayout";
import { PublicListingsBrowseGrid } from "../../../components/listings/PublicListingsBrowseGrid";
import { useListingBrowseSearch } from "../../../lib/useListingBrowseSearch";
import { getPublicJustSoldListingsEndpoint, type ListingCardRow } from "../../../lib/saleListingShared";

const toolbarInputWrap =
  "flex h-10 min-w-0 w-full items-center gap-2 rounded-full border border-slate-200 bg-white px-3 text-sm shadow-sm transition focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-600/15 sm:px-4 md:min-w-[min(100%,14rem)] md:flex-1 lg:max-w-2xl";
const toolbarPill =
  "inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 hover:shadow-md active:scale-[0.99]";

export function ForJustSold() {
  const [listings, setListings] = useState<ListingCardRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [detailsKey, setDetailsKey] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setIsLoading(true);
      setFetchError("");
      try {
        const res = await fetch(getPublicJustSoldListingsEndpoint());
        const raw = await res.text();
        let data: { success?: boolean; message?: string; listings?: ListingCardRow[] };
        try {
          data = JSON.parse(raw) as typeof data;
        } catch {
          throw new Error("Server returned invalid data. Check that Apache/PHP is running.");
        }
        if (!res.ok || !data.success || !data.listings) {
          throw new Error(data.message ?? "Failed to load just sold listings.");
        }
        if (!cancelled) setListings(data.listings);
      } catch (e) {
        if (!cancelled) {
          setFetchError(e instanceof Error ? e.message : "Failed to load listings.");
          setListings([]);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const { search, setSearch, filteredListings, applySearch } = useListingBrowseSearch(listings);
  const resultCount = listings.length;

  return (
    <div className="min-h-dvh bg-slate-50">
      <ListingDetailsModal
        listingKey={detailsKey}
        onClose={() => setDetailsKey(null)}
        listingClientType="Sale"
        bannerTitle="Just sold property"
      />

      <div className="sticky top-[57px] z-40 border-b border-emerald-200/80 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-3">
          <form
            className="flex w-full flex-col gap-2.5 md:flex-row md:flex-wrap md:items-center md:gap-2.5 lg:flex-nowrap"
            onSubmit={(e) => {
              e.preventDefault();
              applySearch();
            }}
          >
            <label className={toolbarInputWrap}>
              <span className="sr-only">Search by address, city, barangay, purok, ZIP, or owner name</span>
              <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-slate-500" aria-hidden="true">
                <path d="M10.5 18.5a8 8 0 1 1 0-16 8 8 0 0 1 0 16Z" fill="none" stroke="currentColor" strokeWidth="2" />
                <path d="M16.5 16.5 21 21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    applySearch();
                  }
                }}
                placeholder="City, barangay, purok, address, ZIP, owner name"
                className="h-8 min-w-0 flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none"
              />
            </label>
            <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap lg:justify-end">
              <button type="submit" className={toolbarPill} aria-label="Search just sold listings">
                <svg viewBox="0 0 24 24" className="size-4 shrink-0 text-slate-600" aria-hidden="true">
                  <path d="M10.5 18.5a8 8 0 1 1 0-16 8 8 0 0 1 0 16Z" fill="none" stroke="currentColor" strokeWidth="2" />
                  <path d="M16.5 16.5 21 21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                Search
              </button>
              <Link to="/For-Sale" className={toolbarPill}>
                Active for sale
              </Link>
            </div>
          </form>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-4">
        <ListingBrowseMapLayout
          accent="emerald"
          mapProps={{
            listings: filteredListings,
            listingClientType: "Sale",
            onViewDetails: setDetailsKey,
            totalCount: filteredListings.length,
            isLoading,
            resultNoun: "sold homes",
          }}
        >
          <section className="rounded-2xl border border-emerald-200/60 bg-white p-4 shadow-soft sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Recently closed</p>
                <h1 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">Just sold</h1>
                <p className="mt-1 text-sm text-slate-600">
                  {isLoading ? "Loading results…" : `${resultCount.toLocaleString()} sold ${resultCount === 1 ? "property" : "properties"}`}
                  {!isLoading && search.trim() ? ` (filtered: ${filteredListings.length})` : null}
                </p>
              </div>
            </div>

            <PublicListingsBrowseGrid
              listings={filteredListings}
              listingClientType="Sale"
              cardVariant="just-sold"
              isLoading={isLoading}
              error={fetchError}
              emptyMessage="No sold properties yet. When owners mark a sale listing as sold, it will appear here."
              onViewDetails={setDetailsKey}
            />
          </section>
        </ListingBrowseMapLayout>
      </div>
    </div>
  );
}
