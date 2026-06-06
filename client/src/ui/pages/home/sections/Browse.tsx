import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ListingDetailsModal } from "../../../components/listings/ListingDetailsModal";
import { PublicListingsBrowseGrid } from "../../../components/listings/PublicListingsBrowseGrid";
import { type ListingCardRow } from "../../../lib/saleListingShared";

const FEATURED_SALE_ENDPOINT = "http://localhost/restate/client/src/ui/admin/AddClients/GetFeaturedSaleListings.php";

export function Browse() {
  const [listings, setListings] = useState<ListingCardRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>("");
  const [detailsKey, setDetailsKey] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setError("");

      try {
        const res = await fetch(FEATURED_SALE_ENDPOINT);
        const raw = await res.text();
        let data: { success?: boolean; message?: string; listings?: ListingCardRow[] };
        try {
          data = JSON.parse(raw) as typeof data;
        } catch {
          throw new Error("Featured listings server returned invalid data. Check that Apache/PHP is running.");
        }
        if (!res.ok || !data.success || !data.listings) {
          throw new Error(data.message ?? "Failed to fetch featured sale listings.");
        }
        if (!cancelled) setListings(data.listings);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Failed to load featured sale listings.");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const sorted = useMemo(() => {
    return [...listings].sort((a, b) => Number(a.FeaturedListing) - Number(b.FeaturedListing)).slice(0, 8);
  }, [listings]);

  return (
    <section className="bg-white" aria-labelledby="browse-sale-heading">
      <ListingDetailsModal listingKey={detailsKey} onClose={() => setDetailsKey(null)} listingClientType="Sale" />
      <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-600">Explore available properties</p>
            <h2 id="browse-sale-heading" className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">
              Browse Properties for Sale
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Explore available house and lot units, residential lots, commercial buildings, farm lots, and beach
              properties through our verified listings across Davao del Sur.
            </p>
          </div>
          <Link
            to="/For-Sale"
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            Browse all properties for sale
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        <PublicListingsBrowseGrid
          listings={sorted}
          listingClientType="Sale"
          isLoading={isLoading}
          error={error}
          emptyMessage="No featured sale listings yet. Assign `FeaturedListing` values (1–8) in the admin panel to populate this section."
          onViewDetails={setDetailsKey}
          gridClassName="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          skeletonCount={8}
        />
      </div>
    </section>
  );
}
