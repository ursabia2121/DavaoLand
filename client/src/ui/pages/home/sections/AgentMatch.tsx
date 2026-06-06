import React from "react";
import { Link } from "react-router-dom";
import { Icon } from "../../../components/Icon";
import { LISTING_BROWSE_ROUTES } from "../../../lib/listingSearch";
import attorneyPhoto from "../../../atty-img/attorney.jpg";

const credentials = [
  { value: "10+", label: "Years of real estate legal experience" },
  { value: "100+", label: "Property transactions successfully handled" },
  { value: "Many", label: "Clients assisted in buying and selling properties" }
];

const highlights = [
  "Title verification and due diligence for every transaction",
  "Contract review and closing support you can rely on",
  "Practical legal guidance tailored to Davao del Sur property deals"
];

export function AgentMatch() {
  return (
    <section className="bg-slate-50" aria-labelledby="legal-counsel-heading">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-10">
          <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:items-center">
            <div>
              <h2
                id="legal-counsel-heading"
                className="text-xl font-extrabold tracking-tight sm:text-2xl"
              >
                Trusted Real Estate Legal Counsel
              </h2>
              <p className="mt-2 text-sm text-slate-600 sm:text-[0.9375rem]">
                Buy and sell property with confidence—backed by experienced real estate legal guidance. Property
                transactions involve title checks, contracts, and regulatory requirements. Our dedicated real estate
                attorney helps you navigate each step with clarity—so you can focus on finding the right home, lot, or
                investment while your legal interests stay protected.
              </p>

              <ul className="mt-5 space-y-2.5">
                {highlights.map((item) => (
                  <li key={item} className="flex gap-2.5 text-sm text-slate-700">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-900 text-white">
                      <svg className="size-3" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                        <path
                          d="M2.5 6.2 5 8.7 9.5 3.8"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    {item}
                  </li>
                ))}
              </ul>

              <Link
                to={LISTING_BROWSE_ROUTES.sale}
                className="mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-900 px-6 text-sm font-semibold text-white shadow-soft hover:bg-brand-800"
              >
                Find For Sale Properties <Icon name="arrowRight" className="size-5" />
              </Link>
            </div>

            <aside className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5 sm:p-6" aria-labelledby="attorney-profile-heading">
              <div className="flex flex-col items-center text-center sm:flex-row sm:items-start sm:gap-5 sm:text-left">
                <img
                  src={attorneyPhoto}
                  alt="Reygie M. Tenajeros, real estate attorney"
                  className="size-28 shrink-0 rounded-2xl border border-slate-200 object-cover shadow-soft sm:size-32"
                />
                <div className="mt-4 sm:mt-0">
                  <h3 id="attorney-profile-heading" className="text-lg font-extrabold tracking-tight text-slate-900">
                    Reygie M. Tenajeros
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-red-600">Licensed real estate legal counsel</p>
                  <p className="mt-1 text-sm text-slate-600">
                    Advising buyers and sellers on title, contracts, and compliant property transfers across Davao del
                    Sur.
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                {credentials.map((item) => (
                  <div key={item.label} className="rounded-xl border border-slate-200 bg-white p-3 text-center sm:text-left">
                    <div className="text-lg font-extrabold text-brand-900">{item.value}</div>
                    <div className="mt-0.5 text-xs leading-snug text-slate-600">{item.label}</div>
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4">
                <h4 className="text-sm font-extrabold text-slate-900">Why clients trust this counsel</h4>
                <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
                  <li>Thorough review of titles, encumbrances, and seller documentation</li>
                  <li>Clear explanations of legal steps before you commit to a purchase or sale</li>
                  <li>Proven track record supporting residential, rental, and investment property deals</li>
                </ul>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
}
