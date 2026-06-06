import React from "react";
import { Link } from "react-router-dom";
import { Icon } from "../../../components/Icon";

type FooterLink =
  | { label: string; to: string; highlight?: boolean; shortLabel?: string }
  | { label: string; href: string; highlight?: boolean; external?: boolean; shortLabel?: string };

type FooterSection = {
  title: string;
  links: FooterLink[];
};

const footerSections: FooterSection[] = [
  {
    title: "Company",
    links: [
      { label: "About us", to: "/about-us" },
      { label: "Contact Us", to: "/contact-us" },
      { label: "Careers", href: "#" },
      { label: "Accessibility", href: "#" },
      { label: "Feedback", href: "#" },
    ],
  },
  {
    title: "Partners",
    links: [
      { label: "Ad Choices", href: "#" },
      { label: "Advertise with us", href: "#" },
      { label: "Agent support", href: "#" },
      { label: "Home Made", href: "#" },
      { label: "Media room", href: "#" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Tech Blog", href: "#" },
      { label: "Agent Blog", href: "#" },
      { label: "Sitemap", href: "#" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", to: "/privacy-policy" },
      { label: "Terms of Service", to: "/terms-of-service" },
      {
        label: "Do Not Sell or Share My Personal Information",
        shortLabel: "Do Not Sell My Info",
        href: "#",
        highlight: true,
      },
    ],
  },
];

const footerLinkClass =
  "rounded px-0.5 py-0.5 text-slate-300 transition duration-200 hover:bg-white/5 hover:text-white hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-400";

function FooterNavLink({ link }: { link: FooterLink }) {
  const className = link.highlight
    ? `${footerLinkClass} text-amber-300 hover:text-amber-200`
    : footerLinkClass;

  const label = (
    <>
      {link.shortLabel ? (
        <>
          <span className="sm:hidden">{link.shortLabel}</span>
          <span className="hidden sm:inline">{link.label}</span>
        </>
      ) : (
        link.label
      )}
    </>
  );

  if ("to" in link) {
    return (
      <Link to={link.to} className={className}>
        {label}
      </Link>
    );
  }

  if (link.external) {
    return (
      <a href={link.href} className={className} target="_blank" rel="noopener noreferrer">
        {label}
      </a>
    );
  }

  return (
    <a href={link.href} className={className}>
      {label}
    </a>
  );
}

export function Footer() {
  return (
    <footer className="bg-brand-950 text-slate-200">
      <div className="mx-auto max-w-6xl px-3 py-5 sm:px-4 sm:py-8 lg:py-10">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4 sm:gap-6 sm:pb-6">
          <div className="flex items-center gap-1.5 sm:gap-3">
            {(["x", "linkedin", "instagram", "pinterest", "youtube"] as const).map((name) => (
              <a
                key={name}
                href="#"
                className="grid size-8 place-items-center rounded-full bg-white/10 text-white transition duration-200 hover:bg-white/15 sm:size-10"
                aria-label={name}
              >
                <Icon name={name} />
              </a>
            ))}
          </div>

          <div className="hidden items-center gap-2 sm:flex sm:gap-3">
            <span className="rounded-full bg-white/10 px-2.5 py-1.5 text-[10px] text-white/80 ring-1 ring-white/10 sm:px-3 sm:py-2 sm:text-xs">
              houselogic
            </span>
            <span className="rounded-full bg-white/10 px-2.5 py-1.5 text-[10px] text-white/80 ring-1 ring-white/10 sm:px-3 sm:py-2 sm:text-xs">
              .RealEstate
            </span>
          </div>
        </div>

        <nav
          className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4 sm:mt-6 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-6 lg:grid-cols-4 lg:gap-8"
          aria-label="Footer navigation"
        >
          {footerSections.map((section) => (
            <div key={section.title} className="min-w-0">
              <h3 className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/90 sm:text-xs sm:tracking-[0.14em]">
                {section.title}
              </h3>
              <ul className="mt-1.5 flex flex-wrap gap-x-2 gap-y-1 text-[11px] leading-snug sm:mt-2 sm:flex-col sm:gap-1.5 sm:text-sm">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <FooterNavLink link={link} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <p className="mt-4 border-t border-white/10 pt-3 text-[10px] text-slate-400 sm:mt-6 sm:pt-4 sm:text-xs">
          KibaUrsabia @2026
        </p>
      </div>
    </footer>
  );
}
