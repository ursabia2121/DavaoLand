import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { AdminPageShell } from "./AdminLayout";
import { phpUiUrl } from "../lib/phpUiBase";

type AdminView = "sale" | "rent" | "sold" | "users";

type UserPropertyStats = {
  totalProperties: number;
  totalSaleProperties: number;
  totalRentProperties: number;
  activeListings: number;
  soldListings: number;
  rentalListings: number;
};

type AdminClientRow = {
  id: number;
  OwnersFName: string;
  OwnersLName: string;
  OwnersEmail: string;
  OwnersContact: string;
  TypeClient: string;
  Bedroom: string;
  CR: string;
  LotSize: string;
  City: string;
  FeaturedImage: string;
  FeaturedListing: string;
  LastActivity: string;
  LotSizeUnit: string;
  Sold?: string | null;
  UserAccountId?: string | null;
  rowSource?: string;
  propertyStats?: UserPropertyStats;
  Gallery1?: string;
  Gallery2?: string;
  Gallery3?: string;
  Gallery4?: string;
  Gallery5?: string;
  Gallery6?: string;
};

const lotSizeUnits = ["Square Kilometre", "Square Metre", "Square Mile", "Hectare", "Acre"] as const;

function adminClientsUrl(view: AdminView) {
  return `${phpUiUrl("/admin/AddClients/GetAdminClients.php")}?view=${view}`;
}

function imageUrlFromStored(stored: string | null | undefined, type: "Sale" | "Rent") {
  const value = (stored ?? "").trim();
  if (!value) return "";
  if (value.startsWith("http://") || value.startsWith("https://")) return value;
  if (!value.includes("/") && !value.includes("\\")) {
    const folder = type === "Sale" ? "SaleClientImages" : "RentClientImages";
    return `http://localhost/restate/client/src/ui/admin/AddClients/ClientImages/${folder}/${value}`;
  }
  const relative = value.replace(/^\/+/, "");
  return `http://localhost/restate/${relative}`;
}

function listingApiType(row: AdminClientRow, view: AdminView): "Sale" | "Rent" | null {
  if (row.rowSource === "user" || row.TypeClient === "User") return null;
  if (view === "rent" || row.TypeClient === "Rent") return "Rent";
  return "Sale";
}

function fullName(row: AdminClientRow) {
  return `${row.OwnersFName} ${row.OwnersLName}`.trim() || "—";
}

function ActionBtn({
  children,
  ariaLabel,
  onClick,
  variant
}: {
  children: ReactNode;
  ariaLabel: string;
  onClick?: () => void;
  variant: "neutral" | "edit" | "danger" | "primary";
}) {
  const c =
    variant === "edit"
      ? "border-violet-200 text-violet-700 hover:bg-violet-50"
      : variant === "danger"
        ? "border-rose-200 text-rose-600 hover:bg-rose-50"
        : variant === "primary"
          ? "border-[#0f4c81] text-[#0f4c81] hover:bg-sky-50"
          : "border-slate-200 text-slate-600 hover:bg-slate-50";
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={onClick}
      className={`rounded-lg border bg-white p-2 text-xs font-semibold shadow-sm transition ${c}`}
    >
      {children}
    </button>
  );
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
      <path
        d="M2.8 12s3.2-5 9.2-5 9.2 5 9.2 5-3.2 5-9.2 5-9.2-5-9.2-5Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="2.2" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
      <path d="M4 20h4l9.5-9.5-4-4L4 16v4Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="m12.5 7.5 4 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function SaveIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
      <path d="M16 21v-6M8 21v-6M5 9V4h14v5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M4 9h16v12H4V9Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M9 4v3h6V4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
      <path d="M5 7h14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M9 7V5h6v2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8 10v7M12 10v7M16 10v7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M6.5 7 7 19h10l.5-12" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    </svg>
  );
}

