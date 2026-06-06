import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { phpUiUrl } from "../../../lib/phpUiBase";
import { formatLotPricePeso, imageUrlFromStoredListing, nonEmptySaleField, type SaleListingDetails } from "../../../lib/saleListingShared";
import { StaticPropertyMap } from "./PropertyLocationMap";

const DETAIL_BASE = phpUiUrl("/pages/home/PropertyListing/GetMyListingDetails.php");

export function MyListingDetail() {
  const { type, id } = useParams<{ type: string; id: string }>();
  const listingType = type === "Rent" ? "Rent" : "Sale";
  const [listing, setListing] = useState<SaleListingDetails | null>(null);
  const [activeImage, setActiveImage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!id) return;
      setIsLoading(true);
      setError("");
      try {
        const url = `${DETAIL_BASE}?id=${encodeURIComponent(id)}&type=${encodeURIComponent(listingType)}`;
        const res = await fetch(url, { credentials: "include" });
        const raw = await res.text();
        const data = JSON.parse(raw) as { success?: boolean; message?: string; listing?: SaleListingDetails };
        if (!res.ok || !data.success || !data.listing) {
          throw new Error(data.message ?? "Failed to load listing.");
        }
        if (cancelled) return;
        setListing(data.listing);
        setActiveImage(imageUrlFromStoredListing(data.listing.FeaturedImage, listingType));
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load.");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [id, listingType]);

  const gallery = useMemo(() => {
    if (!listing) return [];
    const urls = [
      imageUrlFromStoredListing(listing.FeaturedImage, listingType),
      imageUrlFromStoredListing(listing.Gallery1, listingType),
      imageUrlFromStoredListing(listing.Gallery2, listingType),
      imageUrlFromStoredListing(listing.Gallery3, listingType),
      imageUrlFromStoredListing(listing.Gallery4, listingType),
      imageUrlFromStoredListing(listing.Gallery5, listingType),
      imageUrlFromStoredListing(listing.Gallery6, listingType),
    ].filter(Boolean);
    return Array.from(new Set(urls));
  }, [listing, listingType]);

  const features = useMemo(() => {
    if (!listing) return [];
    return [listing.Features1, listing.Features2, listing.Features3, listing.Features4, listing.Features5, listing.Features6, listing.Features7, listing.Features8]
      .map((f) => nonEmptySaleField(f ?? ""))
      .filter(Boolean);
  }, [listing]);

  if (isLoading) {
    return (
      <main className="min-h-dvh bg-slate-50 px-4 py-12">
        <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">Loading…</div>
      </main>
    );
  }

  if (error || !listing) {
    return (
      <main className="min-h-dvh bg-slate-50 px-4 py-12">
        <div className="mx-auto max-w-4xl rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
          {error || "Listing not found."}
          <div className="mt-4">
            <Link to="/property-listings" className="font-semibold text-red-800 underline">
              Back to my listings
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const title = nonEmptySaleField(listing.PropertyType ?? "") || (listingType === "Rent" ? "Rental property" : "Property for sale");
  const address = nonEmptySaleField(listing.FullAddress ?? "");
  const cityLine = [nonEmptySaleField(listing.Baranggay ?? ""), nonEmptySaleField(listing.City ?? ""), nonEmptySaleField(listing.Province ?? "")]
    .filter(Boolean)
    .join(", ");

  return (
    <main className="min-h-dvh bg-slate-50">
      <div className="mx-auto max-w-5xl px-4 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link to="/property-listings" className="text-sm font-semibold text-red-700 hover:underline">
            ← My listings
          </Link>
          <Link
            to={`/user/listing/edit/${listingType}/${id}`}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Edit listing
          </Link>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
          <div className="grid gap-0 lg:grid-cols-2">
            <div className="bg-slate-100">
              <div className="aspect-[4/3] w-full overflow-hidden">
                {activeImage ? (
                  <img src={activeImage} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-slate-400">No photo</div>
                )}
              </div>
              {gallery.length > 1 ? (
                <div className="flex gap-2 overflow-x-auto p-3">
                  {gallery.map((url) => (
                    <button
                      key={url}
                      type="button"
                      onClick={() => setActiveImage(url)}
                      className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition ${activeImage === url ? "border-red-700" : "border-transparent opacity-80 hover:opacity-100"}`}
                    >
                      <img src={url} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="flex flex-col gap-4 p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide text-white ${listingType === "Rent" ? "bg-violet-700" : "bg-red-700"}`}
                >
                  {listingType}
                </span>
                {listing.FeaturedListing !== undefined && listing.FeaturedListing !== null && String(listing.FeaturedListing) !== "0" ? (
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">Featured</span>
                ) : null}
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
              <p className="text-2xl font-bold text-slate-900">{formatLotPricePeso(listing.LotPrice)}</p>
              {address ? <p className="text-slate-700">{address}</p> : null}
              {cityLine ? <p className="text-sm text-slate-600">{cityLine}</p> : null}
              <div className="flex flex-wrap gap-3 text-sm text-slate-600">
                {listing.Bedroom !== undefined && listing.Bedroom !== null && `${listing.Bedroom}`.trim() !== "" ? (
                  <span className="rounded-lg bg-slate-100 px-3 py-1">{listing.Bedroom} bed</span>
                ) : null}
                {listing.CR !== undefined && listing.CR !== null && `${listing.CR}`.trim() !== "" ? (
                  <span className="rounded-lg bg-slate-100 px-3 py-1">{listing.CR} bath</span>
                ) : null}
                {listing.LotSize !== undefined && listing.LotSize !== null && `${listing.LotSize}`.trim() !== "" ? (
                  <span className="rounded-lg bg-slate-100 px-3 py-1">
                    {listing.LotSize}
                    {listing.LotSizeUnit ? ` ${listing.LotSizeUnit}` : ""}
                  </span>
                ) : null}
              </div>
              {listingType === "Rent" ? (
                <div className="flex flex-wrap gap-3 text-sm text-slate-600">
                  {listing.AvailableUnits !== undefined && listing.AvailableUnits !== null && `${listing.AvailableUnits}`.trim() !== "" ? (
                    <span className="rounded-lg bg-violet-100 px-3 py-1 text-violet-950">Available units: {String(listing.AvailableUnits)}</span>
                  ) : null}
                  {listing.MaxPerson !== undefined && listing.MaxPerson !== null && `${listing.MaxPerson}`.trim() !== "" ? (
                    <span className="rounded-lg bg-violet-100 px-3 py-1 text-violet-950">Max persons: {String(listing.MaxPerson)}</span>
                  ) : null}
                </div>
              ) : null}
              {listingType === "Rent" && nonEmptySaleField(listing.Purpose ?? "") ? (
                <p className="text-sm text-slate-700">
                  <span className="font-semibold text-slate-900">Purpose: </span>
                  {nonEmptySaleField(listing.Purpose ?? "")}
                </p>
              ) : null}
              {listing.LastActivity ? (
                <p className="text-xs text-slate-500">Last activity: {String(listing.LastActivity)}</p>
              ) : null}
              {features.length > 0 ? (
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Highlights</h2>
                  <ul className="mt-2 list-inside list-disc text-sm text-slate-700">
                    {features.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </div>
          {nonEmptySaleField(listing.GpsLocation ?? "") ? (
            <div className="border-t border-slate-200 px-6 py-5 sm:px-8 sm:py-6">
              <StaticPropertyMap value={String(listing.GpsLocation)} />
            </div>
          ) : null}
        </div>
      </div>
    </main>
  );
}
