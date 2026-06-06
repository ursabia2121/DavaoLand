import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  formatBrCrPropertyType,
  formatLotPricePeso,
  formatSaleMoney,
  getListingDetailsEndpoint,
  imageUrlFromStoredListing,
  joinCityProvinceZip,
  nonEmptySaleField,
  type SaleListingDetails,
} from "../../lib/saleListingShared";
import { PropertyLocationMap } from "../../pages/home/PropertyListing/PropertyLocationMap";
import { InquiryOverlayModal } from "./InquiryOverlayModal";
import { SaleListingInquiryPanel } from "./SaleListingInquiryPanel";

type DetailTab = "units" | "overview" | "facts" | "neighborhood" | "cost";

function parseListingDetailsJson(raw: string): { success?: boolean; message?: string; listing?: SaleListingDetails } | null {
  try {
    const v = JSON.parse(raw) as unknown;
    if (v === null || typeof v !== "object") return null;
    return v as { success?: boolean; message?: string; listing?: SaleListingDetails };
  } catch {
    return null;
  }
}

function formatMoney(value: string | number | null | undefined) {
  return formatSaleMoney(value);
}

function LabeledInput({ label, placeholder, type = "text" }: { label: string; placeholder?: string; type?: string }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
      <input
        type={type}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-900"
      />
    </div>
  );
}

function DetailStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-2.5 sm:rounded-xl sm:p-3">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">{label}</p>
      <p className="mt-0.5 break-words text-xs font-semibold leading-snug text-slate-900 sm:text-sm">{value || "—"}</p>
    </div>
  );
}

export type ListingDetailsModalProps = {
  listingKey: string | null;
  onClose: () => void;
  listingClientType: "Sale" | "Rent";
  /** Center title in modal header (Browse default). */
  bannerTitle?: string;
};

