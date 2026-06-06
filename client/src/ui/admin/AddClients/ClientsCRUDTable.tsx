import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { AdminPageShell } from "../AdminLayout";

type ClientRow = {
  id: number;
  OwnersFName: string;
  OwnersLName: string;
  OwnersEmail: string;
  OwnersContact: string;
  TypeClient: "Sale" | "Rent";
  Bedroom: string;
  CR: string;
  LotSize: string;
  City: string;
  FeaturedImage: string;
  FeaturedListing: string;
  Gallery1: string;
  Gallery2: string;
  Gallery3: string;
  Gallery4: string;
  Gallery5: string;
  Gallery6: string;
  LastActivity: string;
  LotSizeUnit: string;
  Sold?: string;
};

type Props = {
  type: "Sale" | "Rent";
  title: string;
};

const lotSizeUnits = ["Square Kilometre", "Square Metre", "Square Mile", "Hectare", "Acre"] as const;

function imageUrlFromStored(stored: string | null | undefined, type: "Sale" | "Rent") {
  const value = (stored ?? "").trim();
  if (!value) return "";
  if (value.startsWith("http://") || value.startsWith("https://")) return value;

  // New records store filename only (no slashes).
  if (!value.includes("/") && !value.includes("\\")) {
    const folder = type === "Sale" ? "SaleClientImages" : "RentClientImages";
    return `http://localhost/restate/client/src/ui/admin/AddClients/ClientImages/${folder}/${value}`;
  }

  // Legacy records store a relative path (e.g. uploads/properties/...).
  const relative = value.replace(/^\/+/, "");
  return `http://localhost/restate/${relative}`;
}

