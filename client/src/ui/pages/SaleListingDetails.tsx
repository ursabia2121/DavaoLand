import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  SALE_LISTING_DETAILS_ENDPOINT,
  type SaleListingDetails,
  formatListingPropertyLine,
  formatSaleMoney,
  imageUrlFromStoredSale,
  joinCityProvinceZip,
  nonEmptySaleField
} from "../lib/saleListingShared";

export function SaleListingDetails() {
  const { key } = useParams<{ key: string }>();
  const [listing, setListing] = useState<SaleListingDetails | null>(null);
  const [activeImage, setActiveImage] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!key) return;
      setIsLoading(true);
      setError("");
      try {
        const res = await fetch(`${SALE_LISTING_DETAILS_ENDPOINT}?key=${encodeURIComponent(key)}`);
        const raw = await res.text();
        const data: { success?: boolean; message?: string; listing?: SaleListingDetails } = JSON.parse(raw);
        if (!res.ok || !data.success || !data.listing) {
          throw new Error(data.message ?? "Failed to load listing.");
        }
        if (cancelled) return;
        setListing(data.listing);
        const hero = imageUrlFromStoredSale(data.listing.FeaturedImage);
        setActiveImage(hero);
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Failed to load listing.");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [key]);

  const gallery = useMemo(() => {
    if (!listing) return [];
    const urls = [
      imageUrlFromStoredSale(listing.FeaturedImage),
      imageUrlFromStoredSale(listing.Gallery1),
      imageUrlFromStoredSale(listing.Gallery2),
      imageUrlFromStoredSale(listing.Gallery3),
      imageUrlFromStoredSale(listing.Gallery4),
      imageUrlFromStoredSale(listing.Gallery5),
      imageUrlFromStoredSale(listing.Gallery6)
    ].filter(Boolean);
    // Deduplicate while preserving order
    return Array.from(new Set(urls));
  }, [listing]);

  const title = useMemo(() => {
    if (!listing) return "For Sale";
    const name = `${listing.OwnersFName ?? ""} ${listing.OwnersLName ?? ""}`.trim();
    return name || "For Sale Listing";
  }, [listing]);

  const cityProvinceZip = useMemo(
    () => joinCityProvinceZip(listing?.City ?? "", listing?.Province ?? "", listing?.ZipCode ?? ""),
    [listing]
  );

  const propertyLayoutLine = useMemo(
    () =>
      listing
        ? formatListingPropertyLine({
            propertyType: listing.PropertyType,
            rooms: listing.Rooms,
            bedroom: listing.Bedroom,
            cr: listing.CR
          })
        : "—",
    [listing]
  );

  const fullAddress = useMemo(() => nonEmptySaleField(listing?.FullAddress ?? ""), [listing]);

  const features = useMemo(() => {
    if (!listing) return [];
    const raw = [
      listing.Features1,
      listing.Features2,
      listing.Features3,
      listing.Features4,
      listing.Features5,
      listing.Features6,
      listing.Features7,
      listing.Features8
    ];
    return raw.map((v) => (v ?? "").trim()).filter(Boolean);
  }, [listing]);

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Link to="/For-Sale" className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-slate-700 hover:text-slate-950">
            ← Back to search
          </Link>
          {listing?.FeaturedListing ? (
            <span className="w-fit rounded-full bg-[#0f4c81]/10 px-3 py-1 text-xs font-semibold text-[#0f4c81]">
              Featured #{listing.FeaturedListing}
            </span>
          ) : null}
        </div>

        {isLoading ? (
          <div className="mt-6">
            <div className="h-[320px] animate-pulse rounded-2xl bg-slate-100 sm:h-[420px]" />
          </div>
        ) : error ? (
          <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
        ) : !listing ? (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-600">Listing not found.</div>
        ) : (
          <div className="mt-6">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="relative">
                  {activeImage ? (
                    <img src={activeImage} alt={title} className="h-[320px] w-full object-cover sm:h-[420px]" />
                  ) : (
                    <div className="h-[320px] w-full bg-slate-100 sm:h-[420px]" />
                  )}
                  <div className="absolute left-4 top-4 flex items-center gap-2">
                    <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-slate-900 shadow">For Sale</span>
                  </div>
                </div>

                {gallery.length > 1 ? (
                  <div className="border-t border-slate-200 bg-white p-3">
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {gallery.map((src) => (
                        <button
                          key={src}
                          type="button"
                          onClick={() => setActiveImage(src)}
                          className={`shrink-0 overflow-hidden rounded-xl border transition ${
                            src === activeImage ? "border-[#3d2478]" : "border-slate-200 hover:border-slate-300"
                          }`}
                        >
                          <img src={src} alt="Gallery thumbnail" className="h-16 w-24 object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="mt-6">
                <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">{title}</h1>
                <p className="mt-1 text-sm font-semibold text-slate-600">{cityProvinceZip}</p>
                {fullAddress ? <p className="mt-2 text-sm text-slate-600">{fullAddress}</p> : null}

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="max-w-full rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold break-words text-slate-700">
                    {propertyLayoutLine}
                  </span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                    Lot: {listing.LotSize ?? "—"} {listing.LotSizeUnit ?? ""}
                  </span>
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <InfoCard label="Price" value={formatSaleMoney(listing.LotPrice)} />
                  <InfoCard label="Lot Papers" value={nonEmptySaleField(listing.LotPapers ?? "") || "—"} />
                </div>

                <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h2 className="text-lg font-semibold text-slate-900">Property details</h2>
                  <p className="mt-2 text-sm text-slate-600">
                    {features.length > 0
                      ? "Highlights and features from the listing:"
                      : "No extra details were provided yet. Contact the agent for more information."}
                  </p>
                  {features.length > 0 ? (
                    <ul className="mt-4 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
                      {features.map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <span className="mt-1 inline-block h-2 w-2 rounded-full bg-[#0f4c81]" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </div>
          </div>
        )}
      </div>
    </div>
  );
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold text-slate-600">{label}</p>
      <p className="mt-1 text-base font-semibold text-slate-900">{value}</p>
    </div>
  );
}

