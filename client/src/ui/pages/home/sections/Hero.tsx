import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "../../../components/Icon";
import { browseRouteForHeroTab, LISTING_SEARCH_QUERY_KEY } from "../../../lib/listingSearch";

const tabs = ["Sell", "Rent", "Pre-approval", "Just sold"] as const;
type Tab = (typeof tabs)[number];

export function Hero() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("Sell");
  const [query, setQuery] = useState("");

  const placeholder = useMemo(() => {
    switch (tab) {
      case "Sell":
        return "City, address, Lot size, ZIP";
      case "Rent":
        return "City, Address, Available Units, ZIP";
      case "Pre-approval":
        return "Start with your ZIP code";
      case "Just sold":
        return "City or ZIP";
    }
  }, [tab]);

  function handleSearch() {
    const route = browseRouteForHeroTab(tab);
    if (!route) return;
    const q = query.trim();
    const path = q ? `${route}?${LISTING_SEARCH_QUERY_KEY}=${encodeURIComponent(q)}` : route;
    navigate(path);
  }

  return (
    <section className="relative isolate overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <img
          src="/images/hero-banner.jpg"
          alt="Real estate properties in Davao del Sur"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-brand-950/85 via-brand-900/45 to-white" />
      </div>

      <div className="mx-auto max-w-6xl px-4 pt-12 sm:pt-16">
        <div className="mx-auto max-w-3xl text-center text-white">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
            Real Estate Davao del Sur
          </p>
          <h1 className="mt-3 text-balance text-4xl font-extrabold tracking-tight !text-slate-50 drop-shadow-[0_2px_10px_rgba(15,26,20,0.45)] sm:text-5xl">
            Find Trusted Properties with DavaoLand Connect
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-white/80 sm:text-base">
            Looking for properties in Davao del Sur? DavaoLand Connect helps buyers, sellers, investors, and renters
            discover verified real estate opportunities across the province—from residential homes and commercial
            properties to beach lots and farm lots—with trusted listings and local market expertise.
          </p>
        </div>

        <div className="mx-auto mt-8 max-w-4xl rounded-2xl bg-white/10 p-4 shadow-soft ring-1 ring-white/15 backdrop-blur">
          <div className="flex flex-wrap items-center justify-center gap-3 px-2 text-sm text-white/80">
            {tabs.map((t) => {
              const active = t === tab;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={[
                    "relative px-1.5 py-2 transition",
                    active ? "text-white" : "hover:text-white"
                  ].join(" ")}
                >
                  <span className="font-medium">{t}</span>
                  {active ? <span className="absolute inset-x-0 -bottom-1 h-0.5 rounded-full bg-accent-500" /> : null}
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative grow">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                <Icon name="pin" className="size-5" />
              </span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSearch();
                  }
                }}
                className="h-12 w-full rounded-full bg-white pl-12 pr-4 text-sm text-slate-900 placeholder:text-slate-500 shadow-soft ring-1 ring-slate-200 focus:ring-2 focus:ring-brand-700"
                placeholder={placeholder}
              />
            </div>
            <button
              type="button"
              onClick={handleSearch}
              disabled={tab === "Pre-approval"}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-900 px-6 text-sm font-semibold text-white shadow-soft transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Search <Icon name="search" className="size-5" />
            </button>
          </div>
        </div>

        <div className="h-10 sm:h-14" />
      </div>
    </section>
  );
}
