export type ListingPaginationProps = {
  currentPage: number;
  totalPages: number;
  pageNumbers: number[];
  hasPrevious: boolean;
  hasNext: boolean;
  rangeLabel: string;
  onPage: (page: number) => void;
  onPrevious: () => void;
  onNext: () => void;
  accent?: "blue" | "violet";
};

const accentActive: Record<NonNullable<ListingPaginationProps["accent"]>, string> = {
  blue: "border-brand-900 bg-brand-900 text-white shadow-sm",
  violet: "border-brand-900 bg-brand-900 text-white shadow-sm",
};

const accentIdle: Record<NonNullable<ListingPaginationProps["accent"]>, string> = {
  blue: "border-slate-200 bg-white text-slate-700 hover:border-accent-400 hover:bg-accent-100",
  violet: "border-slate-200 bg-white text-slate-700 hover:border-accent-400 hover:bg-accent-100",
};

export function ListingPagination({
  currentPage,
  totalPages,
  pageNumbers,
  hasPrevious,
  hasNext,
  rangeLabel,
  onPage,
  onPrevious,
  onNext,
  accent = "blue",
}: ListingPaginationProps) {
  if (totalPages <= 1) {
    return (
      <p className="mt-4 text-center text-xs font-medium text-slate-500" aria-live="polite">
        {rangeLabel}
      </p>
    );
  }

  const pageBtn =
    "inline-flex min-h-8 min-w-8 items-center justify-center rounded-lg border px-2 text-xs font-semibold transition active:scale-[0.98] sm:min-h-9 sm:min-w-9 sm:px-2.5 sm:text-sm";

  return (
    <nav
      className="mt-4 border-t border-slate-100 pt-4"
      aria-label="Property listings pagination"
      aria-live="polite"
    >
      <p className="mb-3 text-center text-[11px] font-medium text-slate-500 sm:text-xs">{rangeLabel}</p>

      <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
        <button
          type="button"
          disabled={!hasPrevious}
          onClick={onPrevious}
          className={[
            pageBtn,
            "px-3 sm:px-4",
            hasPrevious ? accentIdle[accent] : "cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300",
          ].join(" ")}
        >
          <span className="hidden sm:inline">Previous Page</span>
          <span className="sm:hidden">Prev</span>
        </button>

        {pageNumbers.map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => onPage(num)}
            aria-current={num === currentPage ? "page" : undefined}
            className={[pageBtn, num === currentPage ? accentActive[accent] : accentIdle[accent]].join(" ")}
          >
            {num}
          </button>
        ))}

        <button
          type="button"
          disabled={!hasNext}
          onClick={onNext}
          className={[
            pageBtn,
            "px-3 sm:px-4",
            hasNext ? accentIdle[accent] : "cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300",
          ].join(" ")}
        >
          <span className="hidden sm:inline">Next Page</span>
          <span className="sm:hidden">Next</span>
        </button>
      </div>
    </nav>
  );
}
