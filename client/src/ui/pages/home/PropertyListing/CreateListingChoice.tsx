import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { phpUiUrl } from "../../../lib/phpUiBase";
import { clearUser, getStoredUser } from "../UserRegister/userAuth";

const LIST_ENDPOINT = phpUiUrl("/pages/home/PropertyListing/GetMyPropertyListings.php");

type ListPayload = {
  success?: boolean;
  message?: string;
  saleCount?: number;
  rentCount?: number;
  maxSaleListings?: number;
  maxRentListings?: number;
};

export function CreateListingChoice() {
  const navigate = useNavigate();
  const userEmail = getStoredUser()?.email ?? "";
  const [saleCount, setSaleCount] = useState(0);
  const [rentCount, setRentCount] = useState(0);
  const [maxSale, setMaxSale] = useState(2);
  const [maxRent, setMaxRent] = useState(2);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userEmail) {
      navigate("/user/login", { replace: true });
      return;
    }
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(LIST_ENDPOINT, { credentials: "include" });
        const raw = await res.text();
        const data = JSON.parse(raw) as ListPayload;
        if (res.status === 401) {
          if (!cancelled) {
            clearUser();
            navigate("/user/login", { replace: true });
          }
          return;
        }
        if (!res.ok || !data.success) {
          throw new Error(data.message ?? "Could not load listing limits.");
        }
        if (cancelled) return;
        setSaleCount(typeof data.saleCount === "number" ? data.saleCount : 0);
        setRentCount(typeof data.rentCount === "number" ? data.rentCount : 0);
        setMaxSale(typeof data.maxSaleListings === "number" ? data.maxSaleListings : 2);
        setMaxRent(typeof data.maxRentListings === "number" ? data.maxRentListings : 2);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [navigate, userEmail]);

  const saleFull = saleCount >= maxSale;
  const rentFull = rentCount >= maxRent;

  return (
    <main className="min-h-dvh bg-gradient-to-b from-slate-50 via-white to-slate-100 px-4 py-10">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-700/80">New listing</p>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">What are you listing?</h1>
            <p className="mt-2 text-sm text-slate-600">
              Choose <span className="font-semibold">For sell property</span> or <span className="font-semibold">For rent property</span>. Your account can hold up to {maxSale}{" "}
              sale and {maxRent} rent listings.
            </p>
          </div>
          <Link
            to="/property-listings"
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
          >
            ← Back
          </Link>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600 shadow-sm">Loading…</div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">{error}</div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            <article
              className={[
                "flex flex-col rounded-3xl border bg-white p-6 shadow-sm transition duration-300",
                saleFull ? "border-slate-200 opacity-60" : "border-slate-200 hover:-translate-y-1 hover:border-red-300 hover:shadow-lg",
              ].join(" ")}
            >
              <h2 className="text-lg font-bold text-slate-900">For sell property</h2>
              <p className="mt-2 flex-1 text-sm text-slate-600">
                List a home or lot for sale. Saved as <span className="font-mono text-xs">TypeClient = Sale</span> in{" "}
                <span className="font-semibold">saleclients</span> ({saleCount}/{maxSale} active; sold listings do not count).
              </p>
              {saleFull ? (
                <p className="mt-4 text-sm font-semibold text-amber-800">You have reached the maximum number of property listings allowed.</p>
              ) : null}
              {saleFull ? (
                <span className="mt-6 inline-flex h-11 cursor-not-allowed items-center justify-center rounded-xl bg-slate-200 px-4 text-sm font-semibold text-slate-500">
                  Continue — sell
                </span>
              ) : (
                <Link
                  to="/user/listing/new/sale"
                  className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-red-700 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-red-800"
                >
                  Continue — sell
                </Link>
              )}
            </article>

            <article
              className={[
                "flex flex-col rounded-3xl border bg-white p-6 shadow-sm transition duration-300",
                rentFull ? "border-slate-200 opacity-60" : "border-slate-200 hover:-translate-y-1 hover:border-violet-300 hover:shadow-lg",
              ].join(" ")}
            >
              <h2 className="text-lg font-bold text-slate-900">For rent property</h2>
              <p className="mt-2 flex-1 text-sm text-slate-600">
                List a rental. Saved as <span className="font-mono text-xs">TypeClient = Rent</span> in <span className="font-semibold">rentclients</span> ({rentCount}/{maxRent}{" "}
                used).
              </p>
              {rentFull ? (
                <p className="mt-4 text-sm font-semibold text-amber-800">You have reached the maximum number of property listings allowed.</p>
              ) : null}
              {rentFull ? (
                <span className="mt-6 inline-flex h-11 cursor-not-allowed items-center justify-center rounded-xl bg-slate-200 px-4 text-sm font-semibold text-slate-500">
                  Continue — rent
                </span>
              ) : (
                <Link
                  to="/user/listing/new/rent"
                  className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-violet-700 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-800"
                >
                  Continue — rent
                </Link>
              )}
            </article>
          </div>
        )}

        <p className="mt-8 text-center text-xs text-slate-500">
          Listings are tied to your account email and user id. Need to edit an existing post? Open it from{" "}
          <Link to="/property-listings" className="font-semibold text-red-700 underline">
            My property listings
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
