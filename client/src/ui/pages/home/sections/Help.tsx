import React from "react";
import { Link } from "react-router-dom";
import { Icon } from "../../../components/Icon";
import { LISTING_BROWSE_ROUTES } from "../../../lib/listingSearch";

type Card = {
  title: string;
  body: string;
  link: string;
  to: string;
  icon: "dollar" | "calculator" | "hand";
};

const cards: Card[] = [
  {
    title: "Verify property title",
    body: "Request the Transfer Certificate of Title and confirm ownership through the appropriate agencies before you complete a transaction. This helps protect you from disputes and unpaid obligations.",
    link: "Browse properties for sale",
    to: LISTING_BROWSE_ROUTES.sale,
    icon: "dollar"
  },
  {
    title: "Evaluate location and growth",
    body: "Research infrastructure projects, schools, hospitals, transportation access, and nearby commercial development. Strong location fundamentals support long-term property value in Davao del Sur.",
    link: "Find rental properties",
    to: LISTING_BROWSE_ROUTES.rent,
    icon: "calculator"
  },
  {
    title: "Compare market prices",
    body: "Review multiple listings and assess value based on location, lot area, property type, and amenities. Comparing options helps you avoid overpaying and choose the right investment.",
    link: "View recently sold properties",
    to: LISTING_BROWSE_ROUTES.justSold,
    icon: "hand"
  }
];

export function Help() {
  return (
    <section className="bg-white" aria-labelledby="investment-tips-heading">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <h2 id="investment-tips-heading" className="text-xl font-extrabold tracking-tight sm:text-2xl">
          Property Investment Tips for Buyers
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Purchasing property in Davao del Sur requires careful planning and due diligence. Use these essentials to
          compare opportunities, protect your investment, and make informed decisions whether you are buying, renting,
          selling, or investing.
        </p>

        <div className="mt-6 flex gap-2">
          {["Buying", "Renting", "Selling"].map((pill) => (
            <button
              key={pill}
              type="button"
              className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-soft hover:bg-slate-50"
            >
              {pill}
            </button>
          ))}
        </div>

        <div className="mt-7 grid gap-4 lg:grid-cols-3">
          {cards.map((c) => (
            <div key={c.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-sm font-extrabold tracking-tight sm:text-base">{c.title}</h3>
                  <p className="mt-2 text-sm text-slate-600">{c.body}</p>
                </div>
                <div className="grid size-12 place-items-center rounded-xl bg-slate-50 text-red-600 ring-1 ring-slate-200">
                  <Icon name={c.icon} className="size-6" />
                </div>
              </div>

              <Link
                to={c.to}
                className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-900 hover:underline"
              >
                {c.link} <Icon name="arrowRight" className="size-5" />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
