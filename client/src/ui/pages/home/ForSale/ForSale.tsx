import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ListingBrowseDesktopFilterPanel,
  ListingBrowseMobileFilterSheet,
} from "../../../components/listings/ListingBrowseFilterPanels";
import {
  BedsBathsFilterMenu,
  PropertyTypeFilterMenu,
  SalePriceFilterMenu,
} from "../../../components/listings/ListingBrowseFilterMenus";
import { ListingDetailsModal } from "../../../components/listings/ListingDetailsModal";
import { ListingBrowseMapLayout } from "../../../components/listings/ListingBrowseMapLayout";
import { PublicListingsBrowseSection } from "../../../components/listings/PublicListingsBrowseSection";
import { formatPesoShort, SALE_PRICE_MAX, SALE_PRICE_MIN, SALE_PROPERTY_TYPES } from "../../../lib/listingFilters";
import { LISTING_BROWSE_ROUTES } from "../../../lib/listingSearch";
import { useListingBrowseFilters } from "../../../lib/useListingBrowseFilters";
import { getPublicSaleListingsEndpoint, type ListingCardRow } from "../../../lib/saleListingShared";

type FilterKey = "for-sale" | "price" | "beds-baths" | "property-type";

const filterPills: { label: string; value: FilterKey }[] = [
  { label: "For sale", value: "for-sale" },
  { label: "Price", value: "price" },
  { label: "Beds & baths", value: "beds-baths" },
  { label: "Property type", value: "property-type" },
];

const toolbarInputWrap =
  "flex h-9 w-full min-w-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-sm shadow-sm transition focus-within:border-brand-600 focus-within:ring-2 focus-within:ring-brand-600/15 md:h-10 md:gap-2 md:px-4 md:min-w-[min(100%,14rem)] md:flex-1 md:w-auto lg:max-w-2xl";
const toolbarFiltersOuter = "-mx-4 px-4 md:mx-0 md:px-0";
const toolbarFiltersScroll =
  "flex flex-nowrap items-center gap-2 overflow-x-auto overflow-y-visible pb-0.5 [scrollbar-width:thin] [-webkit-overflow-scrolling:touch] md:overflow-visible md:pb-0 lg:justify-end";
const toolbarPill =
  "relative z-10 inline-flex h-9 min-h-9 shrink-0 touch-manipulation items-center justify-center gap-1 whitespace-nowrap rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 hover:shadow-md active:scale-[0.99] md:h-10 md:gap-1.5 md:px-4 md:text-sm";
const toolbarPillOpen = "border-slate-300 bg-slate-50 ring-2 ring-brand-600/25";
const toolbarPillActive = "border-accent-400 bg-accent-100/80";
const toolbarClearBtn =
  "inline-flex h-9 shrink-0 items-center rounded-full border border-slate-200 px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 md:h-10 md:px-3";

const seoBodyText = "text-sm leading-relaxed text-slate-600 sm:text-[0.9375rem]";
const seoSectionTitle = "text-lg font-semibold tracking-tight text-brand-950 sm:text-xl";
const seoSubTitle = "text-base font-semibold text-brand-950";

const salePropertyTypes = [
  "House and lot",
  "Residential lots",
  "Commercial properties",
  "Condominiums",
  "Townhouses",
  "Beach lots",
  "Farm lots",
  "Investment properties",
];

const topBuyAreas = [
  {
    name: "Davao City",
    description:
      "The region's primary economic center with strong demand for residential, commercial, and condominium developments.",
  },
  {
    name: "Digos City",
    description: "A growing city offering affordable housing options and long-term investment potential.",
  },
  {
    name: "Santa Cruz",
    description: "Popular with families seeking residential communities and emerging growth corridors.",
  },
  {
    name: "Toril",
    description: "Accessible house-and-lot developments with convenient transportation links.",
  },
];

const buyerDocuments = [
  "Transfer Certificate of Title (TCT)",
  "Tax Declaration",
  "Real Property Tax Receipts",
  "Deed of Sale",
  "Survey Plan",
  "Seller identification documents",
];

