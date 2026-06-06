import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  getAdminContactEndpoint,
  getInquiryBuyerSessionEndpoint,
  getSubmitSaleInquiryEndpoint,
  joinCityProvinceZip,
  nonEmptySaleField,
  type SaleListingDetails,
} from "../../lib/saleListingShared";
import { getStoredUser } from "../../pages/home/UserRegister/userAuth";

type AdminContact = { name: string; email: string; phone: string };

type SaleListingInquiryPanelProps = {
  listing: SaleListingDetails | null;
  isLoading: boolean;
  compact?: boolean;
  /** Used inside InquiryOverlayModal — tighter spacing, no duplicate title block. */
  inModal?: boolean;
};

export function SaleListingInquiryPanel({
  listing,
  isLoading,
  compact = false,
  inModal = false,
}: SaleListingInquiryPanelProps) {
  const [adminContact, setAdminContact] = useState<AdminContact>({ name: "", email: "", phone: "" });
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("I would like to know more about this listing.");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);

  const propertyLabel = useMemo(() => {
    if (!listing) return "";
    const addr =
      nonEmptySaleField(listing.FullAddress ?? "") ||
      joinCityProvinceZip(listing.City ?? "", listing.Province ?? "", listing.ZipCode ?? "");
    const pt = nonEmptySaleField(listing.PropertyType ?? "");
    return [pt, addr].filter(Boolean).join(" — ");
  }, [listing]);

  const applyProfile = useCallback((profile: { firstname: string; lastname: string; email: string; contact: string }) => {
    setFirstName(profile.firstname);
    setLastName(profile.lastname);
    setEmail(profile.email);
    setPhone(profile.contact);
    setLoggedIn(true);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadAdmin() {
      try {
        const res = await fetch(getAdminContactEndpoint());
        const data = JSON.parse(await res.text()) as { success?: boolean; name?: string; email?: string; phone?: string };
        if (!cancelled && res.ok && data.success) {
          setAdminContact({
            name: data.name?.trim() ?? "Admin",
            email: data.email?.trim() ?? "",
            phone: data.phone?.trim() ?? "",
          });
        }
      } catch {
        /* optional */
      }
    }
    void loadAdmin();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!listing) return;
    setError("");
    setSuccess("");
    const stored = getStoredUser();
    if (stored) {
      applyProfile({
        firstname: stored.firstname,
        lastname: stored.lastname,
        email: stored.email,
        contact: stored.contact ?? "",
      });
    }
    let cancelled = false;
    async function syncSession() {
      try {
        const res = await fetch(getInquiryBuyerSessionEndpoint(), { credentials: "include" });
        const data = JSON.parse(await res.text()) as {
          success?: boolean;
          loggedIn?: boolean;
          profile?: { firstname: string; lastname: string; email: string; contact: string };
        };
        if (cancelled) return;
        if (res.ok && data.success && data.loggedIn && data.profile) {
          applyProfile(data.profile);
        } else if (!stored) {
          setLoggedIn(false);
        }
      } catch {
        if (!stored) setLoggedIn(false);
      }
    }
    void syncSession();
    return () => {
      cancelled = true;
    };
  }, [listing, applyProfile]);

  async function submit() {
    if (!listing) return;
    if (!loggedIn) {
      setError("Please log in to send an inquiry about this sale property.");
      return;
    }
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch(getSubmitSaleInquiryEndpoint(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          buyerFirstName: firstName.trim(),
          buyerLastName: lastName.trim(),
          buyerEmail: email.trim(),
          buyerPhone: phone.trim(),
          buyerMessage: message.trim(),
          propertyId: listing.id ?? 0,
          propertyType: listing.PropertyType ?? "",
          propertyLabel,
        }),
      });
      const data = JSON.parse(await res.text()) as { success?: boolean; message?: string };
      if (res.status === 401) {
        setLoggedIn(false);
        throw new Error("Your session expired. Please log in again.");
      }
      if (!res.ok || !data.success) {
        throw new Error(data.message ?? "Could not send inquiry.");
      }
      setSuccess(data.message ?? "Inquiry sent successfully.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to send inquiry.");
    } finally {
      setBusy(false);
    }
  }

  const wrapClass = inModal
    ? "space-y-3"
    : compact
      ? "space-y-3"
      : "sticky top-0 space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm";

  return (
    <div className={wrapClass}>
      {!inModal ? (
        <div>
          <h4 className="text-base font-semibold text-slate-900">Contact</h4>
          <p className="text-sm text-slate-600">Reach out about this property.</p>
        </div>
      ) : null}

      {listing && !isLoading ? (
        <div className="space-y-2 rounded-xl bg-slate-50 p-3 text-sm ring-1 ring-slate-200/80">
          <p className="text-xs text-slate-500">Listing team ({adminContact.name || "Admin"})</p>
          <p>
            <span className="font-semibold text-slate-800">Email: </span>
            {adminContact.email ? (
              <a className="break-all text-brand-900 hover:underline" href={`mailto:${adminContact.email}`}>
                {adminContact.email}
              </a>
            ) : (
              "—"
            )}
          </p>
          <p>
            <span className="font-semibold text-slate-800">Phone: </span>
            {adminContact.phone ? (
              <a className="text-brand-900 hover:underline" href={`tel:${adminContact.phone.replace(/\s/g, "")}`}>
                {adminContact.phone}
              </a>
            ) : (
              "—"
            )}
          </p>
        </div>
      ) : null}

      <div className="border-t border-slate-200 pt-3">
        <h5 className="text-sm font-bold text-slate-900">Send inquiry</h5>
        {!loggedIn ? (
          <p className="mt-2 text-sm text-slate-600">
            <Link to="/user/login" className="font-semibold text-brand-900 hover:underline">
              Log in
            </Link>{" "}
            to auto-fill your name, email, and phone from your account.
          </p>
        ) : (
          <p className="mt-1 text-xs text-slate-500">Your details are filled from your logged-in account.</p>
        )}

        <div className="mt-3 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">First name *</label>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                readOnly={loggedIn}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none read-only:bg-slate-50 focus:border-brand-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Last name *</label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                readOnly={loggedIn}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none read-only:bg-slate-50 focus:border-brand-900"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Email *</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              readOnly={loggedIn}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none read-only:bg-slate-50 focus:border-brand-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Phone *</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              readOnly={loggedIn}
              placeholder="09XX XXX XXXX"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none read-only:bg-slate-50 focus:border-brand-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Message *</label>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-900"
            />
          </div>
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          {success ? <p className="text-sm font-medium text-emerald-700">{success}</p> : null}
          <button
            type="button"
            disabled={busy || !listing || !loggedIn}
            onClick={() => void submit()}
            className="w-full rounded-xl bg-brand-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Sending…" : "Send inquiry"}
          </button>
        </div>
      </div>
    </div>
  );
}