function ActionIconButton({
  ariaLabel,
  onClick,
  children,
  variant
}: {
  ariaLabel: string;
  onClick?: () => void;
  children: ReactNode;
  variant: "edit" | "delete";
}) {
  const base =
    "rounded-lg p-1.5 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2";
  const variantClass =
    variant === "edit"
      ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 focus-visible:ring-[#0f4c81] active:translate-y-px"
      : "border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 hover:text-rose-700 focus-visible:ring-rose-500 active:translate-y-px";

  return (
    <button type="button" aria-label={ariaLabel} onClick={onClick} className={`${base} ${variantClass}`}>
      {children}
    </button>
  );
}

function EyeOutlineIcon() {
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

function EditIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
      <path d="M4 20h4l9.5-9.5-4-4L4 16v4Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="m12.5 7.5 4 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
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

export function ClientsCRUDTable({ type, title }: Props) {
  const navigate = useNavigate();
  const listEndpoint = `http://localhost/restate/client/src/ui/admin/AddClients/GetClients.php?type=${type}`;
  const updateEndpoint = `http://localhost/restate/client/src/ui/admin/AddClients/UpdateClient.php?type=${type}`;
  const deleteEndpoint = `http://localhost/restate/client/src/ui/admin/AddClients/DeleteClient.php?type=${type}`;

  const [clients, setClients] = useState<ClientRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>("");

  // Edit modal state
  const [isEditing, setIsEditing] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientRow | null>(null);
  const [editForm, setEditForm] = useState<Omit<ClientRow, "id" | "TypeClient"> | null>(null);
  const [editFeaturedImageFile, setEditFeaturedImageFile] = useState<File | null>(null);
  const [editGalleryFiles, setEditGalleryFiles] = useState<
    Partial<Record<"Gallery1" | "Gallery2" | "Gallery3" | "Gallery4" | "Gallery5" | "Gallery6", File>>
  >({});
  const [isSaving, setIsSaving] = useState(false);

  const totalClients = useMemo(() => clients.length, [clients]);

  async function reload() {
    setIsLoading(true);
    setError("");
    try {
      const res = await fetch(listEndpoint);
      const raw = await res.text();
      const data: { success?: boolean; message?: string; clients?: any[] } = JSON.parse(raw);
      if (!res.ok || !data.success || !data.clients) throw new Error(data.message ?? "Failed to fetch clients.");

      // Extra frontend safety: never render mismatched TypeClient.
      const mapped: ClientRow[] = data.clients
        .filter((c) => c.TypeClient === type)
        .map((c) => ({
          id: Number(c.id),
          OwnersFName: String(c.OwnersFName ?? ""),
          OwnersLName: String(c.OwnersLName ?? ""),
          OwnersEmail: String(c.OwnersEmail ?? ""),
          OwnersContact: String(c.OwnersContact ?? ""),
          TypeClient: type,
          Bedroom: String(c.Bedroom ?? ""),
          CR: String(c.CR ?? ""),
          LotSize: String(c.LotSize ?? ""),
          City: String(c.City ?? ""),
          FeaturedImage: String(c.FeaturedImage ?? ""),
          FeaturedListing: String(c.FeaturedListing ?? ""),
          Gallery1: String(c.Gallery1 ?? ""),
          Gallery2: String(c.Gallery2 ?? ""),
          Gallery3: String(c.Gallery3 ?? ""),
          Gallery4: String(c.Gallery4 ?? ""),
          Gallery5: String(c.Gallery5 ?? ""),
          Gallery6: String(c.Gallery6 ?? ""),
          LastActivity: String(c.LastActivity ?? ""),
          LotSizeUnit: String(c.LotSizeUnit ?? ""),
          Sold: type === "Sale" ? (c.Sold != null ? String(c.Sold) : "") : undefined
        }));

      setClients(mapped);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load clients.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openEdit(client: ClientRow) {
    setEditingClient(client);
    setEditForm({
      OwnersFName: client.OwnersFName,
      OwnersLName: client.OwnersLName,
      OwnersEmail: client.OwnersEmail,
      OwnersContact: client.OwnersContact,
      Bedroom: client.Bedroom,
      CR: client.CR,
      LotSize: client.LotSize,
      City: client.City,
      FeaturedImage: client.FeaturedImage,
      FeaturedListing: client.FeaturedListing,
      Gallery1: client.Gallery1,
      Gallery2: client.Gallery2,
      Gallery3: client.Gallery3,
      Gallery4: client.Gallery4,
      Gallery5: client.Gallery5,
      Gallery6: client.Gallery6,
      LastActivity: client.LastActivity,
      LotSizeUnit: client.LotSizeUnit,
      ...(type === "Sale" ? { Sold: client.Sold ?? "" } : {})
    });
    setEditFeaturedImageFile(null);
    setEditGalleryFiles({});
    setIsEditing(true);
  }

  function closeModal() {
    setIsEditing(false);
    setEditingClient(null);
    setEditForm(null);
    setEditFeaturedImageFile(null);
    setEditGalleryFiles({});
    setIsSaving(false);
  }

  async function handleDelete(client: ClientRow) {
    const ok = window.confirm(`Are you sure you want to delete ${client.OwnersFName} ${client.OwnersLName}?`);
    if (!ok) return;

    const fd = new FormData();
    fd.append("id", String(client.id));

    try {
      const res = await fetch(deleteEndpoint, {
        method: "POST",
        body: fd
      });
      const raw = await res.text();
      const data: { success?: boolean; message?: string } = JSON.parse(raw);
      if (!res.ok || !data.success) throw new Error(data.message ?? "Failed to delete client.");
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete client.");
    }
  }

  async function handleUpdate() {
    if (!editingClient || !editForm) return;

    const fd = new FormData();
    fd.append("id", String(editingClient.id));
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
    if (type === "Sale" && "Sold" in editForm) {
      fd.append("Sold", (editForm as { Sold?: string }).Sold ?? "");
    }

    if (editFeaturedImageFile) {
      fd.append("FeaturedImage", editFeaturedImageFile);
    }

    (["Gallery1", "Gallery2", "Gallery3", "Gallery4", "Gallery5", "Gallery6"] as const).forEach((key) => {
      const file = editGalleryFiles[key];
      if (file) fd.append(key, file);
    });

    setIsSaving(true);
    setError("");
    try {
      const res = await fetch(updateEndpoint, { method: "POST", body: fd });
      const raw = await res.text();
      const data: { success?: boolean; message?: string } = JSON.parse(raw);
      if (!res.ok || !data.success) throw new Error(data.message ?? "Failed to update client.");
      await reload();
      closeModal();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update client.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AdminPageShell title={title}>
      <section className="mt-6 space-y-5 sm:mt-7 sm:space-y-6">
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigate("/admin/clients")}
            className="inline-flex items-center rounded-xl bg-[#0f4c81] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0c3d68] active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f4c81] focus-visible:ring-offset-2"
          >
            ← Go Back to All Clients
          </button>
          <button
            type="button"
            onClick={() => navigate(type === "Sale" ? "/admin/clients/rent" : "/admin/clients/sale")}
            className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 focus-visible:ring-offset-2"
          >
            {type === "Sale" ? "View Rent Clients" : "View Sale Clients"}
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm sm:rounded-3xl">
          <div className="overflow-x-auto">
            <table className="min-w-[980px] text-left text-sm lg:min-w-[1120px]">
              <thead className="border-b border-slate-200 bg-white text-slate-600">
                <tr>
                  {[
                    "First Name",
                    "Last Name",
                    "Email",
                    "Contact Number",
                    "Type of Client",
                    "Bedroom",
                    "CR",
                    "Lot Size",
                    "Lot Size Unit",
                    "City",
                    "Featured Image",
                    "Featured Listing",
                    ...(type === "Sale" ? (["Sold"] as const) : ([] as const)),
                    "Last Activity",
                    "Actions"
                  ].map((heading) => (
                    <th key={heading} className="whitespace-nowrap px-3 py-3.5 font-medium sm:px-4 sm:py-4">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={type === "Sale" ? 14 : 13} className="px-4 py-6 text-center text-slate-500">
                      Loading {type.toLowerCase()} clients...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan={type === "Sale" ? 14 : 13} className="px-4 py-6 text-center text-red-600">
                      {error}
                    </td>
                  </tr>
                ) : clients.length === 0 ? (
                  <tr>
                    <td colSpan={type === "Sale" ? 14 : 13} className="px-4 py-6 text-center text-slate-500">
                      No {type.toLowerCase()} clients found.
                    </td>
                  </tr>
                ) : (
                  clients.map((client) => (
                    <tr key={client.id} className="text-slate-700">
                      <td className="whitespace-nowrap px-3 py-3.5 sm:px-4 sm:py-4">{client.OwnersFName}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 sm:px-4 sm:py-4">{client.OwnersLName}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 sm:px-4 sm:py-4">{client.OwnersEmail}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 sm:px-4 sm:py-4">{client.OwnersContact || "—"}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 sm:px-4 sm:py-4">
                        <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-700">{client.TypeClient}</span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 sm:px-4 sm:py-4">{client.Bedroom || "—"}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 sm:px-4 sm:py-4">{client.CR || "—"}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 sm:px-4 sm:py-4">{client.LotSize || "—"}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 sm:px-4 sm:py-4">{client.LotSizeUnit || "—"}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 sm:px-4 sm:py-4">{client.City || "—"}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 sm:px-4 sm:py-4">
                        {client.FeaturedImage ? (
                          <img
                            alt="Featured"
                            src={imageUrlFromStored(client.FeaturedImage, type)}
                            className="h-12 w-12 rounded-lg border border-slate-200 object-cover"
                          />
                        ) : (
                          <div className="h-12 w-12 rounded-lg border border-dashed border-slate-300 bg-slate-50" />
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 sm:px-4 sm:py-4">{client.FeaturedListing || "—"}</td>
                      {type === "Sale" ? (
                        <td className="whitespace-nowrap px-3 py-3.5 sm:px-4 sm:py-4">
                          {(client.Sold ?? "").trim() || "—"}
                        </td>
                      ) : null}
                      <td className="whitespace-nowrap px-3 py-3.5 sm:px-4 sm:py-4">{client.LastActivity || "—"}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 sm:px-4 sm:py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <ActionIconButton ariaLabel="Edit record" onClick={() => openEdit(client)} variant="edit">
                            <EditIcon />
                          </ActionIconButton>
                          <ActionIconButton ariaLabel="Delete record" onClick={() => void handleDelete(client)} variant="delete">
                            <TrashIcon />
                          </ActionIconButton>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-200 px-3 py-3.5 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:py-4">
            <p>
              Showing 1 - {totalClients} of {totalClients} Clients
            </p>
            <button
              type="button"
              onClick={() => void reload()}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
            >
              Refresh
            </button>
          </div>
        </div>
      </section>

      {isEditing && editingClient && editForm ? (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/30 p-3">
          <div className="mx-auto w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Edit {type} Client</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Update the details and click <span className="font-medium">Update</span>.
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">First Name</label>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-violet-400"
                  value={editForm.OwnersFName}
                  onChange={(e) => setEditForm((prev) => (prev ? { ...prev, OwnersFName: e.target.value } : prev))}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Lastname</label>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-violet-400"
                  value={editForm.OwnersLName}
                  onChange={(e) => setEditForm((prev) => (prev ? { ...prev, OwnersLName: e.target.value } : prev))}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-violet-400"
                  value={editForm.OwnersEmail}
                  onChange={(e) => setEditForm((prev) => (prev ? { ...prev, OwnersEmail: e.target.value } : prev))}
                  type="email"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Contact Number</label>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-violet-400"
                  value={editForm.OwnersContact}
                  onChange={(e) => setEditForm((prev) => (prev ? { ...prev, OwnersContact: e.target.value } : prev))}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Type of Client</label>
                <input className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none" value={type} disabled />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Featured Listing</label>
                <select
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-violet-400"
                  value={editForm.FeaturedListing}
                  onChange={(e) => setEditForm((prev) => (prev ? { ...prev, FeaturedListing: e.target.value } : prev))}
                >
                  <option value="0">None</option>
                  {Array.from({ length: 15 }, (_, i) => String(i + 1)).map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-slate-500">Allowed values: 1–15 only.</p>
              </div>
              {type === "Sale" && "Sold" in editForm ? (
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">Sold</label>
                  <select
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-violet-400"
                    value={(editForm as { Sold?: string }).Sold ?? ""}
                    onChange={(e) =>
                      setEditForm((prev) => (prev ? { ...prev, Sold: e.target.value } as typeof prev : prev))
                    }
                  >
                    <option value="">No value</option>
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                </div>
              ) : null}
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Bedroom</label>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-violet-400"
                  value={editForm.Bedroom}
                  onChange={(e) => setEditForm((prev) => (prev ? { ...prev, Bedroom: e.target.value } : prev))}
                  type="number"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">CR</label>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-violet-400"
                  value={editForm.CR}
                  onChange={(e) => setEditForm((prev) => (prev ? { ...prev, CR: e.target.value } : prev))}
                  type="number"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Lot Size</label>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-violet-400"
                  value={editForm.LotSize}
                  onChange={(e) => setEditForm((prev) => (prev ? { ...prev, LotSize: e.target.value } : prev))}
                  type="number"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">City</label>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-violet-400"
                  value={editForm.City}
                  onChange={(e) => setEditForm((prev) => (prev ? { ...prev, City: e.target.value } : prev))}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Lot Size Unit</label>
                <select
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-violet-400"
                  value={editForm.LotSizeUnit}
                  onChange={(e) => setEditForm((prev) => (prev ? { ...prev, LotSizeUnit: e.target.value } : prev))}
                >
                  {lotSizeUnits.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">Featured Image</label>
                <div className="mb-3 flex items-center gap-4">
                  {editForm.FeaturedImage ? (
                    <img
                      alt="Current featured"
                      src={imageUrlFromStored(editForm.FeaturedImage, type)}
                      className="h-20 w-20 rounded-lg border border-slate-200 object-cover"
                    />
                  ) : (
                    <div className="h-20 w-20 rounded-lg border border-dashed border-slate-300 bg-slate-50" />
                  )}
                  <div className="text-sm text-slate-500">
                    Optional: choose a new image file to replace the featured image.
                  </div>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    setEditFeaturedImageFile(file);
                  }}
                  className="w-full text-sm text-slate-700"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">Gallery Images (1-6)</label>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(["Gallery1", "Gallery2", "Gallery3", "Gallery4", "Gallery5", "Gallery6"] as const).map((key) => {
                    const previewValue = editForm[key];
                    return (
                      <div key={key}>
                        <div className="mb-1 text-xs font-medium text-slate-600">{key.replace("Gallery", "Gallery ")}</div>
                        {previewValue ? (
                          <img
                            alt={`${key} preview`}
                            src={imageUrlFromStored(previewValue, type)}
                            className="mb-2 h-16 w-full rounded-lg border border-slate-200 object-cover"
                          />
                        ) : (
                          <div className="mb-2 h-16 w-full rounded-lg border border-dashed border-slate-300 bg-slate-50" />
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            setEditGalleryFiles((prev) => {
                              if (!file) {
                                const next = { ...prev };
                                delete next[key];
                                return next;
                              }
                              return { ...prev, [key]: file };
                            });
                          }}
                          className="w-full text-sm text-slate-700"
                        />
                      </div>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs text-slate-500">Optional: upload a new image to replace the existing gallery image.</p>
              </div>

              <div className="md:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">Last Activity</label>
                <input
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none"
                  value={editForm.LastActivity}
                  disabled
                />
                <p className="mt-1 text-xs text-slate-500">
                  This value updates automatically when you save changes.
                </p>
              </div>
            </div>

            {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
              <button
                type="button"
                onClick={handleUpdate}
                disabled={isSaving}
                className="rounded-xl bg-[#3d2478] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2f1d5f] disabled:opacity-60"
              >
                {isSaving ? "Updating..." : "Update"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </AdminPageShell>
  );
}