const saleFaqs = [
  {
    question: "How can I verify a land title in Davao del Sur?",
    answer:
      "Obtain a certified true copy of the title from the Registry of Deeds and verify it through the Land Registration Authority. Review annotations, encumbrances, and ownership details before completing a purchase. Working with a licensed broker or legal professional adds an extra layer of protection.",
  },
  {
    question: "Are farm lots in Davao del Sur a good investment?",
    answer:
      "Farm lots remain attractive because of the province's agricultural strength and demand for productive land. Many investors purchase for production, agribusiness, retirement, or long-term appreciation. Areas such as Bansalan, Hagonoy, and Sulop continue to draw agricultural buyers.",
  },
  {
    question: "What should first-time homebuyers know before purchasing in Davao del Sur?",
    answer:
      "Set a realistic budget, compare multiple listings, verify ownership documents, understand financing requirements, and inspect the property in person. Evaluate nearby schools, transportation, hospitals, and planned developments before you commit.",
  },
  {
    question: "What are the fastest-growing real estate areas in Davao del Sur?",
    answer:
      "Davao City, Digos City, Santa Cruz, Toril, Mintal, Matina, and Catalunan Grande continue to see strong residential and commercial growth driven by infrastructure projects, business expansion, and rising housing demand.",
  },
  {
    question: "What are the advantages of buying a pre-selling property in Davao?",
    answer:
      "Pre-selling units often feature lower introductory prices, flexible payment terms, and higher appreciation potential before turnover. Review the developer's track record, project timeline, and contract terms carefully before investing.",
  },
];

