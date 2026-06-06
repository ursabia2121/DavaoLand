import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AdminPageShell } from "./AdminLayout";
import { phpUiUrl } from "../lib/phpUiBase";

type StatCard = {
  title: string;
  value: string;
  subtitle: string;
  accent: string;
  icon: "eye" | "chart" | "home" | "mail";
};

type FinanceRow = {
  id: number;
  date: string;
  owner: string;
  location: string;
  propertyType: string;
  price: string;
  leadCategory: string;
  status: string;
};

type FinanceSummary = {
  totalSalePropertyValue: string;
  soldPropertyValue: string;
  activeListingsValue: string;
  estimatedRevenue: string;
  totalSoldProperties: string;
};

type DashboardPayload = {
  stats?: {
    visitorsToday?: { unique?: number; pageViews?: number };
    salesLeadsToday?: number;
    saleListingsTotal?: number;
    rentalLeadsToday?: number;
    rentListingsTotal?: number;
    inquiriesToday?: number;
  };
  finance?: {
    rows?: FinanceRow[];
    formatted?: FinanceSummary;
    footer?: { transactionsToday?: number; totalListings?: number };
  };
};

function formatCount(n: number): string {
  return n.toLocaleString("en-US");
}

const statCardTemplate: Omit<StatCard, "value" | "subtitle">[] = [
  {
    title: "Website Visitors (Today)",
    accent: "from-sky-100 to-blue-50 text-sky-700",
    icon: "eye",
  },
  {
    title: "Sales Leads (Today)",
    accent: "from-blue-100 to-cyan-50 text-blue-700",
    icon: "chart",
  },
  {
    title: "Rental Leads (Today)",
    accent: "from-cyan-100 to-sky-50 text-cyan-700",
    icon: "home",
  },
  {
    title: "Total Inquiries (Today)",
    accent: "from-indigo-100 to-blue-50 text-indigo-700",
    icon: "mail",
  },
];

const financeMetricLabels: { key: keyof FinanceSummary; label: string }[] = [
  { key: "totalSalePropertyValue", label: "Total Sale Property Value" },
  { key: "soldPropertyValue", label: "Sold Property Value" },
  { key: "activeListingsValue", label: "Active Listings Value" },
  { key: "estimatedRevenue", label: "Estimated Revenue (3%)" },
  { key: "totalSoldProperties", label: "Total Sold Properties" },
];

