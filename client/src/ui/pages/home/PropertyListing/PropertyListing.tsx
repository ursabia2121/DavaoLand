import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { phpUiUrl } from "../../../lib/phpUiBase";
import { formatLotPricePeso, imageUrlFromStoredListing, nonEmptySaleField } from "../../../lib/saleListingShared";
import { clearUser, getStoredUser, getUserAuthChangedEventName } from "../UserRegister/userAuth";

const LIST_ENDPOINT = phpUiUrl("/pages/home/PropertyListing/GetMyPropertyListings.php");
const DELETE_ENDPOINT = phpUiUrl("/pages/home/PropertyListing/DeleteMyPropertyListing.php");
const MARK_SOLD_ENDPOINT = phpUiUrl("/pages/home/PropertyListing/MarkMyPropertySold.php");

export type MyPropertyListingRow = {
  id: string | number;
  TypeClient?: string | null;
  FeaturedImage?: string | null;
  PropertyType?: string | null;
  LotPrice?: string | number | null;
  FullAddress?: string | null;
  City?: string | null;
  Province?: string | null;
  LotSize?: string | number | null;
  LotSizeUnit?: string | null;
  Bedroom?: string | number | null;
  CR?: string | number | null;
  LastActivity?: string | null;
  FeaturedListing?: string | number | null;
  Sold?: string | null;
  Status?: string | null;
  StatusRemarks?: string | null;
  _sourceTable?: string;
  _expectedType?: string;
};

export type SaleListingApprovalStatus = "Pending" | "Approved" | "Disapproved";

export function normalizeSaleApprovalStatus(status?: string | null): SaleListingApprovalStatus {
  const s = (status ?? "").trim().toLowerCase();
  if (s === "pending") return "Pending";
  if (s === "disapproved") return "Disapproved";
  return "Approved";
}

export function isSaleListingPublic(row: MyPropertyListingRow): boolean {
  if (listingKind(row) !== "Sale") return true;
  return normalizeSaleApprovalStatus(row.Status) === "Approved";
}

type FilterTab = "all" | "Sale" | "Rent" | "sold";

function listingKind(row: MyPropertyListingRow): "Sale" | "Rent" {
  const t = (row.TypeClient ?? row._expectedType ?? "").trim();
  return t === "Rent" ? "Rent" : "Sale";
}

function formatActivity(value: string | null | undefined): string {
  if (!value || !String(value).trim()) return "—";
  return String(value);
}

function isPropertySold(row: MyPropertyListingRow): boolean {
  if (listingKind(row) !== "Sale") return false;
  const s = (row.Sold ?? "").trim().toUpperCase();
  return s === "YES" || s === "1";
}

function countActiveSaleListings(rows: MyPropertyListingRow[]): number {
  return rows.filter((r) => listingKind(r) === "Sale" && !isPropertySold(r)).length;
}

