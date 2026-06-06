import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ListingBrowseDesktopFilterPanel,
  ListingBrowseMobileFilterSheet,
} from "../../../components/listings/ListingBrowseFilterPanels";
import {
  BedsBathsFilterMenu,
  PropertyTypeFilterMenu,
  RentMonthlyFilterMenu,
} from "../../../components/listings/ListingBrowseFilterMenus";
import { ListingDetailsModal } from "../../../components/listings/ListingDetailsModal";
import { ListingBrowseMapLayout } from "../../../components/listings/ListingBrowseMapLayout";
import { PublicListingsBrowseSection } from "../../../components/listings/PublicListingsBrowseSection";
import {
  formatPesoShort,
  RENT_MONTHLY_MAX,
  RENT_MONTHLY_MIN,
  RENT_PROPERTY_TYPES,
} from "../../../lib/listingFilters";
import { useListingBrowseFilters } from "../../../lib/useListingBrowseFilters";
import { LISTING_BROWSE_ROUTES } from "../../../lib/listingSearch";
import { getPublicRentListingsEndpoint, type ListingCardRow } from "../../../lib/saleListingShared";

type FilterKey = "for-rent" | "monthly" | "beds-baths" | "property-type";

const filterPills: { label: string; value: FilterKey }[] = [
  { label: "For rent", value: "for-rent" },
  { label: "Monthly", value: "monthly" },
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

const rentalPropertyTypes = [
  "Apartments",
  "Condominiums",
  "Boarding houses",
  "Rental homes",
  "Townhouses",
  "Commercial spaces",
  "House and lot for rent",
  "Mixed-use developments",
];

const bestAreas = [
  { name: "Davao City", description: "The region's primary economic center offering residential, commercial, and condominium developments." },
  { name: "Digos City", description: "A growing city that provides affordable housing options and investment opportunities." },
  { name: "Santa Cruz", description: "Popular among families seeking residential communities and future growth areas." },
  { name: "Toril", description: "Offers accessible house and lot developments with convenient transportation links." },
  { name: "Mintal", description: "Known for educational institutions, residential communities, and suburban living." },
  { name: "Matina", description: "A preferred location for commercial and residential investments due to its strategic location." },
  { name: "Catalunan Grande", description: "Growing demand for residential subdivisions and lot developments." },
  { name: "Bansalan", description: "Ideal for agricultural investments and larger land parcels." },
  { name: "Hagonoy", description: "Offers agricultural opportunities and affordable land ownership." },
  { name: "Sulop", description: "Known for farm lots and long-term land investments." },
];

const rentalDocuments = [
  "Signed lease or rental agreement",
  "Proof of landlord ownership (Transfer Certificate of Title or authorized lease rights)",
  "Tax Declaration",
  "Real Property Tax Receipts",
  "Landlord identification documents",
  "House rules and community guidelines when applicable",
  "Certificate of No Encumbrance when applicable",
];

const affordableAreas = ["Digos City", "Santa Cruz", "Toril", "Mintal", "Bansalan", "Hagonoy"];

const platformBenefits = [
  "Verified property listings",
  "Easy property search",
  "Local market insights",
  "Property comparison tools",
  "Direct communication opportunities",
  "Access to residential and commercial listings",
];

const marketDrivers = [
  "Infrastructure development",
  "Population growth",
  "Expanding business districts",
  "Strong housing demand",
  "Agricultural investment opportunities",
  "Tourism potential",
  "Increasing commercial activity",
];

const beforeRentingSteps = [
  "Verify all documents",
  "Conduct a site inspection",
  "Research surrounding developments",
  "Review lease terms and payment schedules",
  "Check property accessibility",
  "Understand zoning regulations",
  "Work with licensed professionals",
];

const listPropertyTypes = [
  "Residential lots",
  "Houses and lots",
  "Condominiums",
  "Commercial spaces",
  "Farm lots",
  "Beach lots",
  "Rental properties",
  "Apartments",
  "Boarding houses",
];

const rentFaqs = [
  {
    question: "How can I verify that a rental property is legitimate in Davao del Sur?",
    answer:
      "Renters should request a copy of the landlord's proof of ownership, such as a Transfer Certificate of Title, and confirm that the person offering the unit is authorized to lease the property. Review the lease agreement carefully, including payment terms, deposit requirements, and maintenance responsibilities. Working with a licensed broker or legal professional can provide additional protection during the verification process.",
  },
  {
    question: "Are boarding houses and apartments in Davao del Sur a good option for students and workers?",
    answer:
      "Yes. Boarding houses and apartments remain popular because of the province's growing student population, expanding workforce, and increasing relocation to urban and suburban areas. Many renters choose locations near schools, business districts, and transportation hubs. Areas such as Mintal, Toril, and Davao City continue to attract renters looking for convenient and affordable options.",
  },
  {
    question: "What should first-time renters know before leasing property in Davao del Sur?",
    answer:
      "First-time renters should establish a realistic budget, compare multiple properties, verify ownership documents, understand lease requirements, and inspect the property personally. Renters should also evaluate nearby schools, transportation, hospitals, and future developments before making a commitment.",
  },
  {
    question: "What are the fastest-growing real estate areas in Davao del Sur?",
    answer:
      "Davao City, Digos City, Santa Cruz, Toril, Mintal, Matina, and Catalunan Grande continue to experience strong residential and commercial growth. These locations benefit from infrastructure projects, business expansion, and increasing housing demand that support property appreciation.",
  },
  {
    question: "What are the advantages of renting a condominium in Davao?",
    answer:
      "Condominium rentals often offer lower maintenance responsibilities, prime urban locations, security features, and lifestyle amenities. They can be ideal for professionals, students, and short-term relocations. However, it is important to review association dues, house rules, and lease terms before signing.",
  },
];

function SearchField({
  className,
  search,
  setSearch,
  applySearch,
}: {
  className: string;
  search: string;
  setSearch: (value: string) => void;
  applySearch: () => void;
}) {
  return (
    <label className={className}>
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
  );
}

export function ForRent() {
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
  } = useListingBrowseFilters(listings, { priceMin: RENT_MONTHLY_MIN, priceMax: RENT_MONTHLY_MAX });

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setIsLoading(true);
      setFetchError("");
      try {
        const res = await fetch(getPublicRentListingsEndpoint());
        const raw = await res.text();
        let data: { success?: boolean; message?: string; listings?: ListingCardRow[] };
        try {
          data = JSON.parse(raw) as typeof data;
        } catch {
          throw new Error("Server returned invalid data. Check that Apache/PHP is running.");
        }
        if (!res.ok || !data.success || !data.listings) {
          throw new Error(data.message ?? "Failed to load rental listings.");
        }
        if (!cancelled) setListings(data.listings);
      } catch (e) {
        if (!cancelled) {
          setFetchError(e instanceof Error ? e.message : "Failed to load rental listings.");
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
    document.title = "Rental Properties in Davao del Sur | DavaoLand Connect";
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

  const monthlyFilterActive = priceMin > RENT_MONTHLY_MIN || priceMax < RENT_MONTHLY_MAX;
  const bedsFilterActive = minBedrooms !== null || minBathrooms !== null;
  const typeFilterActive = propertyTypes.size > 0;
  const showingFiltered = hasSearchQuery || activeFilterCount > 0;

  const openFilterLabel = filterPills.find((p) => p.value === open)?.label ?? "Filter";

  function renderFilterPanel(key: FilterKey) {
    switch (key) {
      case "for-rent":
        return (
          <div>
            <p className="text-sm text-slate-700">
              Rental listings from <span className="font-mono text-xs">rentclients</span> (
              <span className="font-semibold">TypeClient = Rent</span>).
            </p>
            <Link
              to="/For-Sale"
              className="mt-3 inline-flex text-sm font-semibold text-brand-800 hover:underline"
              onClick={() => setOpen(null)}
            >
              Browse properties for sale →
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
      case "monthly":
        return (
          <RentMonthlyFilterMenu
            accent="violet"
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
            accent="violet"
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
            accent="violet"
            types={RENT_PROPERTY_TYPES}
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
        listingClientType="Rent"
        bannerTitle="Rental details"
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
            <SearchField className={toolbarInputWrap} search={search} setSearch={setSearch} applySearch={applySearch} />

            <div ref={toolbarRef} className={toolbarFiltersOuter}>
              <div className={toolbarFiltersScroll}>
                <button type="submit" className={toolbarPill} aria-label="Search rentals">
                  <svg viewBox="0 0 24 24" className="size-4 shrink-0 text-slate-600" aria-hidden="true">
                    <path d="M10.5 18.5a8 8 0 1 1 0-16 8 8 0 0 1 0 16Z" fill="none" stroke="currentColor" strokeWidth="2" />
                    <path d="M16.5 16.5 21 21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                  Search
                </button>

                {filterPills.map((p) => {
                  const isOpen = open === p.value;
                  const isActive =
                    (p.value === "monthly" && monthlyFilterActive) ||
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
          accent="violet"
          mapProps={{
            listings: filteredListings,
            listingClientType: "Rent",
            onViewDetails: setDetailsKey,
            totalCount: filteredListings.length,
            isLoading,
            resultNoun: "rentals",
          }}
        >
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">Rental Listings</h1>
                <p className="mt-1 text-sm text-slate-600">
                  {isLoading
                    ? "Loading results…"
                    : `${listings.length.toLocaleString()} total · showing ${filteredListings.length.toLocaleString()}`}
                </p>
                {!isLoading && monthlyFilterActive ? (
                  <p className="mt-0.5 text-xs text-slate-500">
                    Monthly: {formatPesoShort(priceMin)} – {formatPesoShort(priceMax)}
                  </p>
                ) : null}
                {!isLoading && showingFiltered && filteredListings.length === 0 ? (
                  <p className="mt-2 text-sm font-medium text-amber-800">No rentals match your filters. Try adjusting them.</p>
                ) : null}
              </div>
            </div>

            <PublicListingsBrowseSection
              accent="violet"
              listings={filteredListings}
              listingClientType="Rent"
              isLoading={isLoading}
              error={fetchError}
              emptyMessage={
                showingFiltered
                  ? "No rental listings match your search or filters."
                  : "No rental listings yet. Add rent clients in the admin panel or publish a rental from your account."
              }
              onViewDetails={setDetailsKey}
            />
          </section>
        </ListingBrowseMapLayout>
      </div>

      <section className="border-t border-slate-200 bg-white" aria-labelledby="rent-seo-intro-heading">
        <div className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6 shadow-soft sm:p-8">
            <h2 id="rent-seo-intro-heading" className="text-xl font-semibold tracking-tight text-brand-950 sm:text-2xl">
              Davao Del Sur Rental Properties
            </h2>
            <p className={`mt-4 ${seoBodyText}`}>
              Browse available apartments, condominiums, boarding houses, and rental homes throughout Davao del Sur.
              Davao Land Connect helps renters connect with property owners, landlords, and real estate professionals in
              one convenient platform.
            </p>
            <p className={seoBodyText}>
              Whether you are searching for a family home, a student-friendly boarding house, or a commercial space for
              your business, our marketplace provides access to a wide range of rental opportunities suited to different
              budgets and goals.
            </p>
          </div>

          <div className="mt-2 divide-y divide-slate-200">
            <section className="scroll-mt-24 py-8 sm:py-10">
              <h2 className={seoSectionTitle}>Find Rental Properties Across Davao Del Sur</h2>
              <div className={`mt-4 space-y-4 ${seoBodyText}`}>
                <p>
                  Davao Land Connect is designed to make property searching easier by giving renters access to listings from
                  property owners, brokers, developers, and investors.
                </p>
                <p className="font-medium text-brand-900">Available property types include:</p>
                <ul className="list-disc space-y-2 pl-5 marker:text-violet-600">
                  {rentalPropertyTypes.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <p>
                  Our platform helps renters compare available listings, locations, and property features before making an
                  informed decision.
                </p>
              </div>
            </section>

            <section className="scroll-mt-24 py-8 sm:py-10">
              <h2 className={seoSectionTitle}>Property Types Available</h2>
              <p className={`mt-4 ${seoBodyText}`}>
                Different renters have different needs. Whether you are leasing for personal use, business operations, or
                shared accommodation, Davao del Sur offers diverse opportunities.
              </p>
            </section>

            <section className="scroll-mt-24 py-8 sm:py-10">
              <h2 className={seoSectionTitle}>What Are the Best Areas to Rent Property in Davao Del Sur?</h2>
              <div className={`mt-4 space-y-4 ${seoBodyText}`}>
                <p>
                  Several locations continue to attract renters because of their accessibility, development, and long-term
                  growth potential.
                </p>
                <div className="space-y-5">
                  {bestAreas.map((area) => (
                    <div key={area.name}>
                      <h3 className={seoSubTitle}>{area.name}</h3>
                      <p className="mt-1">{area.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="scroll-mt-24 py-8 sm:py-10">
              <h2 className={seoSectionTitle}>What Should I Check Before Renting Property in Davao Del Sur?</h2>
              <div className={`mt-4 space-y-4 ${seoBodyText}`}>
                <p>Before leasing any property, renters should carefully verify ownership and legal documents.</p>
                <p className="font-medium text-brand-900">Important documents include:</p>
                <ul className="list-disc space-y-2 pl-5 marker:text-violet-600">
                  {rentalDocuments.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <p>
                  Document verification helps protect renters from ownership disputes, unpaid taxes, and legal complications.
                </p>
              </div>
            </section>

            <section className="scroll-mt-24 py-8 sm:py-10">
              <h2 className={seoSectionTitle}>Are There Affordable Rental Options in Davao Del Sur?</h2>
              <div className={`mt-4 space-y-4 ${seoBodyText}`}>
                <p>
                  Yes. Several municipalities and residential communities offer affordable rental options suitable for
                  students, employees, growing families, and OFWs.
                </p>
                <p className="font-medium text-brand-900">Areas commonly known for budget-friendly rental opportunities include:</p>
                <ul className="list-disc space-y-2 pl-5 marker:text-violet-600">
                  {affordableAreas.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <p>
                  Renters searching for an affordable apartment, boarding house, or rental home in Davao del Sur can compare
                  available listings based on location, unit size, amenities, and payment terms.
                </p>
              </div>
            </section>

            <section className="scroll-mt-24 py-8 sm:py-10">
              <h2 className={seoSectionTitle}>What Is the Process of Renting a Property in Davao Del Sur?</h2>
              <div className={`mt-4 space-y-4 ${seoBodyText}`}>
                <p>Understanding the rental process can help avoid delays and costly mistakes.</p>
                <p>Working with qualified real estate professionals can make the process smoother and more secure.</p>
              </div>
            </section>

            <section className="scroll-mt-24 py-8 sm:py-10">
              <h2 className={seoSectionTitle}>Is It Better to Rent a Condo or a House and Lot in Davao?</h2>
              <div className={`mt-4 space-y-4 ${seoBodyText}`}>
                <p>The answer depends on your lifestyle, budget, and housing needs.</p>
                <h3 className={seoSubTitle}>Condominium Advantages</h3>
                <ul className="list-disc space-y-2 pl-5 marker:text-violet-600">
                  {["Lower maintenance responsibilities", "Prime urban locations", "Security features", "Lifestyle amenities"].map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <h3 className={seoSubTitle}>House and Lot Rental Advantages</h3>
                <ul className="list-disc space-y-2 pl-5 marker:text-violet-600">
                  {[
                    "Larger living space",
                    "Greater privacy",
                    "Outdoor space for families",
                    "Suitable for long-term occupancy",
                    "Flexible layout for home-based work or storage",
                  ].map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <p>
                  Renters planning to stay long-term often prefer house and lot properties, while students, professionals,
                  and short-term relocations may benefit from condominium rentals.
                </p>
              </div>
            </section>

            <section className="scroll-mt-24 py-8 sm:py-10">
              <h2 className={seoSectionTitle}>Why Rent Through Davao Land Connect?</h2>
              <div className={`mt-4 space-y-4 ${seoBodyText}`}>
                <p>
                  Davao Land Connect provides a dedicated platform for property renters and owners throughout Davao del Sur.
                </p>
                <p className="font-medium text-brand-900">Benefits include:</p>
                <ul className="list-disc space-y-2 pl-5 marker:text-violet-600">
                  {platformBenefits.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <p>Property owners can also create listings to market their properties to interested renters.</p>
              </div>
            </section>

            <section className="scroll-mt-24 py-8 sm:py-10">
              <h2 className={seoSectionTitle}>List Your Property</h2>
              <div className={`mt-4 space-y-4 ${seoBodyText}`}>
                <p>Property owners, brokers, and developers can submit properties for sale or rent through:</p>
                <p>
                  <Link to="/property-listings" className="font-semibold text-brand-800 hover:underline">
                    List your property on DavaoLand Connect
                  </Link>
                </p>
                <p className="font-medium text-brand-900">This allows users to advertise:</p>
                <ul className="list-disc space-y-2 pl-5 marker:text-violet-600">
                  {listPropertyTypes.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </section>

            <section className="scroll-mt-24 py-8 sm:py-10">
              <h2 className={seoSectionTitle}>Explore More Property Resources</h2>
              <div className={`mt-4 space-y-4 ${seoBodyText}`}>
                <p>Looking for properties to purchase while comparing rental options?</p>
                <p>
                  Visit{" "}
                  <Link to={LISTING_BROWSE_ROUTES.sale} className="font-semibold text-brand-800 hover:underline">
                    properties for sale
                  </Link>{" "}
                  to browse houses, lots, condominiums, commercial properties, farm lots, and beach lots across Davao del
                  Sur.
                </p>
                <p>Want to review recently sold properties?</p>
                <p>
                  Visit{" "}
                  <Link to={LISTING_BROWSE_ROUTES.justSold} className="font-semibold text-brand-800 hover:underline">
                    just sold listings
                  </Link>{" "}
                  to see completed transactions and gain insights into local property values and market activity.
                </p>
              </div>
            </section>

            <section className="scroll-mt-24 py-8 sm:py-10">
              <h2 className={seoSectionTitle}>Why Davao Del Sur Continues to Attract Renters</h2>
              <div className={`mt-4 space-y-4 ${seoBodyText}`}>
                <p>Davao del Sur remains one of the most active property markets in Mindanao because of:</p>
                <ul className="list-disc space-y-2 pl-5 marker:text-violet-600">
                  {marketDrivers.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <p>
                  These factors continue to support the value and demand for rental listings across multiple property
                  categories throughout the province.
                </p>
              </div>
            </section>

            <section className="scroll-mt-24 py-8 sm:py-10">
              <h2 className={seoSectionTitle}>Things to Know Before Renting Property</h2>
              <div className={`mt-4 space-y-4 ${seoBodyText}`}>
                <p>Before signing a lease:</p>
                <ul className="list-disc space-y-2 pl-5 marker:text-violet-600">
                  {beforeRentingSteps.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <p>
                  Taking these steps can help ensure a successful rental experience and long-term satisfaction with your
                  chosen property.
                </p>
              </div>
            </section>

            <section
              className="scroll-mt-24 py-8 sm:py-10"
              aria-labelledby="rent-faq-heading"
              itemScope
              itemType="https://schema.org/FAQPage"
            >
              <h2 id="rent-faq-heading" className={seoSectionTitle}>
                Frequently Asked Questions
              </h2>
              <p className={`mt-3 ${seoBodyText}`}>
                Common questions about renting property in Davao del Sur.
              </p>
              <div className="mt-6 space-y-3">
                {rentFaqs.map((faq) => (
                  <details
                    key={faq.question}
                    className="group rounded-xl border border-slate-200 bg-white shadow-soft transition hover:border-violet-200 open:border-violet-200 open:ring-1 open:ring-violet-100"
                    itemScope
                    itemProp="mainEntity"
                    itemType="https://schema.org/Question"
                  >
                    <summary className="flex cursor-pointer list-none items-start justify-between gap-3 p-4 sm:p-5 [&::-webkit-details-marker]:hidden">
                      <h3 className="text-sm font-semibold text-brand-950 sm:text-base" itemProp="name">
                        {faq.question}
                      </h3>
                      <span
                        className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-violet-50 text-violet-700 transition group-open:rotate-180"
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
