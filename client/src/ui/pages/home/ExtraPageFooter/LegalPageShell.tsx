import { Link } from "react-router-dom";

export function LegalSection({
  id,
  title,
  children,
}: {
  id?: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 border-b border-slate-200 py-8 last:border-b-0 sm:py-10">
      <h2 className="text-lg font-semibold tracking-tight text-brand-950 sm:text-xl">{title}</h2>
      <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-600 sm:text-[0.9375rem]">{children}</div>
    </section>
  );
}

export function LegalBulletList({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-2 pl-5 marker:text-accent-500">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export function LegalPageShell({
  eyebrow,
  title,
  effectiveDate,
  lastUpdated,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  effectiveDate: string;
  lastUpdated: string;
  intro: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <main className="bg-white">
      <section className="relative isolate overflow-hidden bg-brand-900">
        <div
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(184,155,114,0.18),transparent_55%)]"
          aria-hidden
        />
        <div className="relative mx-auto max-w-4xl px-4 py-12 sm:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">{eyebrow}</p>
          <h1 className="mt-3 text-balance text-3xl font-semibold tracking-tight !text-white sm:text-4xl">{title}</h1>
          <p className="mt-4 text-sm text-white/80">
            <span className="block sm:inline">Effective Date: {effectiveDate}</span>
            <span className="mx-2 hidden text-white/40 sm:inline" aria-hidden>
              |
            </span>
            <span className="block sm:inline">Last Updated: {lastUpdated}</span>
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
        <div className="prose-section mb-10 space-y-4 text-sm leading-relaxed text-slate-600 sm:text-[0.9375rem]">
          {intro}
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white px-5 shadow-sm sm:px-8">{children}</div>
        <p className="mt-10 text-center text-sm text-slate-500">
          <Link
            to="/Contact-us"
            className="font-semibold text-brand-800 underline decoration-brand-300 underline-offset-4 transition hover:text-brand-600 hover:decoration-brand-500"
          >
            Contact Us
          </Link>
          <span className="mx-2 text-slate-300" aria-hidden>
            ·
          </span>
          <Link to="/" className="font-semibold text-brand-800 underline decoration-brand-300 underline-offset-4 transition hover:text-brand-600 hover:decoration-brand-500">
            Back to home
          </Link>
        </p>
      </section>
    </main>
  );
}

export function AboutUsContactLink() {
  return (
    <p>
      If you have questions, concerns, or inquiries, please visit our{" "}
      <Link
        to="/contact-us"
        className="font-semibold text-brand-800 underline decoration-brand-300 underline-offset-4 transition hover:text-brand-600 hover:decoration-brand-500"
      >
        Contact Us
      </Link>{" "}
      page for official communication channels. Our team can assist with policy-related matters through the contact
      options listed there.
    </p>
  );
}