export function AllClients() {
  const [view, setView] = useState<AdminView>("sale");
  const [rows, setRows] = useState<AdminClientRow[]>([]);
  const [hasSoldColumn, setHasSoldColumn] = useState(false);
  const [soldColumnMissing, setSoldColumnMissing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [viewRow, setViewRow] = useState<AdminClientRow | null>(null);
  const [editRow, setEditRow] = useState<AdminClientRow | null>(null);
  const [editForm, setEditForm] = useState<Omit<AdminClientRow, "id" | "TypeClient" | "rowSource"> | null>(null);
  const [editSold, setEditSold] = useState<string>("");
  const [editFeaturedFile, setEditFeaturedFile] = useState<File | null>(null);
  const [editGalleryFiles, setEditGalleryFiles] = useState<
    Partial<Record<"Gallery1" | "Gallery2" | "Gallery3" | "Gallery4" | "Gallery5" | "Gallery6", File>>
  >({});
  const [isSaving, setIsSaving] = useState(false);

  const loadClients = useCallback(async () => {
    setIsLoading(true);
    setError("");
    setSoldColumnMissing(false);
    try {
      const res = await fetch(adminClientsUrl(view));
      const raw = await res.text();
      const data = JSON.parse(raw) as {
        success?: boolean;
        message?: string;
        clients?: Record<string, unknown>[];
        hasSoldColumn?: boolean;
        soldColumnMissing?: boolean;
      };
      if (!res.ok || !data.success || !data.clients) {
        throw new Error(data.message ?? "Failed to load clients.");
      }
      if (data.soldColumnMissing) setSoldColumnMissing(true);
      if (typeof data.hasSoldColumn === "boolean") setHasSoldColumn(data.hasSoldColumn);
      if (view === "users") setHasSoldColumn(false);

      const mapped: AdminClientRow[] = data.clients.map((c) => {
        const statsRaw = c.propertyStats as Record<string, unknown> | undefined;
        const propertyStats: UserPropertyStats | undefined =
          view === "users" && statsRaw
            ? {
                totalProperties: Number(statsRaw.totalProperties ?? 0),
                totalSaleProperties: Number(statsRaw.totalSaleProperties ?? 0),
                totalRentProperties: Number(statsRaw.totalRentProperties ?? 0),
                activeListings: Number(statsRaw.activeListings ?? 0),
                soldListings: Number(statsRaw.soldListings ?? 0),
                rentalListings: Number(statsRaw.rentalListings ?? 0),
              }
            : undefined;
        return {
          id: Number(c.id),
          OwnersFName: String(c.OwnersFName ?? ""),
          OwnersLName: String(c.OwnersLName ?? ""),
          OwnersEmail: String(c.OwnersEmail ?? ""),
          OwnersContact: String(c.OwnersContact ?? ""),
          TypeClient: String(c.TypeClient ?? ""),
          Bedroom: String(c.Bedroom ?? ""),
          CR: String(c.CR ?? ""),
          LotSize: String(c.LotSize ?? ""),
          City: String(c.City ?? ""),
          FeaturedImage: String(c.FeaturedImage ?? ""),
          FeaturedListing: String(c.FeaturedListing ?? ""),
          LastActivity: String(c.LastActivity ?? ""),
          LotSizeUnit: String(c.LotSizeUnit ?? ""),
          Sold: c.Sold != null && c.Sold !== "" ? String(c.Sold) : "",
          UserAccountId: c.UserAccountId != null ? String(c.UserAccountId) : "",
          rowSource: c.rowSource != null ? String(c.rowSource) : undefined,
          propertyStats,
          Gallery1: String(c.Gallery1 ?? ""),
          Gallery2: String(c.Gallery2 ?? ""),
          Gallery3: String(c.Gallery3 ?? ""),
          Gallery4: String(c.Gallery4 ?? ""),
          Gallery5: String(c.Gallery5 ?? ""),
          Gallery6: String(c.Gallery6 ?? ""),
        };
      });
      setRows(mapped);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load.");
      setRows([]);
    } finally {
      setIsLoading(false);
    }
  }, [view]);

  useEffect(() => {
    void loadClients();
  }, [loadClients]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => {
      const stats = r.propertyStats;
      const statText = stats
        ? [
            stats.totalProperties,
            stats.totalSaleProperties,
            stats.totalRentProperties,
            stats.activeListings,
            stats.soldListings,
            stats.rentalListings,
          ].join(" ")
        : "";
      return [fullName(r), r.OwnersEmail, r.OwnersContact, r.City, r.TypeClient, String(r.Sold ?? ""), statText]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [rows, search]);

  function openView(r: AdminClientRow) {
    setViewRow(r);
  }

  function openEdit(r: AdminClientRow) {
    const t = listingApiType(r, view);
    if (!t) {
      window.alert("Registered users are not edited from this property table. Use account flows on the public site.");
      return;
    }
    setEditRow(r);
    setEditForm({
      OwnersFName: r.OwnersFName,
      OwnersLName: r.OwnersLName,
      OwnersEmail: r.OwnersEmail,
      OwnersContact: r.OwnersContact,
      Bedroom: r.Bedroom,
      CR: r.CR,
      LotSize: r.LotSize,
      City: r.City,
      FeaturedImage: r.FeaturedImage,
      FeaturedListing: r.FeaturedListing,
      LastActivity: r.LastActivity,
      LotSizeUnit: r.LotSizeUnit,
      Sold: r.Sold,
      UserAccountId: r.UserAccountId,
      Gallery1: r.Gallery1 ?? "",
      Gallery2: r.Gallery2 ?? "",
      Gallery3: r.Gallery3 ?? "",
      Gallery4: r.Gallery4 ?? "",
      Gallery5: r.Gallery5 ?? "",
      Gallery6: r.Gallery6 ?? ""
    });
    const s = (r.Sold ?? "").trim();
    if (!s) setEditSold("");
    else if (s.toLowerCase() === "yes" || s === "1") setEditSold("Yes");
    else if (s.toLowerCase() === "no" || s === "0") setEditSold("No");
    else setEditSold("");
    setEditFeaturedFile(null);
    setEditGalleryFiles({});
  }

  function closeEdit() {
    setEditRow(null);
    setEditForm(null);
    setEditSold("");
    setEditFeaturedFile(null);
    setEditGalleryFiles({});
    setIsSaving(false);
  }

  async function quickSoldChange(r: AdminClientRow, value: string) {
    const fd = new FormData();
    fd.append("id", String(r.id));
    fd.append("Sold", value);
    try {
      const res = await fetch(phpUiUrl("/admin/AddClients/QuickUpdateSaleSold.php"), { method: "POST", body: fd });
      const raw = await res.text();
      const data = JSON.parse(raw) as { success?: boolean; message?: string };
      if (!res.ok || !data.success) throw new Error(data.message ?? "Failed to update Sold.");
      await loadClients();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update Sold.");
    }
  }

  async function handleDelete(r: AdminClientRow) {
    const t = listingApiType(r, view);
    if (!t) {
      window.alert("User accounts cannot be deleted from this screen.");
      return;
    }
    const ok = window.confirm(`Delete listing #${r.id} (${fullName(r)})? This removes the record and its images.`);
    if (!ok) return;
    const fd = new FormData();
    fd.append("id", String(r.id));
    try {
      const res = await fetch(`${phpUiUrl("/admin/AddClients/DeleteClient.php")}?type=${t}`, {
        method: "POST",
        body: fd
      });
      const raw = await res.text();
      const data = JSON.parse(raw) as { success?: boolean; message?: string };
      if (!res.ok || !data.success) throw new Error(data.message ?? "Delete failed.");
      await loadClients();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Delete failed.");
    }
  }

  async function submitUpdate() {
    if (!editRow || !editForm) return;
    const t = listingApiType(editRow, view);
    if (!t) return;
    const fd = new FormData();
    fd.append("id", String(editRow.id));
    fd.append("OwnersFName", editForm.OwnersFName);
    fd.append("OwnersLName", editForm.OwnersLName);
    fd.append("OwnersContact", editForm.OwnersContact);
    fd.append("OwnersEmailNew", editForm.OwnersEmail);
    fd.append("Bedroom", editForm.Bedroom);
    fd.append("CR", editForm.CR);
    fd.append("LotSize", editForm.LotSize);
    fd.append("City", editForm.City);
    fd.append("FeaturedListing", editForm.FeaturedListing);
    fd.append("LotSizeUnit", editForm.LotSizeUnit);
    if (t === "Sale" && hasSoldColumn) {
      fd.append("Sold", editSold === "Yes" ? "Yes" : editSold === "No" ? "No" : "");
    }
    if (editFeaturedFile) fd.append("FeaturedImage", editFeaturedFile);
    (["Gallery1", "Gallery2", "Gallery3", "Gallery4", "Gallery5", "Gallery6"] as const).forEach((key) => {
      const file = editGalleryFiles[key];
      if (file) fd.append(key, file);
    });
    setIsSaving(true);
    try {
      const res = await fetch(`${phpUiUrl("/admin/AddClients/UpdateClient.php")}?type=${t}`, {
        method: "POST",
        body: fd
      });
      const raw = await res.text();
      const data = JSON.parse(raw) as { success?: boolean; message?: string };
      if (!res.ok || !data.success) throw new Error(data.message ?? "update failed");
      await loadClients();
      closeEdit();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed.");
    } finally {
      setIsSaving(false);
    }
  }

  const showSoldCol = (view === "sale" || view === "sold") && hasSoldColumn;

  return (
    <AdminPageShell title="Clients Management">
      <section className="mt-6 space-y-5 sm:mt-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            <Link
              to="/admin/clients/add"
              className="rounded-xl bg-[#0f4c81] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0c3d68]"
            >
              + Add Clients
            </Link>
            {(["sale", "rent", "sold", "users"] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={[
                  "rounded-xl border px-4 py-2.5 text-sm font-semibold shadow-sm transition",
                  view === v
                    ? "border-[#3d2478] bg-[#3d2478] text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                ].join(" ")}
              >
                {v === "sale" ? "For Sale Clients" : v === "rent" ? "For Rent Clients" : v === "sold" ? "Sold Clients" : "Users"}
              </button>
            ))}
          </div>
          <div className="relative w-full max-w-md">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, city, type…"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm shadow-sm outline-none transition focus:border-[#3d2478]/40 focus:ring-2 focus:ring-[#3d2478]/15"
            />
          </div>
        </div>

        {soldColumnMissing ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Sold view needs the <code className="font-mono text-xs">Sold</code> column. Run{" "}
            <code className="font-mono text-xs">migrate_add_sold_column.sql</code> in MySQL.
          </div>
        ) : null}

        {error ? <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div> : null}

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className={view === "users" ? "min-w-[1100px] text-left text-sm" : "min-w-[1200px] text-left text-sm"}>
              <thead className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold uppercase tracking-wide text-slate-500">
                {view === "users" ? (
                  <tr>
                    <th className="whitespace-nowrap px-3 py-3.5 sm:px-4">Full name</th>
                    <th className="whitespace-nowrap px-3 py-3.5 sm:px-4">Email</th>
                    <th className="whitespace-nowrap px-3 py-3.5 sm:px-4">Contact</th>
                    <th className="whitespace-nowrap px-3 py-3.5 sm:px-4">Total</th>
                    <th className="whitespace-nowrap px-3 py-3.5 sm:px-4">Sale</th>
                    <th className="whitespace-nowrap px-3 py-3.5 sm:px-4">Rent</th>
                    <th className="whitespace-nowrap px-3 py-3.5 sm:px-4">Active</th>
                    <th className="whitespace-nowrap px-3 py-3.5 sm:px-4">Sold</th>
                    <th className="whitespace-nowrap px-3 py-3.5 sm:px-4">Rental</th>
                    <th className="whitespace-nowrap px-3 py-3.5 sm:px-4">Actions</th>
                  </tr>
                ) : (
                  <tr>
                    <th className="whitespace-nowrap px-3 py-3.5 sm:px-4">Full name</th>
                    <th className="whitespace-nowrap px-3 py-3.5 sm:px-4">Email</th>
                    <th className="whitespace-nowrap px-3 py-3.5 sm:px-4">Contact</th>
                    <th className="whitespace-nowrap px-3 py-3.5 sm:px-4">Type</th>
                    <th className="whitespace-nowrap px-3 py-3.5 sm:px-4">BR</th>
                    <th className="whitespace-nowrap px-3 py-3.5 sm:px-4">CR</th>
                    <th className="whitespace-nowrap px-3 py-3.5 sm:px-4">Lot size</th>
                    <th className="whitespace-nowrap px-3 py-3.5 sm:px-4">Lot unit</th>
                    <th className="whitespace-nowrap px-3 py-3.5 sm:px-4">City</th>
                    <th className="whitespace-nowrap px-3 py-3.5 sm:px-4">Featured</th>
                    <th className="whitespace-nowrap px-3 py-3.5 sm:px-4">Feat. #</th>
                    {showSoldCol ? <th className="whitespace-nowrap px-3 py-3.5 sm:px-4">Sold</th> : null}
                    <th className="whitespace-nowrap px-3 py-3.5 sm:px-4">Last activity</th>
                    <th className="whitespace-nowrap px-3 py-3.5 sm:px-4">Actions</th>
                  </tr>
                )}
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800">
                {isLoading ? (
                  <tr>
                    <td colSpan={view === "users" ? 10 : showSoldCol ? 14 : 13} className="px-4 py-10 text-center text-slate-500">
                      Loading…
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={view === "users" ? 10 : showSoldCol ? 14 : 13} className="px-4 py-10 text-center text-slate-500">
                      No records for this filter.
                    </td>
                  </tr>
                ) : view === "users" ? (
                  filtered.map((r) => {
                    const stats = r.propertyStats;
                    return (
                      <tr key={`${r.id}-${view}`} className="transition hover:bg-slate-50/80">
                        <td className="whitespace-nowrap px-3 py-3 font-medium sm:px-4">{fullName(r)}</td>
                        <td className="max-w-[200px] truncate px-3 py-3 sm:px-4" title={r.OwnersEmail}>
                          {r.OwnersEmail || "—"}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 sm:px-4">{r.OwnersContact || "—"}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-center font-semibold sm:px-4">
                          {stats?.totalProperties ?? 0}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-center sm:px-4">{stats?.totalSaleProperties ?? 0}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-center sm:px-4">{stats?.totalRentProperties ?? 0}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-center sm:px-4">{stats?.activeListings ?? 0}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-center sm:px-4">{stats?.soldListings ?? 0}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-center sm:px-4">{stats?.rentalListings ?? 0}</td>
                        <td className="px-3 py-3 sm:px-4">
                          <ActionBtn ariaLabel="View user" variant="primary" onClick={() => openView(r)}>
                            <span className="flex items-center gap-1">
                              <EyeIcon /> View
                            </span>
                          </ActionBtn>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  filtered.map((r) => {
                    const imgT = listingApiType(r, view);
                    const thumb =
                      imgT && r.FeaturedImage ? (
                        <img
                          src={imageUrlFromStored(r.FeaturedImage, imgT)}
                          alt=""
                          className="h-11 w-11 rounded-lg border border-slate-200 object-cover"
                        />
                      ) : (
                        <div className="h-11 w-11 rounded-lg border border-dashed border-slate-200 bg-slate-50" />
                      );
                    const soldVal = (r.Sold ?? "").trim();
                    const soldSelectValue =
                      soldVal.toLowerCase() === "yes" || soldVal === "1"
                        ? "Yes"
                        : soldVal.toLowerCase() === "no" || soldVal === "0"
                          ? "No"
                          : "";

                    return (
                      <tr
                        key={`${r.id}-${view}-${r.rowSource ?? "x"}`}
                        className="transition hover:bg-slate-50/80"
                      >
                        <td className="whitespace-nowrap px-3 py-3 font-medium sm:px-4">{fullName(r)}</td>
                        <td className="max-w-[200px] truncate px-3 py-3 sm:px-4" title={r.OwnersEmail}>
                          {r.OwnersEmail || "—"}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 sm:px-4">{r.OwnersContact || "—"}</td>
                        <td className="px-3 py-3 sm:px-4">
                          <span className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-semibold text-sky-800">
                            {r.TypeClient || "—"}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 sm:px-4">{r.Bedroom || "—"}</td>
                        <td className="whitespace-nowrap px-3 py-3 sm:px-4">{r.CR || "—"}</td>
                        <td className="whitespace-nowrap px-3 py-3 sm:px-4">{r.LotSize || "—"}</td>
                        <td className="max-w-[120px] truncate px-3 py-3 sm:px-4">{r.LotSizeUnit || "—"}</td>
                        <td className="max-w-[140px] truncate px-3 py-3 sm:px-4">{r.City || "—"}</td>
                        <td className="px-3 py-3 sm:px-4">{thumb}</td>
                        <td className="whitespace-nowrap px-3 py-3 sm:px-4">{r.FeaturedListing || "—"}</td>
                        {showSoldCol ? (
                          <td className="whitespace-nowrap px-3 py-3 sm:px-4">
                            {view === "sale" ? (
                              <select
                                value={soldSelectValue}
                                onChange={(e) => void quickSoldChange(r, e.target.value)}
                                className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium shadow-sm outline-none focus:border-violet-400"
                              >
                                <option value="">No value</option>
                                <option value="Yes">Yes</option>
                                <option value="No">No</option>
                              </select>
                            ) : (
                              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">
                                {soldVal || "—"}
                              </span>
                            )}
                          </td>
                        ) : null}
                        <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-600 sm:px-4">
                          {r.LastActivity || "—"}
                        </td>
                        <td className="px-3 py-3 sm:px-4">
                          <div className="flex flex-wrap gap-1.5">
                            <ActionBtn ariaLabel="View" variant="primary" onClick={() => openView(r)}>
                              <span className="flex items-center gap-1">
                                <EyeIcon /> View
                              </span>
                            </ActionBtn>
                            <ActionBtn ariaLabel="Edit" variant="edit" onClick={() => openEdit(r)}>
                              <span className="flex items-center gap-1">
                                <PencilIcon /> Edit
                              </span>
                            </ActionBtn>
                            <ActionBtn ariaLabel="Update record" variant="neutral" onClick={() => openEdit(r)}>
                              <span className="flex items-center gap-1">
                                <SaveIcon /> Update
                              </span>
                            </ActionBtn>
                            <ActionBtn ariaLabel="Delete" variant="danger" onClick={() => void handleDelete(r)}>
                              <span className="flex items-center gap-1">
                                <TrashIcon /> Del
                              </span>
                            </ActionBtn>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-2 border-t border-slate-200 px-4 py-3 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
            <p>
              Showing {filtered.length} of {rows.length} {view === "users" ? "users" : "records"}
              {search.trim() ? " (filtered)" : ""}
            </p>
            <button
              type="button"
              onClick={() => void loadClients()}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold shadow-sm hover:bg-slate-50"
            >
              Refresh data
            </button>
          </div>
        </div>
      </section>

      {viewRow ? (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-900/45 p-4 sm:items-center">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900">
                {viewRow.TypeClient === "User" ? "User account" : "Client / listing"}
              </h2>
              <button
                type="button"
                onClick={() => setViewRow(null)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
              >
                Close
              </button>
            </div>
            <dl className="space-y-2 text-sm">
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">Name</dt>
                <dd>{fullName(viewRow)}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">Email</dt>
                <dd className="break-all">{viewRow.OwnersEmail}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">Contact</dt>
                <dd>{viewRow.OwnersContact || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">Type</dt>
                <dd>{viewRow.TypeClient}</dd>
              </div>
              {viewRow.UserAccountId ? (
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-500">Linked user id</dt>
                  <dd>#{viewRow.UserAccountId}</dd>
                </div>
              ) : null}
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">Bedroom / CR</dt>
                <dd>
                  {viewRow.Bedroom || "—"} / {viewRow.CR || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">Lot</dt>
                <dd>
                  {viewRow.LotSize || "—"} {viewRow.LotSizeUnit || ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">City</dt>
                <dd>{viewRow.City || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">Featured listing</dt>
                <dd>{viewRow.FeaturedListing || "—"}</dd>
              </div>
              {hasSoldColumn && viewRow.TypeClient !== "User" ? (
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-500">Sold</dt>
                  <dd>{(viewRow.Sold ?? "").trim() || "No value"}</dd>
                </div>
              ) : null}
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">Last activity</dt>
                <dd>{viewRow.LastActivity || "—"}</dd>
              </div>
            </dl>
          </div>
        </div>
      ) : null}

      {editRow && editForm ? (
        <div className="fixed inset-0 z-[80] overflow-y-auto bg-slate-900/45 p-4">
          <div className="mx-auto mt-4 w-full max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-xl md:mt-10">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Edit listing #{editRow.id}</h2>
                <p className="text-sm text-slate-500">Save to update the database record.</p>
              </div>
              <button
                type="button"
                onClick={closeEdit}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">First name</label>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  value={editForm.OwnersFName}
                  onChange={(e) => setEditForm((p) => (p ? { ...p, OwnersFName: e.target.value } : p))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Last name</label>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  value={editForm.OwnersLName}
                  onChange={(e) => setEditForm((p) => (p ? { ...p, OwnersLName: e.target.value } : p))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Email</label>
                <input
                  type="email"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  value={editForm.OwnersEmail}
                  onChange={(e) => setEditForm((p) => (p ? { ...p, OwnersEmail: e.target.value } : p))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Contact</label>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  value={editForm.OwnersContact}
                  onChange={(e) => setEditForm((p) => (p ? { ...p, OwnersContact: e.target.value } : p))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Bedroom</label>
                <input
                  type="number"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  value={editForm.Bedroom}
                  onChange={(e) => setEditForm((p) => (p ? { ...p, Bedroom: e.target.value } : p))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">CR</label>
                <input
                  type="number"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  value={editForm.CR}
                  onChange={(e) => setEditForm((p) => (p ? { ...p, CR: e.target.value } : p))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Lot size</label>
                <input
                  type="number"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  value={editForm.LotSize}
                  onChange={(e) => setEditForm((p) => (p ? { ...p, LotSize: e.target.value } : p))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Lot size unit</label>
                <select
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  value={editForm.LotSizeUnit}
                  onChange={(e) => setEditForm((p) => (p ? { ...p, LotSizeUnit: e.target.value } : p))}
                >
                  {lotSizeUnits.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">City</label>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  value={editForm.City}
                  onChange={(e) => setEditForm((p) => (p ? { ...p, City: e.target.value } : p))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Featured listing rank</label>
                <select
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  value={editForm.FeaturedListing}
                  onChange={(e) => setEditForm((p) => (p ? { ...p, FeaturedListing: e.target.value } : p))}
                >
                  <option value="0">None</option>
                  {Array.from({ length: 15 }, (_, i) => String(i + 1)).map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
              {listingApiType(editRow, view) === "Sale" && hasSoldColumn ? (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Sold</label>
                  <select
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    value={editSold}
                    onChange={(e) => setEditSold(e.target.value)}
                  >
                    <option value="">No value</option>
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                </div>
              ) : null}
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-600">Featured image (replace)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setEditFeaturedFile(e.target.files?.[0] ?? null)}
                  className="w-full text-sm"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeEdit}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void submitUpdate()}
                className="rounded-xl bg-[#3d2478] px-5 py-2 text-sm font-semibold text-white hover:bg-[#2f1d5f] disabled:opacity-60"
              >
                {isSaving ? "Saving…" : "Update record"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </AdminPageShell>
  );
}
