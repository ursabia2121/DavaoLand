import { useEffect, useState, type ReactNode } from "react";
import { PropertyBrowseMap, type PropertyBrowseMapProps } from "./PropertyBrowseMap";

export type ListingBrowseMapAccent = "blue" | "violet" | "emerald";

const toggleBtnClass: Record<ListingBrowseMapAccent, string> = {
  blue: "border-brand-200 bg-brand-50 text-brand-900 hover:border-brand-300 hover:bg-brand-100 focus-visible:ring-brand-600/30",
  violet: "border-brand-200 bg-brand-50 text-brand-900 hover:border-brand-300 hover:bg-brand-100 focus-visible:ring-brand-600/30",
  emerald: "border-accent-300 bg-accent-100 text-brand-900 hover:border-accent-400 hover:bg-accent-100 focus-visible:ring-accent-500/30",
};

type ListingBrowseMapLayoutProps = {
  mapProps: PropertyBrowseMapProps;
  accent?: ListingBrowseMapAccent;
  children: ReactNode;
};

export function ListingBrowseMapLayout({
  mapProps,
  accent = "blue",
  children,
}: ListingBrowseMapLayoutProps) {
  const [mobileMapOpen, setMobileMapOpen] = useState(false);

  useEffect(() => {
    if (!mobileMapOpen) return;
    const id = window.requestAnimationFrame(() => {
      window.dispatchEvent(new Event("resize"));
    });
    return () => window.cancelAnimationFrame(id);
  }, [mobileMapOpen]);

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(260px,420px)_minmax(0,1fr)]">
      <aside className="hidden min-w-0 lg:sticky lg:top-[calc(57px+4.5rem)] lg:block lg:self-start">
        <PropertyBrowseMap {...mapProps} />
      </aside>

      <div className="min-w-0">
        <div className="mb-3 lg:hidden">
          <button
            type="button"
            aria-expanded={mobileMapOpen}
            aria-controls="browse-mobile-map-panel"
            onClick={() => setMobileMapOpen((open) => !open)}
            className={[
              "flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold shadow-sm transition focus:outline-none focus-visible:ring-2",
              toggleBtnClass[accent],
            ].join(" ")}
          >
            <svg viewBox="0 0 24 24" className="size-5 shrink-0" aria-hidden="true">
              <path
                d="M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="9" r="2.5" fill="currentColor" />
            </svg>
            {mobileMapOpen ? "Hide map" : "View Available Map Properties"}
          </button>
        </div>

        {mobileMapOpen ? (
          <div
            id="browse-mobile-map-panel"
            className="mb-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft lg:hidden"
          >
            <PropertyBrowseMap {...mapProps} />
            <p className="border-t border-slate-100 px-3 py-2 text-center text-xs text-slate-500">
              Tap a pin for details · {mapProps.totalCount.toLocaleString()}{" "}
              {mapProps.resultNoun ?? "listings"} on this map
            </p>
          </div>
        ) : null}

        {children}
      </div>
    </div>
  );
}