export function ForSale() {
  const [open, setOpen] = useState<FilterKey | null>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const [listings, setListings] = useState<ListingCardRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [detailsKey, setDetailsKey] = useState<string | null>(null);

  const {
    search,
    setSearch,
    applySearch,
    filteredListings,
    priceMin,
    priceMax,
    setPriceMin,
    setPriceMax,
    minBedrooms,
    setMinBedrooms,
    minBathrooms,
    setMinBathrooms,
    propertyTypes,
    togglePropertyType,
    setPropertyTypes,
    resetFilters,
    activeFilterCount,
    hasSearchQuery,
  } = useListingBrowseFilters(listings, { priceMin: SALE_PRICE_MIN, priceMax: SALE_PRICE_MAX });

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setIsLoading(true);
      setFetchError("");
      try {
        const res = await fetch(getPublicSaleListingsEndpoint());
        const raw = await res.text();
        let data: { success?: boolean; message?: string; listings?: ListingCardRow[] };
        try {
          data = JSON.parse(raw) as typeof data;
        } catch {
          throw new Error("Server returned invalid data. Check that Apache/PHP is running.");
        }
        if (!res.ok || !data.success || !data.listings) {
          throw new Error(data.message ?? "Failed to load listings.");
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

  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Properties for Sale in Davao del Sur | DavaoLand Connect";
    return () => {
      document.title = prevTitle;
    };
  }, []);

  useEffect(() => {
    if (open === null) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!window.matchMedia("(min-width: 768px)").matches) return;
      const target = e.target as Node;
      if (toolbarRef.current?.contains(target)) return;
      setOpen(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const priceFilterActive = priceMin > SALE_PRICE_MIN || priceMax < SALE_PRICE_MAX;
  const bedsFilterActive = minBedrooms !== null || minBathrooms !== null;
  const typeFilterActive = propertyTypes.size > 0;
  const showingFiltered = hasSearchQuery || activeFilterCount > 0;

  const openFilterLabel = filterPills.find((p) => p.value === open)?.label ?? "Filter";

  function renderFilterPanel(key: FilterKey) {
    switch (key) {
      case "for-sale":
        return (
          <div>
            <p className="text-sm text-slate-700">
              Active sale listings from <span className="font-mono text-xs">saleclients</span> (sold properties appear
              on Just Sold).
            </p>
            <Link
              to="/For-Rent"
              className="mt-3 inline-flex text-sm font-semibold text-brand-900 hover:underline"
              onClick={() => setOpen(null)}
            >
              Browse rental listings →
            </Link>
            <button
              type="button"
              onClick={() => setOpen(null)}
              className="mt-4 w-full touch-manipulation rounded-xl bg-brand-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
            >
              Close
            </button>
          </div>
        );
      case "price":
        return (
          <SalePriceFilterMenu
            accent="blue"
            min={priceMin}
            max={priceMax}
            onMinChange={setPriceMin}
            onMaxChange={setPriceMax}
            onApply={() => setOpen(null)}
          />
        );
      case "beds-baths":
        return (
          <BedsBathsFilterMenu
            accent="blue"
            minBedrooms={minBedrooms}
            minBathrooms={minBathrooms}
            onBedrooms={setMinBedrooms}
            onBathrooms={setMinBathrooms}
            onApply={() => setOpen(null)}
          />
        );
      case "property-type":
        return (
          <PropertyTypeFilterMenu
            accent="blue"
            types={SALE_PROPERTY_TYPES}
            selected={propertyTypes}
            onToggle={togglePropertyType}
            onDeselectAll={() => setPropertyTypes(new Set())}
            onApply={() => setOpen(null)}
          />
        );
      default:
        return null;
    }
  }

  return (
    <div className="min-h-dvh bg-slate-50">
      <ListingDetailsModal
        listingKey={detailsKey}
        onClose={() => setDetailsKey(null)}
        listingClientType="Sale"
        bannerTitle="Property details"
      />

      <div className={`sticky top-[57px] border-b border-slate-200 bg-white ${open ? "z-50" : "z-40"}`}>
        <div className="mx-auto max-w-7xl px-4 py-2 md:py-3">
          <form
            className="flex w-full flex-col gap-2 md:flex-row md:flex-nowrap md:items-center md:gap-2.5 lg:flex-nowrap"
            onSubmit={(e) => {
              e.preventDefault();
              applySearch();
            }}
          >
            <label className={toolbarInputWrap}>
              <span className="sr-only">Search by address, city, barangay, purok, ZIP, or owner name</span>
              <svg viewBox="0 0 24 24" className="size-4 shrink-0 text-slate-500 md:size-5" aria-hidden="true">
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
                className="h-7 min-w-0 flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none md:h-8"
              />
            </label>

            <div ref={toolbarRef} className={toolbarFiltersOuter}>
              <div className={toolbarFiltersScroll}>
                <button type="submit" className={toolbarPill} aria-label="Search listings">
                  <svg viewBox="0 0 24 24" className="size-4 shrink-0 text-slate-600" aria-hidden="true">
                    <path d="M10.5 18.5a8 8 0 1 1 0-16 8 8 0 0 1 0 16Z" fill="none" stroke="currentColor" strokeWidth="2" />
                    <path d="M16.5 16.5 21 21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                  Search
                </button>

                {filterPills.map((p) => {
                  const isOpen = open === p.value;
                  const isActive =
                    (p.value === "price" && priceFilterActive) ||
                    (p.value === "beds-baths" && bedsFilterActive) ||
                    (p.value === "property-type" && typeFilterActive);
                  return (
                    <div key={p.value} className="relative shrink-0">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-haspopup="dialog"
                        onClick={() => setOpen((v) => (v === p.value ? null : p.value))}
                        className={[toolbarPill, isOpen ? toolbarPillOpen : "", isActive ? toolbarPillActive : ""].join(" ")}
                      >
                        {p.label}
                        {isActive ? <span className="size-1.5 rounded-full bg-brand-900" aria-hidden /> : null}
                        <svg viewBox="0 0 20 20" className="size-4 shrink-0 text-slate-600" aria-hidden="true">
                          <path d="M6 8l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                      </button>
                      <ListingBrowseDesktopFilterPanel open={isOpen}>{renderFilterPanel(p.value)}</ListingBrowseDesktopFilterPanel>
                    </div>
                  );
                })}

                {activeFilterCount > 0 ? (
                  <button type="button" onClick={resetFilters} className={[toolbarClearBtn, "touch-manipulation"].join(" ")}>
                    Clear filters
                  </button>
                ) : null}
              </div>
            </div>
          </form>

          <ListingBrowseMobileFilterSheet
            open={open !== null}
            title={openFilterLabel}
            onClose={() => setOpen(null)}
          >
            {open ? renderFilterPanel(open) : null}
          </ListingBrowseMobileFilterSheet>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-4">
        <ListingBrowseMapLayout
          accent="blue"
          mapProps={{
            listings: filteredListings,
            listingClientType: "Sale",
            onViewDetails: setDetailsKey,
            totalCount: filteredListings.length,
            isLoading,
            resultNoun: "homes",
          }}
        >
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">Properties For Sale</h1>
                <p className="mt-1 text-sm text-slate-600">
                  {isLoading
                    ? "Loading results…"
                    : `${listings.length.toLocaleString()} total · showing ${filteredListings.length.toLocaleString()}`}
                </p>
                {!isLoading && priceFilterActive ? (
                  <p className="mt-0.5 text-xs text-slate-500">
                    Price: {formatPesoShort(priceMin)} – {formatPesoShort(priceMax)}
                  </p>
                ) : null}
                {!isLoading && showingFiltered && filteredListings.length === 0 ? (
                  <p className="mt-2 text-sm font-medium text-amber-800">No properties match your filters. Try adjusting them.</p>
                ) : null}
              </div>
            </div>

            <PublicListingsBrowseSection
              accent="blue"
              listings={filteredListings}
              listingClientType="Sale"
              isLoading={isLoading}
              error={fetchError}
              emptyMessage={
                showingFiltered
                  ? "No sale listings match your search or filters."
                  : "No sale listings yet. Add listings in the admin panel or publish from your account."
              }
              onViewDetails={setDetailsKey}
            />
          </section>
        </ListingBrowseMapLayout>
      </div>

      <section className="border-t border-slate-200 bg-white" aria-labelledby="sale-seo-intro-heading">
        <div className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6 shadow-soft sm:p-8">
            <h2 id="sale-seo-intro-heading" className="text-xl font-semibold tracking-tight text-brand-950 sm:text-2xl">
              Davao Del Sur Property for Sale
            </h2>
            <p className={`mt-4 ${seoBodyText}`}>
              Looking for a property to buy in Davao del Sur? Browse verified{" "}
              <strong className="font-semibold text-slate-800">davao del sur property for sale</strong> listings
              including houses, lots, condos, commercial properties, farm lots, and beach lots. DavaoLand Connect helps
              buyers connect with property owners, sellers, and real estate professionals through one organized{" "}
              <Link to="/" className="font-semibold text-brand-800 hover:underline">
                property search
              </Link>{" "}
              platform.
            </p>
            <p className={seoBodyText}>
              Whether you want a family home, an income-generating asset, or a long-term investment, compare listings by
              location, price, and property type using the filters above. You can also explore{" "}
              <Link to={LISTING_BROWSE_ROUTES.rent} className="font-semibold text-brand-800 hover:underline">
                rental properties
              </Link>
              , review{" "}
              <Link to={LISTING_BROWSE_ROUTES.justSold} className="font-semibold text-brand-800 hover:underline">
                recently sold homes
              </Link>
              , or learn more about our{" "}
              <Link to="/about-us" className="font-semibold text-brand-800 hover:underline">
                real estate services
              </Link>
              .
            </p>
          </div>

          <div className="mt-2 divide-y divide-slate-200">
            <section className="scroll-mt-24 py-8 sm:py-10">
              <h2 className={seoSectionTitle}>Property Types Available for Sale</h2>
              <div className={`mt-4 space-y-4 ${seoBodyText}`}>
                <p>
                  DavaoLand Connect lists properties from owners, brokers, developers, and investors across the province.
                  Available categories include:
                </p>
                <ul className="list-disc space-y-2 pl-5 marker:text-brand-700">
                  {salePropertyTypes.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <p>
                  Use beds, baths, price, and property-type filters to narrow results and find listings that match your
                  budget and goals.
                </p>
              </div>
            </section>

            <section className="scroll-mt-24 py-8 sm:py-10">
              <h2 className={seoSectionTitle}>Popular Areas to Buy Property in Davao Del Sur</h2>
              <div className={`mt-4 space-y-4 ${seoBodyText}`}>
                <p>
                  Location affects value, lifestyle, and resale potential. These areas continue to attract homebuyers and
                  investors:
                </p>
                <div className="space-y-4">
                  {topBuyAreas.map((area) => (
                    <div key={area.name}>
                      <h3 className={seoSubTitle}>{area.name}</h3>
                      <p className="mt-1">{area.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="scroll-mt-24 py-8 sm:py-10">
              <h2 className={seoSectionTitle}>Documents to Verify Before Buying</h2>
              <div className={`mt-4 space-y-4 ${seoBodyText}`}>
                <p>
                  Confirm ownership and legal standing before you complete any transaction. Important documents include:
                </p>
                <ul className="list-disc space-y-2 pl-5 marker:text-brand-700">
                  {buyerDocuments.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <p>
                  Title verification helps protect buyers from disputes, unpaid taxes, and encumbrances. For guidance, visit
                  our{" "}
                  <Link to="/contact-us" className="font-semibold text-brand-800 hover:underline">
                    Contact Us
                  </Link>{" "}
                  page or read more on{" "}
                  <Link to="/about-us" className="font-semibold text-brand-800 hover:underline">
                    About Us
                  </Link>
                  .
                </p>
              </div>
            </section>

            <section className="scroll-mt-24 py-8 sm:py-10">
              <h2 className={seoSectionTitle}>Why Buy Through DavaoLand Connect?</h2>
              <div className={`mt-4 space-y-4 ${seoBodyText}`}>
                <p>
                  Our platform is built for buyers and sellers throughout Davao del Sur. Benefits include verified
                  listings, easy search, local market insights, and direct communication with listing owners.
                </p>
                <p>
                  Property owners and agents can also{" "}
                  <Link to="/property-listings" className="font-semibold text-brand-800 hover:underline">
                    list properties for sale or rent
                  </Link>{" "}
                  to reach more serious buyers. Compare active listings here, then check{" "}
                  <Link to={LISTING_BROWSE_ROUTES.justSold} className="font-semibold text-brand-800 hover:underline">
                    Just Sold
                  </Link>{" "}
                  records for local price trends.
                </p>
              </div>
            </section>

            <section
              className="scroll-mt-24 py-8 sm:py-10"
              aria-labelledby="sale-faq-heading"
              itemScope
              itemType="https://schema.org/FAQPage"
            >
              <h2 id="sale-faq-heading" className={seoSectionTitle}>
                Frequently Asked Questions
              </h2>
              <p className={`mt-3 ${seoBodyText}`}>Common questions about buying property in Davao del Sur.</p>
              <div className="mt-6 space-y-3">
                {saleFaqs.map((faq) => (
                  <details
                    key={faq.question}
                    className="group rounded-xl border border-slate-200 bg-white shadow-soft transition hover:border-brand-200 open:border-brand-200 open:ring-1 open:ring-brand-100"
                    itemScope
                    itemProp="mainEntity"
                    itemType="https://schema.org/Question"
                  >
                    <summary className="flex cursor-pointer list-none items-start justify-between gap-3 p-4 sm:p-5 [&::-webkit-details-marker]:hidden">
                      <h3 className="text-sm font-semibold text-brand-950 sm:text-base" itemProp="name">
                        {faq.question}
                      </h3>
                      <span
                        className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700 transition group-open:rotate-180"
                        aria-hidden="true"
                      >
                        <svg viewBox="0 0 20 20" className="size-4" fill="none">
                          <path d="M6 8l4 4 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                      </span>
                    </summary>
                    <div
                      className="border-t border-slate-100 px-4 pb-4 pt-3 sm:px-5 sm:pb-5"
                      itemScope
                      itemProp="acceptedAnswer"
                      itemType="https://schema.org/Answer"
                    >
                      <p className={seoBodyText} itemProp="text">
                        {faq.answer}
                      </p>
                    </div>
                  </details>
                ))}
              </div>
            </section>
          </div>
        </div>
      </section>
    </div>
  );
}