export function ListingDetailsModal({
  listingKey,
  onClose,
  listingClientType,
  bannerTitle = "Featured listing"
}: ListingDetailsModalProps) {
  const [listing, setListing] = useState<SaleListingDetails | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [animIn, setAnimIn] = useState(false);
  const [detailTab, setDetailTab] = useState<DetailTab>("overview");
  const [activeGalleryImage, setActiveGalleryImage] = useState<string | null>(null);
  const [galleryLightboxEntered, setGalleryLightboxEntered] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);

  const requestClose = useCallback(() => {
    setAnimIn(false);
    window.setTimeout(() => onClose(), 280);
  }, [onClose]);

  const closeGalleryLightbox = useCallback(() => {
    setActiveGalleryImage(null);
  }, []);

  useEffect(() => {
    if (!listingKey) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [listingKey]);

  useEffect(() => {
    if (!listingKey) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (activeGalleryImage) {
          setActiveGalleryImage(null);
          return;
        }
        requestClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [listingKey, requestClose, activeGalleryImage]);

  useEffect(() => {
    if (!activeGalleryImage) {
      setGalleryLightboxEntered(false);
      return;
    }
    setGalleryLightboxEntered(false);
    const id = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setGalleryLightboxEntered(true));
    });
    return () => window.cancelAnimationFrame(id);
  }, [activeGalleryImage]);

  useEffect(() => {
    if (!listingKey) {
      setAnimIn(false);
      return;
    }
    setDetailTab("overview");
    setActiveGalleryImage(null);
    setInquiryOpen(false);
    setAnimIn(false);
    const id = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setAnimIn(true));
    });
    return () => window.cancelAnimationFrame(id);
  }, [listingKey]);

  useEffect(() => {
    if (!listingKey) {
      setListing(null);
      setError("");
      setInquiryOpen(false);
      return;
    }

    let cancelled = false;
    async function load() {
      setIsLoading(true);
      setError("");
      try {
        const endpoint = getListingDetailsEndpoint(listingClientType);
        const res = await fetch(`${endpoint}?key=${encodeURIComponent(listingKey)}`);
        const raw = await res.text();
        const data = parseListingDetailsJson(raw);
        if (!data) throw new Error("Unexpected response from server. Please try again.");
        if (!res.ok || !data.success || !data.listing) {
          throw new Error(data.message ?? "Failed to load listing.");
        }
        if (!cancelled) setListing(data.listing);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Failed to load listing.");
          setListing(null);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [listingKey, listingClientType]);

  const ownerDisplay = useMemo(() => {
    if (!listing) return "Property details";
    const a = nonEmptySaleField(listing.OwnersFName ?? "");
    const b = nonEmptySaleField(listing.OwnersLName ?? "");
    const name = `${a} ${b}`.trim();
    return name || nonEmptySaleField(listing.FullAddress ?? "") || "Property details";
  }, [listing]);

  const cityProvinceZip = useMemo(
    () => joinCityProvinceZip(listing?.City ?? "", listing?.Province ?? "", listing?.ZipCode ?? ""),
    [listing]
  );

  const featuredSrc = useMemo(
    () => (listing ? imageUrlFromStoredListing(listing.FeaturedImage, listingClientType) : ""),
    [listing, listingClientType]
  );

  const gallerySlots = useMemo(() => {
    if (!listing) return [];
    return ([1, 2, 3, 4, 5, 6] as const).map((n) => {
      const k = `Gallery${n}` as keyof SaleListingDetails;
      const raw = listing[k];
      const url =
        typeof raw === "string" || raw === null || raw === undefined
          ? imageUrlFromStoredListing(raw as string | null, listingClientType)
          : "";
      return { n, url };
    });
  }, [listing, listingClientType]);

  const allFeatures = useMemo(() => {
    if (!listing) return [];
    return [
      listing.Features1,
      listing.Features2,
      listing.Features3,
      listing.Features4,
      listing.Features5,
      listing.Features6,
      listing.Features7,
      listing.Features8
    ]
      .map((v) => (v ?? "").trim())
      .filter(Boolean);
  }, [listing]);

  const priceLabel = listingClientType === "Rent" ? "Monthly rent" : "Asking price";
  const isSaleListing = listingClientType === "Sale";
  const rentOwnerEmail = listing?.OwnersEmail?.trim() ?? "";
  const rentOwnerPhone = listing?.OwnersContact?.trim() ?? "";

  if (!listingKey) return null;

  return createPortal(
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="browse-listing-modal-title"
        className={`fixed inset-0 z-[90] flex items-end justify-center bg-slate-950/60 p-0 transition-opacity duration-300 ease-out sm:items-center sm:p-4 md:p-6 ${
          animIn ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={() => {
          if (activeGalleryImage) return;
          requestClose();
        }}
      >
        <div
          className={`relative z-[1] flex max-h-[min(100dvh,100%)] w-full max-w-6xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-[0_25px_80px_-12px_rgba(0,0,0,0.35)] sm:max-h-[92vh] sm:rounded-2xl ${
            animIn ? "translate-y-0 scale-100 opacity-100" : "translate-y-8 scale-[0.98] opacity-0 sm:translate-y-6 sm:scale-[0.97]"
          } transition-all duration-300 ease-out`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
            <button
              type="button"
              onClick={requestClose}
              className="min-w-0 truncate text-left text-xs font-medium text-slate-700 hover:text-slate-900 sm:text-sm"
            >
              ← Back
            </button>
            <div id="browse-listing-modal-title" className="truncate text-center text-xs font-semibold text-brand-900 sm:text-sm">
              {bannerTitle}
            </div>
            <button
              type="button"
              onClick={requestClose}
              aria-label="Close property details"
              className="flex size-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50"
            >
              <span className="text-2xl leading-none">×</span>
            </button>
          </div>

          <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="min-h-0 overflow-y-auto overscroll-contain">
              {isLoading ? (
                <div className="space-y-4 p-4 sm:p-6">
                  <div className="h-52 animate-pulse rounded-2xl bg-slate-100 sm:h-72" />
                  <div className="h-40 animate-pulse rounded-2xl bg-slate-100" />
                </div>
              ) : error ? (
                <div className="p-6">
                  <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
                </div>
              ) : !listing ? (
                <div className="p-6 text-sm text-slate-600">Listing not found.</div>
              ) : (
                <>
                  {featuredSrc ? (
                    <img
                      src={featuredSrc}
                      alt={ownerDisplay}
                      className="max-h-[40vh] w-full object-cover object-center sm:max-h-none sm:h-72"
                    />
                  ) : (
                    <div className="flex h-52 items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-sm text-slate-500 sm:h-72">
                      No featured image
                    </div>
                  )}

                  <div className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6 sm:py-4">
                    <h2 className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">{ownerDisplay}</h2>
                    <p className="mt-1 text-sm text-slate-600">{cityProvinceZip}</p>
                    <p className="mt-1.5 text-base font-semibold text-slate-900 sm:text-lg">{formatMoney(listing.LotPrice)}</p>
                    {nonEmptySaleField(listing.FullAddress ?? "") ? (
                      <p className="mt-1.5 text-xs font-medium text-slate-700 sm:text-sm">{listing.FullAddress}</p>
                    ) : null}
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:mt-4 sm:grid-cols-2">
                      <DetailStat
                        label="Lot size"
                        value={[listing.LotSize, listing.LotSizeUnit].filter(Boolean).join(" ").trim() || "—"}
                      />
                      <DetailStat
                        label="Property layout"
                        value={formatBrCrPropertyType(listing.Bedroom, listing.CR, listing.PropertyType)}
                      />
                    </div>
                  </div>

                  <div className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6">
                    <div className="flex gap-1 overflow-x-auto py-1.5 text-xs sm:py-2 sm:text-sm [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      {(
                        [
                          ["overview", "Overview"],
                          ["units", "Photos"],
                          ["facts", "Features"],
                          ["neighborhood", "Location"],
                          ["cost", "Price"]
                        ] as const
                      ).map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setDetailTab(key)}
                          className={[
                            "shrink-0 whitespace-nowrap border-b-2 px-2.5 py-1.5 font-semibold transition-colors sm:px-3 sm:py-2",
                            detailTab === key ? "border-brand-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800"
                          ].join(" ")}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-5 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-5">
                    {detailTab === "overview" ? (
                      <section className="space-y-4">
                        <div>
                          <h3 className="text-base font-semibold text-slate-900 sm:text-lg">About this property</h3>
                          {nonEmptySaleField(listing.WhatsSpecial ?? "") ? (
                            <div className="mt-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-700 ring-1 ring-slate-200/80 sm:mt-3 sm:p-4">
                              {nonEmptySaleField(listing.WhatsSpecial ?? "")}
                            </div>
                          ) : (
                            <p className="mt-2 text-xs text-slate-600 sm:mt-3 sm:text-sm">
                              Contact the owner using the details on the right for more information about this listing.
                            </p>
                          )}
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <DetailStat label="Lot papers" value={nonEmptySaleField(listing.LotPapers ?? "")} />
                          <DetailStat label="Barangay" value={nonEmptySaleField(listing.Baranggay ?? "")} />
                          <DetailStat label="Listing ref." value={listing.id != null ? String(listing.id) : "—"} />
                          <DetailStat
                            label="Last updated"
                            value={nonEmptySaleField(listing.LastActivity ?? listing.CreatedOn ?? "")}
                          />
                          {listingClientType === "Rent" ? (
                            <>
                              {listing.Purpose != null && nonEmptySaleField(String(listing.Purpose)) ? (
                                <DetailStat label="Purpose" value={nonEmptySaleField(String(listing.Purpose))} />
                              ) : null}
                              {listing.MaxPerson != null && String(listing.MaxPerson).trim() !== "" ? (
                                <DetailStat label="Max persons" value={String(listing.MaxPerson)} />
                              ) : null}
                              {listing.AvailableUnits != null && String(listing.AvailableUnits).trim() !== "" ? (
                                <DetailStat label="Available units" value={String(listing.AvailableUnits)} />
                              ) : null}
                            </>
                          ) : null}
                        </div>
                      </section>
                    ) : null}

                    {detailTab === "units" ? (
                      <section>
                        <h3 className="text-base font-semibold text-slate-900 sm:text-lg">Photo gallery</h3>
                        <p className="mt-1 text-sm text-slate-600">Tap an image to enlarge.</p>
                        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                          {gallerySlots.map(({ n, url }) =>
                            url ? (
                              <button
                                key={n}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveGalleryImage(url);
                                }}
                                className="group overflow-hidden rounded-xl ring-1 ring-slate-200"
                              >
                                <img
                                  src={url}
                                  alt={`Gallery ${n}`}
                                  className="h-28 w-full object-cover transition duration-300 group-hover:scale-105 sm:h-36"
                                />
                              </button>
                            ) : (
                              <div
                                key={n}
                                className="flex h-28 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-400 sm:h-36"
                              >
                                No image
                              </div>
                            )
                          )}
                        </div>
                      </section>
                    ) : null}

                    {detailTab === "facts" ? (
                      <section>
                        <h3 className="text-base font-semibold text-slate-900 sm:text-lg">Features &amp; details</h3>
                        {allFeatures.length > 0 ? (
                          <div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200/80 sm:grid-cols-2">
                            <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                              {allFeatures.slice(0, Math.ceil(allFeatures.length / 2)).map((f) => (
                                <li key={`a-${f}`}>{f}</li>
                              ))}
                            </ul>
                            <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                              {allFeatures.slice(Math.ceil(allFeatures.length / 2)).map((f) => (
                                <li key={`b-${f}`}>{f}</li>
                              ))}
                            </ul>
                          </div>
                        ) : (
                          <p className="mt-3 text-sm text-slate-600">No feature bullets have been added for this listing.</p>
                        )}
                      </section>
                    ) : null}

                    {detailTab === "neighborhood" ? (
                      <section>
                        <h3 className="text-base font-semibold text-slate-900 sm:text-lg">Location</h3>
                        <p className="mt-2 text-sm text-slate-700">
                          {nonEmptySaleField(listing.FullAddress ?? "") ||
                            [
                              nonEmptySaleField(listing.Baranggay ?? ""),
                              joinCityProvinceZip(listing.City ?? "", listing.Province ?? "", listing.ZipCode ?? "")
                            ]
                              .filter(Boolean)
                              .join(", ") ||
                            "—"}
                        </p>
                        <div className="mt-4">
                          <PropertyLocationMap value={String(listing.GpsLocation ?? "").trim()} hideSearchChrome />
                        </div>
                      </section>
                    ) : null}

                    {detailTab === "cost" ? (
                      <section>
                        <h3 className="text-base font-semibold text-slate-900 sm:text-lg">Price</h3>
                        <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:mt-4 sm:p-5">
                          <p className="text-xs font-medium text-slate-600 sm:text-sm">{priceLabel}</p>
                          <p className="mt-1 text-xl font-semibold text-slate-900 sm:text-2xl">{formatLotPricePeso(listing.LotPrice)}</p>
                          <p className="mt-3 text-xs text-slate-500">Price shown is supplied by the listing owner.</p>
                        </div>
                      </section>
                    ) : null}
                  </div>
                </>
              )}
            </div>

            <aside className="hidden min-h-0 overflow-y-auto border-l border-slate-200 bg-slate-50/50 p-4 lg:block lg:p-5">
              {isSaleListing ? (
                <SaleListingInquiryPanel listing={listing} isLoading={isLoading} />
              ) : (
                <div className="sticky top-0 space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <h4 className="text-base font-semibold text-slate-900">Contact owner</h4>
                  <p className="text-sm text-slate-600">Reach the rental owner directly.</p>
                  {listing && !isLoading ? (
                    <div className="space-y-2 rounded-xl bg-slate-50 p-3 text-sm ring-1 ring-slate-200/80">
                      <p className="text-xs text-slate-500">Property owner</p>
                    <p>
                      <span className="font-semibold text-slate-800">Email: </span>
                      {rentOwnerEmail ? (
                        <a className="break-all text-brand-900 hover:underline" href={`mailto:${rentOwnerEmail}`}>
                          {rentOwnerEmail}
                        </a>
                      ) : (
                        "—"
                      )}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-800">Phone: </span>
                      {rentOwnerPhone ? (
                        <a className="text-brand-900 hover:underline" href={`tel:${rentOwnerPhone.replace(/\s/g, "")}`}>
                          {rentOwnerPhone}
                        </a>
                      ) : (
                        "—"
                      )}
                    </p>
                  </div>
                ) : null}
                </div>
              )}
            </aside>
          </div>

          <div className="shrink-0 border-t border-slate-200 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
            {isSaleListing ? (
              <button
                type="button"
                disabled={isLoading || !listing}
                onClick={() => setInquiryOpen(true)}
                className="w-full rounded-xl bg-brand-900 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Send inquiry
              </button>
            ) : (
              <div className="flex flex-wrap gap-2">
                {listing && !isLoading && rentOwnerEmail ? (
                  <a
                    className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-brand-900 px-4 text-sm font-semibold text-white hover:bg-brand-800"
                    href={`mailto:${rentOwnerEmail}`}
                  >
                    Email owner
                  </a>
                ) : null}
                {listing && !isLoading && rentOwnerPhone ? (
                  <a
                    className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                    href={`tel:${rentOwnerPhone.replace(/\s/g, "")}`}
                  >
                    Call owner
                  </a>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </div>

      <InquiryOverlayModal
        open={inquiryOpen && isSaleListing}
        onClose={() => setInquiryOpen(false)}
        listing={listing}
        isLoading={isLoading}
      />

      {activeGalleryImage ? (
        <div
          className={`fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 transition-opacity duration-200 ease-out sm:p-6 ${
            galleryLightboxEntered ? "opacity-100" : "opacity-0"
          }`}
          role="dialog"
          aria-modal="true"
          aria-label="Enlarged gallery image"
          onClick={closeGalleryLightbox}
        >
          <button
            type="button"
            onClick={closeGalleryLightbox}
            aria-label="Close image preview"
            className="absolute right-3 top-3 z-[110] flex size-11 items-center justify-center rounded-full border border-slate-200 bg-white text-xl font-light leading-none text-slate-800 shadow-md transition hover:bg-slate-50 sm:right-5 sm:top-5"
          >
            ×
          </button>
          <img
            src={activeGalleryImage}
            alt="Gallery preview"
            className={`max-h-[min(88vh,100dvh)] w-full max-w-5xl rounded-2xl object-contain shadow-2xl transition-transform duration-200 ease-out ${
              galleryLightboxEntered ? "scale-100" : "scale-95"
            }`}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      ) : null}
    </>,
    document.body
  );
}
