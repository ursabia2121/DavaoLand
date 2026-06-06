import { useEffect, useRef } from "react";
import { useListingPagination } from "../../lib/useListingPagination";
import { ListingPagination } from "./ListingPagination";
import { PublicListingsBrowseGrid, type PublicListingsBrowseGridProps } from "./PublicListingsBrowseGrid";

export type PublicListingsBrowseSectionProps = Omit<PublicListingsBrowseGridProps, "listings"> & {
  listings: PublicListingsBrowseGridProps["listings"];
  accent?: "blue" | "violet";
};

export function PublicListingsBrowseSection({
  listings,
  accent = "blue",
  gridClassName,
  skeletonCount = 10,
  ...gridProps
}: PublicListingsBrowseSectionProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const {
    currentPage,
    totalPages,
    pageItems,
    pageNumbers,
    rangeLabel,
    goToPage,
    goToPrevious,
    goToNext,
    hasPrevious,
    hasNext,
  } = useListingPagination(listings);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [currentPage]);

  const resolvedGridClass =
    gridClassName ??
    "grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-4 xl:grid-cols-2 xl:gap-5";

  return (
    <div className="mt-4 flex min-h-0 flex-col">
      <div
        ref={scrollRef}
        className="min-h-[280px] max-h-[min(72vh,880px)] overflow-y-auto overscroll-contain rounded-xl border border-slate-100 bg-slate-50/40 p-2.5 scroll-smooth sm:min-h-[320px] sm:p-3.5 [-webkit-overflow-scrolling:touch]"
        aria-label="Property listings"
      >
        <PublicListingsBrowseGrid
          {...gridProps}
          listings={pageItems}
          gridClassName={resolvedGridClass}
          skeletonCount={skeletonCount}
        />
      </div>

      {!gridProps.isLoading && !gridProps.error && listings.length > 0 ? (
        <ListingPagination
          accent={accent}
          currentPage={currentPage}
          totalPages={totalPages}
          pageNumbers={pageNumbers}
          hasPrevious={hasPrevious}
          hasNext={hasNext}
          rangeLabel={rangeLabel}
          onPage={goToPage}
          onPrevious={goToPrevious}
          onNext={goToNext}
        />
      ) : null}
    </div>
  );
}
