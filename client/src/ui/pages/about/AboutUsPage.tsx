import { useEffect } from "react";
import { Link } from "react-router-dom";
import { brandBtnPrimary } from "../../lib/brand";

const marketDemand = [
  "Residential homes",
  "Apartment rentals",
  "Commercial spaces",
  "Boarding houses",
  "Investment properties",
  "Agricultural land",
  "Mixed-use developments",
];

const services = [
  {
    category: "For Sale Properties",
    purpose: "Browse available homes, lots, and investment properties",
    to: "/For-Sale",
  },
  {
    category: "Rental Listings",
    purpose: "Find apartments, boarding houses, and rental homes",
    to: "/For-Rent",
  },
  {
    category: "Property Listings",
    purpose: "Allow owners and agents to showcase properties",
    to: "/property-listings",
  },
  {
    category: "Sold Properties",
    purpose: "Display completed and successful transactions",
    to: "/Just-Sold",
  },
];

const buyerNeeds = [
  "First family homes",
  "Retirement properties",
  "Investment opportunities",
  "Commercial buildings",
  "Residential lots",
  "Agricultural land",
];

const renterTypes = ["Apartments", "Boarding houses", "Townhouses", "Rental homes", "Commercial rental spaces"];

const ownerSupport = [
  "Organized property displays",
  "Increased online visibility",
  "Local audience targeting",
  "Simplified listing management",
  "Better client exposure",
];

const transparencyValues = [
  "Accurate property details",
  "Updated listings",
  "Transparent communication",
  "Professional interactions",
  "Verified property information",
];

const marketTrends = [
  { trend: "Growing Residential Communities", impact: "Increased demand for family homes" },
  { trend: "Expanding Commercial Areas", impact: "More opportunities for business investments" },
  { trend: "Rising Rental Demand", impact: "Higher need for apartments and boarding houses" },
  {
    trend: "Infrastructure Development",
    impact: "Improved accessibility across cities and municipalities",
  },
  { trend: "Digital Property Search", impact: "More buyers now prefer online property platforms" },
];

const buyingTips = [
  {
    title: "Verify Property Documents",
    body: "Always check ownership documents, titles, and permits before proceeding with any transaction.",
  },
  {
    title: "Consider Accessibility",
    body: "Look at nearby schools, transportation, hospitals, and commercial establishments.",
  },
  {
    title: "Compare Property Prices",
    body: "Research market values in different areas to better understand pricing trends.",
  },
  {
    title: "Understand Community Development",
    body: "Future infrastructure projects can influence property value and long-term investment potential.",
  },
  {
    title: "Review Rental Terms Carefully",
    body: "Renters should always review contracts, payment terms, and maintenance agreements before signing.",
  },
];

const whyChoose = [
  "Easy property browsing",
  "Organized categories",
  "Local market focus",
  "Accessible online platform",
  "Growing property network",
  "User-friendly experience",
];

const localIdealFor = [
  "Family living",
  "Commercial development",
  "Student rentals",
  "Agricultural investments",
  "Long-term property appreciation",
];

const lookingAhead = [
  "Property search experience",
  "Listing management systems",
  "User accessibility",
  "Local property exposure",
  "Client support",
];