export function PropertyListing() {
  const navigate = useNavigate();
  const [authEmail, setAuthEmail] = useState<string | null>(() => getStoredUser()?.email ?? null);
  const [listings, setListings] = useState<MyPropertyListingRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<FilterTab>("all");
  const [deleteTarget, setDeleteTarget] = useState<MyPropertyListingRow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [soldTarget, setSoldTarget] = useState<MyPropertyListingRow | null>(null);
  const [isMarkingSold, setIsMarkingSold] = useState(false);
  const [saleQuota, setSaleQuota] = useState({ used: 0, max: 2 });
  const [rentQuota, setRentQuota] = useState({ used: 0, max: 2 });

  useEffect(() => {
    const sync = () => setAuthEmail(getStoredUser()?.email ?? null);
    const ev = getUserAuthChangedEventName();
    window.addEventListener("storage", sync);
    window.addEventListener(ev, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(ev, sync);
    };
  }, []);

  const loadListings = useCallback(async () => {
    if (!getStoredUser()) {
      setListings([]);
      setSaleQuota({ used: 0, max: 2 });
      setRentQuota({ used: 0, max: 2 });
      setIsLoading(false);
      setError("");
      return;
    }
    setIsLoading(true);
    setError("");
    try {
      const res = await fetch(LIST_ENDPOINT, { credentials: "include" });
      const raw = await res.text();
      let data: {
        success?: boolean;
        message?: string;
        listings?: MyPropertyListingRow[];
        saleCount?: number;
        rentCount?: number;
        maxSaleListings?: number;
        maxRentListings?: number;
      };
      try {
        data = JSON.parse(raw) as typeof data;
      } catch {
        throw new Error("Server returned invalid data. Check that Apache/PHP is running.");
      }
      if (res.status === 401) {
        clearUser();
        setAuthEmail(null);
        setListings([]);
        setSaleQuota({ used: 0, max: 2 });
        setRentQuota({ used: 0, max: 2 });
        setError("");
        return;
      }
      if (!res.ok || !data.success || !Array.isArray(data.listings)) {
        throw new Error(data.message ?? "Could not load listings.");
      }
      const rows = data.listings ?? [];
      setListings(rows);
      setSaleQuota({
        used: typeof data.saleCount === "number" ? data.saleCount : countActiveSaleListings(rows),
        max: typeof data.maxSaleListings === "number" ? data.maxSaleListings : 2,
      });
      setRentQuota({
        used: typeof data.rentCount === "number" ? data.rentCount : rows.filter((r) => listingKind(r) === "Rent").length,
        max: typeof data.maxRentListings === "number" ? data.maxRentListings : 2,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load listings.");
      setListings([]);
      setSaleQuota({ used: 0, max: 2 });
      setRentQuota({ used: 0, max: 2 });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadListings();
  }, [loadListings, authEmail]);

  const filtered = useMemo(() => {
    if (filter === "all") return listings;
    if (filter === "sold") return listings.filter((row) => isPropertySold(row));
    return listings.filter((row) => listingKind(row) === filter);
  }, [listings, filter]);

  const soldCount = useMemo(() => listings.filter((row) => isPropertySold(row)).length, [listings]);

  async function confirmMarkSold() {
    if (!soldTarget) return;
    const id = Number(soldTarget.id);
    setIsMarkingSold(true);
    try {
      const res = await fetch(MARK_SOLD_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ id }),
      });
      const raw = await res.text();
      const data = JSON.parse(raw) as {
        success?: boolean;
        message?: string;
        Sold?: string;
        saleCount?: number;
        maxSaleListings?: number;
      };
      if (res.status === 401) {
        clearUser();
        setAuthEmail(null);
        setError("");
        setSoldTarget(null);
        return;
      }
      if (!res.ok || !data.success) {
        throw new Error(data.message ?? "Could not mark property as sold.");
      }
      setListings((prev) =>
        prev.map((row) => (Number(row.id) === id && listingKind(row) === "Sale" ? { ...row, Sold: data.Sold ?? "Yes" } : row)),
      );
      setSaleQuota((prev) => ({
        used:
          typeof data.saleCount === "number"
            ? data.saleCount
            : Math.max(0, prev.used - (soldTarget && !isPropertySold(soldTarget) ? 1 : 0)),
        max: typeof data.maxSaleListings === "number" ? data.maxSaleListings : prev.max,
      }));
      setSoldTarget(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to mark as sold.");
    } finally {
      setIsMarkingSold(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const id = Number(deleteTarget.id);
    const type = listingKind(deleteTarget);
    setIsDeleting(true);
    try {
      const res = await fetch(DELETE_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ id, type }),
      });
      const raw = await res.text();
      const data = JSON.parse(raw) as { success?: boolean; message?: string };
      if (res.status === 401) {
        clearUser();
        setAuthEmail(null);
        setError("");
        setDeleteTarget(null);
        return;
      }
      if (!res.ok || !data.success) {
        throw new Error(data.message ?? "Could not delete listing.");
      }
      setDeleteTarget(null);
      await loadListings();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Delete failed.");
    } finally {
      setIsDeleting(false);
    }
  }

  function viewDetailsPath(row: MyPropertyListingRow): string {
    const kind = listingKind(row);
    const id = encodeURIComponent(String(row.id));
    if (kind === "Sale" && !isSaleListingPublic(row)) {
      return `/property-listings/view/Sale/${id}`;
    }
    if (kind === "Sale") {
      return `/For-Sale/${id}`;
    }
    return `/property-listings/view/${kind}/${id}`;
  }

  if (!authEmail) {
    return (
      <main className="min-h-dvh bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-16 text-center">
          <h1 className="text-2xl font-extrabold text-slate-900">My property listings</h1>
          <p className="mx-auto mt-3 max-w-md text-sm text-slate-600">Log in to view and manage the sale and rent listings tied to your account.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to="/user/login"
              className="inline-flex h-11 items-center justify-center rounded-xl bg-red-700 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-red-800"
            >
              Log in
            </Link>
            <Link
              to="/user/register"
              className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-6 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
            >
              Sign up
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Dashboard</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">My property listings</h1>
            <p className="mt-2 max-w-xl text-sm text-slate-600">
              Manage every sale and rental you have posted. Only listings that match your logged-in email are shown here.
            </p>
            <p className="mt-2 text-xs font-medium text-slate-500">
              Active listing limits: <span className="text-slate-800">{saleQuota.used}</span> / {saleQuota.max} for sale (
              <span className="font-mono">saleclients</span>, sold listings excluded) ·
              <span className="text-slate-800"> {rentQuota.used}</span> / {rentQuota.max} for rent (
              <span className="font-mono">rentclients</span>).
            </p>
          </div>
          <Link
            to="/user/listing/new"
            className="inline-flex h-11 items-center justify-center rounded-xl bg-red-700 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-800 hover:shadow-md active:scale-[0.99]"
          >
            Create property listing
          </Link>
        </div>

        <div className="mt-8 flex flex-wrap gap-2">
          {(
            [
              ["all", "All"],
              ["Sale", "For sale"],
              ["Rent", "For rent"],
              ["sold", "Sold property"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={[
                "rounded-full px-4 py-2 text-sm font-semibold transition",
                filter === key
                  ? key === "sold"
                    ? "bg-emerald-800 text-white shadow-sm"
                    : "bg-slate-900 text-white shadow-sm"
                  : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100",
              ].join(" ")}
            >
              {label}
              {key === "sold" && soldCount > 0 ? (
                <span className="ml-1.5 inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-white/20 px-1.5 text-[10px] font-bold">
                  {soldCount}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-600 shadow-sm">Loading your listings…</div>
        ) : error ? (
          <div className="mt-10 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
            {error}
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void loadListings()}
                className="rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-rose-900 ring-1 ring-rose-200"
              >
                Try again
              </button>
              <Link to="/user/login" className="text-sm font-semibold text-rose-900 underline">
                Log in again
              </Link>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-sm transition hover:border-slate-400">
            <p className="text-lg font-semibold text-slate-900">
              {filter === "sold" ? "No sold properties yet" : "You do not have any property listings yet."}
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              {filter === "sold"
                ? "When you mark a for-sale listing as sold, it will appear here with a SOLD badge."
                : "When you publish a home for sale or for rent, it will appear in this dashboard with quick actions to view, edit, or remove it."}
            </p>
            {filter !== "sold" ? (
              <Link
                to="/user/listing/new"
                className="mt-8 inline-flex h-11 items-center justify-center rounded-xl bg-red-700 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-red-800"
              >
                Create property listing
              </Link>
            ) : null}
          </div>
        ) : (
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((row) => {
              const id = String(row.id);
              const kind = listingKind(row);
              const img = imageUrlFromStoredListing(row.FeaturedImage, kind);
              const price = formatLotPricePeso(row.LotPrice);
              const propType = nonEmptySaleField(row.PropertyType ?? "") || "Property";
              const addr = nonEmptySaleField(row.FullAddress ?? "");
              const cityLine = [nonEmptySaleField(row.City ?? ""), nonEmptySaleField(row.Province ?? "")]
                .filter(Boolean)
                .join(", ");
              const featured =
                row.FeaturedListing !== undefined && row.FeaturedListing !== null && String(row.FeaturedListing).trim() !== "" && String(row.FeaturedListing) !== "0";
              const sold = isPropertySold(row);
              const approvalStatus = kind === "Sale" ? normalizeSaleApprovalStatus(row.Status) : null;
              const showSoldAction = kind === "Sale" && !sold && approvalStatus === "Approved";

              return (
                <li key={`${kind}-${id}`}>
                  <article
                    className={[
                      "group flex h-full flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition duration-300",
                      sold
                        ? "border-emerald-200/80 bg-slate-50/80 hover:border-emerald-300 hover:shadow-md"
                        : "border-slate-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg",
                    ].join(" ")}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                      {img ? (
                        <img
                          src={img}
                          alt=""
                          className={[
                            "h-full w-full object-cover transition duration-500",
                            sold ? "opacity-60 saturate-[0.85]" : "group-hover:scale-[1.03]",
                          ].join(" ")}
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-slate-400">No photo</div>
                      )}
                      {sold ? <div className="pointer-events-none absolute inset-0 bg-slate-900/15" aria-hidden /> : null}
                      {sold ? (
                        <div className="pointer-events-none absolute right-0 top-0 z-10 h-24 w-24 overflow-hidden" aria-hidden>
                          <span className="absolute right-[-2.75rem] top-[1.35rem] block w-36 rotate-45 bg-emerald-700 py-1 text-center text-[10px] font-extrabold uppercase tracking-[0.2em] text-white shadow-md">
                            Sold
                          </span>
                        </div>
                      ) : null}
                      <div className="absolute left-3 top-3 z-10 flex flex-wrap gap-2">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white ${kind === "Rent" ? "bg-violet-700" : sold ? "bg-slate-600" : "bg-red-700"}`}
                        >
                          {kind}
                        </span>
                        {sold ? (
                          <span className="rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
                            Sold
                          </span>
                        ) : null}
                        {!sold && featured ? (
                          <span className="rounded-full bg-amber-400/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-950">Featured</span>
                        ) : null}
                        {!sold && approvalStatus === "Pending" ? (
                          <span className="rounded-full bg-amber-500 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                            Pending approval
                          </span>
                        ) : null}
                        {!sold && approvalStatus === "Disapproved" ? (
                          <span className="rounded-full bg-rose-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                            Disapproved
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <div className={["flex flex-1 flex-col gap-2 p-4", sold ? "opacity-95" : ""].join(" ")}>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{propType}</p>
                      <p className={`text-lg font-bold ${sold ? "text-slate-600 line-through decoration-emerald-700/40" : "text-slate-900"}`}>{price}</p>
                      {addr ? <p className="line-clamp-2 text-sm text-slate-700">{addr}</p> : null}
                      {cityLine ? <p className="text-xs text-slate-500">{cityLine}</p> : null}
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
                        {row.Bedroom !== undefined && row.Bedroom !== null && `${row.Bedroom}`.trim() !== "" ? <span>{`${row.Bedroom} BR`}</span> : null}
                        {row.CR !== undefined && row.CR !== null && `${row.CR}`.trim() !== "" ? <span>{`${row.CR} bath`}</span> : null}
                        {row.LotSize !== undefined && row.LotSize !== null && `${row.LotSize}`.trim() !== "" ? (
                          <span>
                            {`${row.LotSize}`}
                            {row.LotSizeUnit ? ` ${row.LotSizeUnit}` : ""}
                          </span>
                        ) : null}
                      </div>
                      <p className="text-[11px] text-slate-400">Last activity: {formatActivity(row.LastActivity)}</p>
                      {approvalStatus === "Pending" ? (
                        <p className="text-xs text-amber-800">
                          Waiting for admin approval. Your listing is not public yet; an admin may contact you to verify
                          details.
                        </p>
                      ) : null}
                      {approvalStatus === "Disapproved" && row.StatusRemarks?.trim() ? (
                        <p className="text-xs text-rose-800">Admin note: {row.StatusRemarks.trim()}</p>
                      ) : null}
                      <div className="mt-auto flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                        <Link
                          to={viewDetailsPath(row)}
                          className="inline-flex flex-1 min-w-[6rem] items-center justify-center rounded-lg bg-slate-900 px-3 py-2 text-center text-xs font-semibold text-white transition hover:bg-slate-800"
                        >
                          View details
                        </Link>
                        <button
                          type="button"
                          onClick={() => navigate(`/user/listing/edit/${kind}/${id}`)}
                          className="inline-flex flex-1 min-w-[6rem] items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-50"
                        >
                          Edit / Update
                        </button>
                        {showSoldAction ? (
                          <button
                            type="button"
                            onClick={() => setSoldTarget(row)}
                            className="inline-flex flex-1 min-w-[6rem] items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
                          >
                            Sold
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(row)}
                          className="inline-flex flex-1 min-w-[6rem] items-center justify-center rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 transition hover:bg-rose-100"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {soldTarget ? (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/50 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sold-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 id="sold-title" className="text-lg font-bold text-slate-900">
              Mark as sold?
            </h2>
            <p className="mt-2 text-sm text-slate-600">Are you sure your property has been sold?</p>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setSoldTarget(null)}
                disabled={isMarkingSold}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void confirmMarkSold()}
                disabled={isMarkingSold}
                className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                {isMarkingSold ? "Updating…" : "Yes"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {deleteTarget ? (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/50 p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="delete-title">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 id="delete-title" className="text-lg font-bold text-slate-900">
              Delete this listing?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              This removes the {listingKind(deleteTarget) === "Rent" ? "rental" : "sale"} listing and its uploaded images. This action cannot be undone.
            </p>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void confirmDelete()}
                disabled={isDeleting}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {isDeleting ? "Deleting…" : "Delete listing"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