export function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<DashboardPayload | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(phpUiUrl("/admin/GetDashboardStats.php"), { credentials: "include" });
      const raw = await res.text();
      const json = JSON.parse(raw) as { success?: boolean; message?: string } & DashboardPayload;
      if (!res.ok || !json.success) {
        throw new Error(json.message ?? "Failed to load dashboard stats.");
      }
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load dashboard.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
    const interval = window.setInterval(() => void loadStats(), 60_000);
    return () => window.clearInterval(interval);
  }, [loadStats]);

  const stats = data?.stats;
  const finance = data?.finance;
  const statCards: StatCard[] = [
    {
      ...statCardTemplate[0],
      value: formatCount(stats?.visitorsToday?.unique ?? 0),
      subtitle: `Page views: ${formatCount(stats?.visitorsToday?.pageViews ?? 0)}`,
    },
    {
      ...statCardTemplate[1],
      value: formatCount(stats?.saleListingsTotal ?? 0),
      subtitle: `New today: ${formatCount(stats?.salesLeadsToday ?? 0)}`,
    },
    {
      ...statCardTemplate[2],
      value: formatCount(stats?.rentListingsTotal ?? 0),
      subtitle: `New today: ${formatCount(stats?.rentalLeadsToday ?? 0)}`,
    },
    {
      ...statCardTemplate[3],
      value: formatCount(stats?.inquiriesToday ?? 0),
      subtitle: "Mail inquiries received",
    },
  ];

  const financeRows = finance?.rows ?? [];
  const financeFormatted = finance?.formatted;
  const footer = finance?.footer;

  return (
    <AdminPageShell title="Dashboard">
      <section className="mt-6 space-y-6 sm:mt-7 sm:space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-700">Today&apos;s data</h2>
          <button
            type="button"
            onClick={() => void loadStats()}
            disabled={loading}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
          >
            {loading ? "Refreshing…" : "Refresh"}
          </button>
        </div>

        {error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>
        ) : null}

        <div>
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 2xl:grid-cols-4">
            {statCards.map((card) => (
              <div
                key={card.title}
                className={`rounded-2xl border border-white/60 bg-gradient-to-br ${card.accent} p-4 shadow-sm sm:rounded-3xl sm:p-5`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-700">{card.title}</p>
                    <p className="mt-3 text-3xl font-semibold leading-none text-slate-950 sm:text-4xl xl:text-5xl">
                      {loading && !data ? "—" : card.value}
                    </p>
                    <p className="mt-3 text-sm font-medium text-slate-700">{card.subtitle}</p>
                  </div>
                  <div className="mt-1 shrink-0">{renderStatIcon(card.icon)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="mb-4 text-lg font-semibold text-slate-700">Finance data</h2>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm sm:rounded-3xl">
            <div className="overflow-x-auto">
              <table className="min-w-[760px] text-left text-sm lg:min-w-[900px]">
                <thead className="bg-[#0f4c81] text-white">
                  <tr>
                    {["Date Posted", "Owner", "Lot or Land Loc.", "Property Type", "Price/Rent", "Lead Category", "Status", "Action"].map(
                      (heading) => (
                        <th key={heading} className="whitespace-nowrap px-3 py-3.5 font-medium sm:px-5 sm:py-4">
                          {heading}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {loading && financeRows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-5 py-8 text-center text-slate-500">
                        Loading sale listings…
                      </td>
                    </tr>
                  ) : financeRows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-5 py-8 text-center text-slate-500">
                        No sale listings found.
                      </td>
                    </tr>
                  ) : (
                    financeRows.map((row) => (
                      <tr key={row.id} className="text-slate-700">
                        <td className="whitespace-nowrap px-3 py-3.5 sm:px-5 sm:py-4">{row.date}</td>
                        <td className="whitespace-nowrap px-3 py-3.5 sm:px-5 sm:py-4">{row.owner}</td>
                        <td className="max-w-[200px] truncate px-3 py-3.5 sm:px-5 sm:py-4" title={row.location}>
                          {row.location}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5 sm:px-5 sm:py-4">{row.propertyType}</td>
                        <td className="whitespace-nowrap px-3 py-3.5 font-medium text-slate-900 sm:px-5 sm:py-4">{row.price}</td>
                        <td className="whitespace-nowrap px-3 py-3.5 sm:px-5 sm:py-4">{row.leadCategory}</td>
                        <td className="whitespace-nowrap px-3 py-3.5 sm:px-5 sm:py-4">
                          <span
                            className={[
                              "rounded-full px-3 py-1 text-xs font-semibold",
                              row.status === "Sold" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-700",
                            ].join(" ")}
                          >
                            {row.status}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5 sm:px-5 sm:py-4">
                          <Link
                            to="/admin/clients"
                            className="font-medium text-[#0f4c81] hover:underline"
                          >
                            Manage
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot className="bg-[#0f4c81] text-white">
                  <tr>
                    <td colSpan={4} className="px-3 py-3.5 font-medium sm:px-5 sm:py-4">
                      Sold listings updated today: {formatCount(footer?.transactionsToday ?? 0)}
                    </td>
                    <td colSpan={4} className="px-3 py-3.5 font-medium sm:px-5 sm:py-4">
                      Total sale property listings: {formatCount(footer?.totalListings ?? 0)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {financeMetricLabels.map(({ key, label }) => (
              <div
                key={key}
                className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-4 shadow-sm sm:rounded-3xl"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
                <p className="mt-2 text-xl font-semibold text-slate-950 sm:text-2xl">
                  {loading && !financeFormatted ? "—" : (financeFormatted?.[key] ?? "—")}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </AdminPageShell>
  );
}

function renderStatIcon(icon: StatCard["icon"]) {
  switch (icon) {
    case "eye":
      return <EyeFilledIcon />;
    case "chart":
      return <ChartUpIcon />;
    case "home":
      return <HomeBadgeIcon />;
    case "mail":
      return <MailTrayIcon />;
    default:
      return null;
  }
}

function EyeFilledIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-8 w-8 sm:h-10 sm:w-10" fill="none" aria-hidden="true">
      <path d="M2.8 12s3.2-5 9.2-5 9.2 5 9.2 5-3.2 5-9.2 5-9.2-5-9.2-5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="2.4" fill="currentColor" />
    </svg>
  );
}

function ChartUpIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-8 w-8 sm:h-10 sm:w-10" fill="none" aria-hidden="true">
      <path d="M5 18h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="m7 15 3-3 3 2 4-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17 8h2v2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function HomeBadgeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-8 w-8 sm:h-10 sm:w-10" fill="none" aria-hidden="true">
      <path d="M4 11.5 12 5l8 6.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 10.5V19h12v-8.5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M10 19v-4h4v4" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

function MailTrayIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-8 w-8 sm:h-10 sm:w-10" fill="none" aria-hidden="true">
      <path d="M4 8.5h16v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5v-9Z" stroke="currentColor" strokeWidth="1.8" />
      <path d="m4 9 7.1 5a1.5 1.5 0 0 0 1.8 0L20 9" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}
