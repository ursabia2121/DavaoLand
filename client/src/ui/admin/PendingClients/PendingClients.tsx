import { useCallback, useEffect, useState } from "react";
import { phpUiUrl } from "../../lib/phpUiBase";
import { formatLotPricePeso, imageUrlFromStoredSale } from "../../lib/saleListingShared";
import { AdminPageShell } from "../AdminLayout";

const PENDING_ENDPOINT = phpUiUrl("/admin/PendingClients/GetPendingSaleClients.php");
const UPDATE_ENDPOINT = phpUiUrl("/admin/PendingClients/UpdateSaleListingApproval.php");

export type PendingSaleClientRow = {
  id: number | string;
  OwnersFName?: string | null;
  OwnersLName?: string | null;
  OwnersContact?: string | null;
  OwnersEmail?: string | null;
  PropertyType?: string | null;
  City?: string | null;
  Province?: string | null;
  Baranggay?: string | null;
  Purok?: string | null;
  FullAddress?: string | null;
  LotPrice?: string | number | null;
  FeaturedImage?: string | null;
  Status?: string | null;
  CreatedOn?: string | null;
  LastActivity?: string | null;
};

function ownerName(row: PendingSaleClientRow): string {
  return [row.OwnersFName, row.OwnersLName].filter(Boolean).join(" ").trim() || "—";
}

function locationLine(row: PendingSaleClientRow): string {
  const parts = [row.FullAddress, row.Purok, row.Baranggay, row.City, row.Province].filter((p) => p && String(p).trim());
  return parts.length > 0 ? parts.map(String).join(", ") : "—";
}

function formatSubmitted(value: string | null | undefined): string {
  if (!value || !String(value).trim()) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function PendingClients() {
  const [rows, setRows] = useState<PendingSaleClientRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [schemaReady, setSchemaReady] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [disapproveTarget, setDisapproveTarget] = useState<PendingSaleClientRow | null>(null);
  const [remarks, setRemarks] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const load = useCallback(async () => {
    setIsLoading(true);
    setError("");
    setActionMessage("");
    try {
      const res = await fetch(PENDING_ENDPOINT, { credentials: "include" });
      const raw = await res.text();
      const data = JSON.parse(raw) as {
        success?: boolean;
        message?: string;
        clients?: PendingSaleClientRow[];
        schemaReady?: boolean;
      };
      if (res.status === 401) {
        throw new Error("Please log in to the admin panel.");
      }
      if (!res.ok || !data.success) {
        throw new Error(data.message ?? "Could not load pending clients.");
      }
      setSchemaReady(data.schemaReady !== false);
      setRows(data.clients ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load pending clients.");
      setRows([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function updateStatus(id: number, action: "approve" | "disapprove", disapproveRemarks = "") {
    setBusyId(id);
    setActionMessage("");
    try {
      const res = await fetch(UPDATE_ENDPOINT, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          action,
          remarks: action === "disapprove" ? disapproveRemarks : undefined,
        }),
      });
      const raw = await res.text();
      const data = JSON.parse(raw) as { success?: boolean; message?: string };
      if (!res.ok || !data.success) {
        throw new Error(data.message ?? "Action failed.");
      }
      setActionMessage(data.message ?? "Updated.");
      setDisapproveTarget(null);
      setRemarks("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AdminPageShell title="Pending Clients">
      <p className="mt-2 max-w-3xl text-sm text-slate-600">
        Review user-submitted sale properties awaiting approval. Approved listings appear on{" "}
        <span className="font-semibold text-slate-800">/For-Sale</span> and featured sections; disapproved listings stay
        hidden from the public site.
      </p>

      {!schemaReady ? (
        <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Run the database migration{" "}
          <code className="rounded bg-white/80 px-1.5 py-0.5 text-xs">migrate_add_sale_status_column.sql</code> in phpMyAdmin
          to enable the approval workflow.
        </div>
      ) : null}

      {actionMessage ? (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          {actionMessage}
        </div>
      ) : null}

      {error ? (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
          <button type="button" onClick={() => void load()} className="ml-3 font-semibold underline">
            Retry
          </button>
        </div>
      ) : null}

      {isLoading ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-600">
          Loading pending listings…
        </div>
      ) : rows.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
          <p className="text-lg font-semibold text-slate-900">No pending sale listings</p>
          <p className="mt-2 text-sm text-slate-600">New user submissions will appear here for review.</p>
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Property</th>
                  <th className="px-4 py-3">Owner</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => {
                  const id = Number(row.id);
                  const img = imageUrlFromStoredSale(row.FeaturedImage);
                  const isBusy = busyId === id;
                  return (
                    <tr key={id} className="align-top hover:bg-slate-50/80">
                      <td className="px-4 py-4">
                        <div className="flex gap-3">
                          <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200">
                            {img ? (
                              <img src={img} alt="" className="h-full w-full object-cover" loading="lazy" />
                            ) : (
                              <div className="flex h-full items-center justify-center text-[10px] text-slate-400">No photo</div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900">{row.PropertyType?.trim() || "Property"}</p>
                            <p className="mt-0.5 text-sm font-medium text-[#3d2478]">{formatLotPricePeso(row.LotPrice)}</p>
                            <p className="mt-1 line-clamp-2 text-xs text-slate-600">{locationLine(row)}</p>
                            <span className="mt-2 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-900">
                              Pending
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-medium text-slate-900">{ownerName(row)}</p>
                        <p className="mt-1 break-all text-xs text-slate-600">{row.OwnersEmail?.trim() || "—"}</p>
                      </td>
                      <td className="px-4 py-4 text-slate-700">{row.OwnersContact?.trim() || "—"}</td>
                      <td className="px-4 py-4 whitespace-nowrap text-slate-600">
                        {formatSubmitted(row.CreatedOn ?? row.LastActivity)}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-col items-end gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void updateStatus(id, "approve")}
                            className="inline-flex min-w-[5.5rem] items-center justify-center rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-50"
                          >
                            {isBusy ? "…" : "Approve"}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setDisapproveTarget(row);
                              setRemarks("");
                            }}
                            className="inline-flex min-w-[5.5rem] items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-800 transition hover:bg-rose-100 disabled:opacity-50"
                          >
                            Disapprove
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {disapproveTarget ? (
        <div className="fixed inset-0 z-[120] flex items-end justify-center bg-slate-900/50 p-4 sm:items-center" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Disapprove listing</h2>
            <p className="mt-2 text-sm text-slate-600">
              {ownerName(disapproveTarget)} — {disapproveTarget.PropertyType || "Property"} in {disapproveTarget.City || "—"}
            </p>
            <label className="mt-4 block text-sm font-semibold text-slate-800">
              Remarks (optional)
              <textarea
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                rows={3}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-[#3d2478] focus:outline-none focus:ring-2 focus:ring-[#3d2478]/20"
                placeholder="Reason for disapproval (visible to admins only)"
              />
            </label>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setDisapproveTarget(null)}
                disabled={busyId !== null}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId !== null}
                onClick={() => void updateStatus(Number(disapproveTarget.id), "disapprove", remarks)}
                className="rounded-xl bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
              >
                {busyId !== null ? "Saving…" : "Confirm disapprove"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </AdminPageShell>
  );
}