function SectionHeading({ eyebrow, title }: { eyebrow?: string; title: string }) {
  return (
    <div className="mb-6 sm:mb-8">
      {eyebrow ? (
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-600">{eyebrow}</p>
      ) : null}
      <h2 className="mt-1 text-xl font-semibold tracking-tight text-brand-950 sm:text-2xl">{title}</h2>
    </div>
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item} className="flex gap-2 text-sm text-slate-600 sm:text-[0.9375rem]">
          <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent-500" aria-hidden />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function AboutUsPage() {
  useEffect(() => {
    const prevTitle = document.title;
    document.title = "About Us | DavaoLand Connect";
    return () => {
      document.title = prevTitle;
    };
  }, []);

  return (
    <main className="bg-white">
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-brand-900">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(184,155,114,0.18),transparent_55%)]" aria-hidden />
        <div className="relative mx-auto max-w-6xl px-4 py-14 sm:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">About Us</p>
          <h1 className="mt-3 max-w-3xl text-balance text-3xl font-semibold tracking-tight !text-white sm:text-4xl">
            DavaoLand Connect
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
            DavaoLand Connect helps buyers, renters, and property owners in Davao del Sur find trusted real estate
            solutions, verified listings, and local market support.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/For-Sale" className={brandBtnPrimary}>
              Browse for sale
            </Link>
            <Link
              to="/For-Rent"
              className="inline-flex items-center justify-center rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/15"
            >
              View rentals
            </Link>
          </div>
        </div>
      </section>

      {/* Intro */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <div className="prose-section space-y-4 text-sm leading-relaxed text-slate-600 sm:text-[0.9375rem]">
          <p>
            DavaoLand Connect is a trusted real estate platform focused on helping buyers, renters, investors, and
            property owners connect with the right opportunities in Davao del Sur. We provide a simple and reliable way
            to explore residential, commercial, and rental properties while making the real estate process easier for
            local communities.
          </p>
          <p>
            Our goal is to create a modern property marketplace where clients can confidently search for homes,
            apartments, boarding houses, commercial spaces, and investment properties in one convenient platform. We
            believe real estate decisions should be supported by accurate listings, local expertise, and transparent
            communication.
          </p>
          <p>
            Davao del Sur continues to grow as one of the most promising locations in Mindanao. Families, professionals,
            and investors are looking for secure communities and strategic business locations. Because of this growing
            demand, we created a platform designed to help users discover opportunities that match their goals and
            budget.
          </p>
          <p>
            Whether you are searching for a family home, a rental property, or a place to start your business, DavaoLand
            Connect provides access to listings that support your next move.
          </p>
        </div>
      </section>

      {/* Mission */}
      <section className="border-y border-slate-200 bg-brand-50/60">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
          <SectionHeading title="Our Mission" />
          <div className="space-y-4 text-sm leading-relaxed text-slate-600 sm:text-[0.9375rem]">
            <p>
              Our mission is to make property searching in Davao del Sur more accessible, organized, and trustworthy for
              everyone. We aim to bridge the gap between property owners and potential clients by offering a
              user-friendly platform that simplifies every stage of the real estate journey.
            </p>
            <p>
              We understand that buying or renting a property is a major life decision. That is why we focus on creating
              a platform that values transparency, local knowledge, and long-term relationships.
            </p>
            <p>
              Through innovation and community-focused service, we continue to improve the way people discover and manage
              properties in Davao del Sur.
            </p>
          </div>
        </div>
      </section>

      {/* Why Davao del Sur */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <SectionHeading eyebrow="Local focus" title="Why We Focus on Davao del Sur" />
        <p className="mb-6 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-[0.9375rem]">
          Davao del Sur is one of the most active and developing areas in Mindanao. The province offers strong economic
          growth, accessible transportation, educational institutions, and expanding residential communities. Many
          people are relocating to the area for work, business, and family opportunities.
        </p>
        <p className="mb-4 text-sm font-medium text-brand-900">The local real estate market continues to grow because of increasing demand for:</p>
        <BulletList items={marketDemand} />
        <p className="mt-6 text-sm leading-relaxed text-slate-600 sm:text-[0.9375rem]">
          Our platform focuses on supporting this growth by connecting people with verified and updated property
          listings.
        </p>
      </section>

      {/* What we offer */}
      <section className="border-t border-slate-200 bg-slate-50/80">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
          <SectionHeading title="What We Offer" />
          <p className="mb-8 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-[0.9375rem]">
            At DavaoLand Connect, we provide different categories that help users quickly find the property type they
            need.
          </p>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[32rem] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-brand-900 text-white">
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide sm:px-5">Service category</th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide sm:px-5">Purpose</th>
                  </tr>
                </thead>
                <tbody>
                  {services.map((row, i) => (
                    <tr key={row.category} className={i % 2 === 0 ? "bg-white" : "bg-slate-50/80"}>
                      <td className="px-4 py-3 font-medium text-brand-900 sm:px-5">{row.category}</td>
                      <td className="px-4 py-3 text-slate-600 sm:px-5">{row.purpose}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <p className="mt-8 mb-4 text-sm font-medium text-brand-900">
            Explore our property categories:
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((s) => (
              <Link
                key={s.to}
                to={s.to}
                className="group rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-brand-200 hover:shadow-md"
              >
                <p className="text-sm font-semibold text-brand-900 group-hover:text-brand-700">{s.category}</p>
                <p className="mt-1 text-xs text-slate-500">{s.purpose}</p>
                <span className="mt-3 inline-flex text-xs font-semibold text-accent-600">View listings →</span>
              </Link>
            ))}
          </div>
          <p className="mt-6 text-sm text-slate-600">
            These categories are designed to help users save time while exploring properties that fit their specific
            needs.
          </p>
        </div>
      </section>

      {/* Buyers / Renters / Owners - 3 column on lg */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <div className="grid gap-8 lg:grid-cols-3">
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-semibold text-brand-950 sm:text-lg">Helping Buyers Find the Right Property</h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Buying a property requires careful planning and trusted information. We help buyers explore available
              listings with clear details and organized property categories.
            </p>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">We support users looking for:</p>
            <ul className="mt-3 space-y-2">
              {buyerNeeds.map((item) => (
                <li key={item} className="text-sm text-slate-600">
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              We understand that every buyer has different priorities. Our goal is to provide a smooth browsing
              experience that helps buyers make informed decisions.
            </p>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-semibold text-brand-950 sm:text-lg">Supporting Renters Across Davao del Sur</h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              The rental market in Davao del Sur continues to expand because of students, employees, and growing
              families relocating to the area. Finding a reliable rental property can be difficult without a trusted
              platform.
            </p>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">We help renters discover:</p>
            <ul className="mt-3 space-y-2">
              {renterTypes.map((item) => (
                <li key={item} className="text-sm text-slate-600">
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              By organizing listings into clear categories, users can compare available options more efficiently.
            </p>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-semibold text-brand-950 sm:text-lg">Helping Property Owners Reach More Clients</h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Property owners and agents need visibility to attract serious buyers and renters. Our listing platform helps
              property owners showcase available properties to a wider audience.
            </p>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">We support property owners by offering:</p>
            <ul className="mt-3 space-y-2">
              {ownerSupport.map((item) => (
                <li key={item} className="text-sm text-slate-600">
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              Many local sellers struggle to market their properties online effectively. We aim to solve that challenge by
              creating a platform that focuses specifically on the Davao del Sur market.
            </p>
          </article>
        </div>
      </section>

      {/* Transparency */}
      <section className="border-y border-slate-200 bg-brand-50/60">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
          <SectionHeading title="Our Commitment to Transparency" />
          <p className="mb-6 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-[0.9375rem]">
            Trust is important in real estate. We value honest communication and organized property information so users
            can browse with confidence. Our goal is not only to help users find properties but also to create a reliable
            online real estate environment.
          </p>
          <p className="mb-4 text-sm font-medium text-brand-900">We encourage:</p>
          <BulletList items={transparencyValues} />
        </div>
      </section>

      {/* Trends table */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <SectionHeading title="Real Estate Trends in Davao del Sur" />
        <p className="mb-8 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-[0.9375rem]">
          The real estate market in Davao del Sur continues to show strong growth due to urban development and
          infrastructure improvements. As more people move toward digital property searching, having a centralized
          online platform becomes increasingly important.
        </p>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[28rem] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100">
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-600 sm:px-5">
                    Real estate trend
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-600 sm:px-5">
                    Market impact
                  </th>
                </tr>
              </thead>
              <tbody>
                {marketTrends.map((row, i) => (
                  <tr key={row.trend} className={i % 2 === 0 ? "bg-white" : "bg-slate-50/80"}>
                    <td className="px-4 py-3 font-medium text-brand-900 sm:px-5">{row.trend}</td>
                    <td className="px-4 py-3 text-slate-600 sm:px-5">{row.impact}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Buying tips */}
      <section className="border-t border-slate-200 bg-slate-50/80">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
          <SectionHeading title="Things to Know About Buying or Renting in Davao del Sur" />
          <p className="mb-8 text-sm text-slate-600 sm:text-[0.9375rem]">
            Before purchasing or renting a property, there are several important factors to consider.
          </p>
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {buyingTips.map((tip, index) => (
              <li
                key={tip.title}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <span className="inline-flex size-8 items-center justify-center rounded-full bg-brand-900 text-sm font-semibold text-white">
                  {index + 1}
                </span>
                <h3 className="mt-3 text-sm font-semibold text-brand-950">{tip.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{tip.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Why choose + local expertise */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <SectionHeading title="Why Clients Choose Our Platform" />
            <p className="mb-4 text-sm text-slate-600 sm:text-[0.9375rem]">
              People choose our platform because we focus on simplicity, accessibility, and local real estate support.
            </p>
            <BulletList items={whyChoose} />
            <p className="mt-6 text-sm text-slate-600">
              We continue improving our system to provide a better experience for buyers, renters, and property owners
              across Davao del Sur.
            </p>
          </div>
          <div>
            <SectionHeading title="Local Expertise Matters" />
            <p className="mb-4 text-sm text-slate-600 sm:text-[0.9375rem]">
              Understanding the local market gives buyers and renters a major advantage. Different areas in Davao del Sur
              offer different opportunities depending on lifestyle, budget, and investment goals.
            </p>
            <p className="mb-4 text-sm font-medium text-brand-900">Some locations are ideal for:</p>
            <BulletList items={localIdealFor} />
            <p className="mt-6 text-sm text-slate-600">
              By focusing on the local market, we provide a more targeted experience compared to generic listing websites.
            </p>
          </div>
        </div>
      </section>

      {/* Long-term + looking ahead */}
      <section className="border-t border-slate-200 bg-brand-900 text-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
          <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">Building Long-Term Real Estate Connections</h2>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-white/85 sm:text-[0.9375rem]">
            Real estate is more than simply buying or selling property. It is about building communities, supporting
            families, and helping businesses grow. We believe strong client relationships are built through trust,
            consistency, and service. As Davao del Sur continues to develop, we remain committed to helping users discover
            opportunities that support their future goals.
          </p>

          <div className="mt-12 border-t border-white/15 pt-10">
            <h3 className="text-lg font-semibold">Looking Ahead</h3>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-white/85">
              As technology continues to shape the real estate industry, we aim to provide better tools, updated
              listings, and a more convenient experience for users throughout Davao del Sur.
            </p>
            <p className="mt-4 text-sm font-medium text-accent-400">We are continuously working to improve:</p>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {lookingAhead.map((item) => (
                <li key={item} className="flex gap-2 text-sm text-white/85">
                  <span className="text-accent-400" aria-hidden>
                    ✓
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm text-white/80">
              Our long-term vision is to become one of the most trusted local real estate platforms in Mindanao.
            </p>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-brand-50 to-white p-8 text-center shadow-soft sm:p-10">
          <h2 className="text-xl font-semibold text-brand-950 sm:text-2xl">Final Thoughts on DavaoLand Connect</h2>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-[0.9375rem]">
            DavaoLand Connect was built to support the growing real estate needs of Davao del Sur by connecting buyers,
            renters, property owners, and investors in one accessible platform. Through organized listings, local market
            understanding, and transparent service, we continue helping users explore real estate opportunities with
            confidence.
          </p>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-[0.9375rem]">
            Whether you are searching for your next home, looking for a rental property, or planning to list your
            property online, our platform is committed to helping you navigate the real estate market more efficiently
            and effectively.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/For-Sale" className={brandBtnPrimary}>
              Explore properties
            </Link>
            <Link
              to="/property-listings"
              className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-brand-900 shadow-sm transition hover:border-brand-200 hover:bg-brand-50"
            >
              List your property
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
