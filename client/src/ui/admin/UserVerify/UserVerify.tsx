import { useCallback, useEffect, useState } from "react";
import { phpUiUrl } from "../../lib/phpUiBase";
import { AdminPageShell } from "../AdminLayout";

const REJECT_REASON_PRESETS = [
  "Blurry ID",
  "Invalid Document",
  "Selfie Does Not Match ID",
  "Incomplete Submission",
] as const;

const QUEUE_ENDPOINT = phpUiUrl("/admin/UserVerify/GetVerificationQueue.php");
const APPROVE_ENDPOINT = phpUiUrl("/admin/UserVerify/ApproveUserVerification.php");
const REJECT_ENDPOINT = phpUiUrl("/admin/UserVerify/RejectUserVerification.php");

type VerificationUserRow = {
  id: number | string;
  fullName?: string;
  OwnersFName?: string | null;
  OwnersLName?: string | null;
  OwnersEmail?: string | null;
  OwnersContact?: string | null;
  verificationScore?: number;
  VerificationScore?: number;
  verificationStatus?: "pending" | "approved" | "rejected";
  VerificationRejected?: number | string;
  AdminVerified?: number | string;
  VerificationRejectReason?: string | null;
  VerificationSubmittedAt?: string | null;
  validIdUrl?: string;
  selfieUrl?: string;
};

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function statusBadge(status: VerificationUserRow["verificationStatus"]) {
  if (status === "approved") return "bg-emerald-50 text-emerald-800 ring-emerald-200";
  if (status === "rejected") return "bg-rose-50 text-rose-800 ring-rose-200";
  return "bg-amber-50 text-amber-800 ring-amber-200";
}

function statusLabel(status: VerificationUserRow["verificationStatus"]) {
  if (status === "approved") return "Approved";
  if (status === "rejected") return "Rejected";
  return "Pending review";
}

function docUrl(path: string | undefined): string {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return phpUiUrl(path);
}

export function UserVerify() {
  const [rows, setRows] = useState<VerificationUserRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [schemaReady, setSchemaReady] = useState(true);
  const [selected, setSelected] = useState<VerificationUserRow | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [rejectTarget, setRejectTarget] = useState<VerificationUserRow | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const load = useCallback(async () => {
    setIsLoading(true);
    setError("");
    setActionMessage("");
    try {
      const res = await fetch(QUEUE_ENDPOINT, { credentials: "include" });
      const data = JSON.parse(await res.text()) as {
        success?: boolean;
        message?: string;
        users?: VerificationUserRow[];
        schemaReady?: boolean;
      };
      if (res.status === 401) throw new Error("Please log in to the admin panel.");
      if (!res.ok || !data.success) throw new Error(data.message ?? "Could not load verification queue.");
      setSchemaReady(data.schemaReady !== false);
      setRows(data.users ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load verification queue.");
      setRows([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function approve(user: VerificationUserRow) {
    const id = Number(user.id);
    if (!Number.isFinite(id) || id <= 0) return;
    if (
      !window.confirm(
        `Approve verification for ${user.fullName ?? "this user"}? This will mark Valid ID, Selfie, and Admin approval as verified (+60 points).`,
      )
    ) {
      return;
    }

    setBusyId(id);
    setActionMessage("");
    try {
      const res = await fetch(APPROVE_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ userId: id }),
      });
      const data = JSON.parse(await res.text()) as { success?: boolean; message?: string };
      if (!res.ok || !data.success) throw new Error(data.message ?? "Approval failed.");
      setActionMessage(data.message ?? "User approved.");
      if (selected && Number(selected.id) === id) {
        setSelected({ ...selected, verificationStatus: "approved", AdminVerified: 1, VerificationRejected: 0 });
      }
      await load();
    } catch (e) {
      setActionMessage(e instanceof Error ? e.message : "Approval failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function submitReject() {
    if (!rejectTarget) return;
    const id = Number(rejectTarget.id);
    const reason = rejectReason.trim();
    if (!reason) {
      setActionMessage("Rejection reason is required.");
      return;
    }

    setBusyId(id);
    setActionMessage("");
    try {
      const res = await fetch(REJECT_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ userId: id, reason }),
      });
      const data = JSON.parse(await res.text()) as { success?: boolean; message?: string };
      if (!res.ok || !data.success) throw new Error(data.message ?? "Rejection failed.");
      setActionMessage(data.message ?? "User verification rejected.");
      setRejectTarget(null);
      setRejectReason("");
      if (selected && Number(selected.id) === id) {
        setSelected({
          ...selected,
          verificationStatus: "rejected",
          AdminVerified: 0,
          VerificationRejected: 1,
          VerificationRejectReason: reason,
        });
      }
      await load();
    } catch (e) {
      setActionMessage(e instanceof Error ? e.message : "Rejection failed.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AdminPageShell title="User Verify">
      <p className="mt-2 max-w-3xl text-sm text-slate-600">
        Review submitted identity documents and approve or reject user verification requests.
      </p>

      {!schemaReady ? (
        <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Run <code className="rounded bg-amber-100 px-1">database/migrate_user_identity_verification.sql</code> on your
          MySQL database to enable user verification.
        </div>
      ) : null}

      {error ? (
        <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</div>
      ) : null}

      {actionMessage ? (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800">
          {actionMessage}
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={3} className="px-4 py-12 text-center text-slate-500">
                    Loading…
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-12 text-center text-slate-500">
                    No verification submissions yet.
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const id = Number(row.id);
                  const active = selected && Number(selected.id) === id;
                  const score = row.verificationScore ?? row.VerificationScore ?? 0;
                  return (
                    <tr
                      key={String(row.id)}
                      onClick={() => setSelected(row)}
                      className={[
                        "cursor-pointer border-b border-slate-100 last:border-0 transition-colors",
                        active ? "bg-violet-50/80" : "hover:bg-slate-50/80",
                      ].join(" ")}
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{row.fullName ?? "—"}</p>
                        <p className="text-xs text-slate-500">ID #{row.id}</p>
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#3d2478]">{score}/100</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${statusBadge(row.verificationStatus)}`}
                        >
                          {statusLabel(row.verificationStatus)}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex min-h-[20rem] flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
          {!selected ? (
            <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-slate-500">
              Select a user to review documents and take action.
            </div>
          ) : (
            <>
              <div className="border-b border-slate-200 p-4">
                <h3 className="text-lg font-bold text-slate-900">{selected.fullName ?? "User"}</h3>
                <div className="mt-2 space-y-1 text-sm text-slate-600">
                  <p>
                    <span className="font-medium text-slate-800">Email:</span> {selected.OwnersEmail ?? "—"}
                  </p>
                  <p>
                    <span className="font-medium text-slate-800">Phone:</span> {selected.OwnersContact ?? "—"}
                  </p>
                  <p>
                    <span className="font-medium text-slate-800">Score:</span>{" "}
                    {selected.verificationScore ?? selected.VerificationScore ?? 0}/100
                  </p>
                  <p>
                    <span className="font-medium text-slate-800">Submitted:</span>{" "}
                    {formatDate(selected.VerificationSubmittedAt ?? null)}
                  </p>
                  <span
                    className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${statusBadge(selected.verificationStatus)}`}
                  >
                    {statusLabel(selected.verificationStatus)}
                  </span>
                  {selected.VerificationRejectReason ? (
                    <p className="text-sm text-rose-700">Reason: {selected.VerificationRejectReason}</p>
                  ) : null}
                </div>
              </div>

              <div className="grid flex-1 gap-4 p-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Valid ID</p>
                  {selected.validIdUrl ? (
                    <a href={docUrl(selected.validIdUrl)} target="_blank" rel="noopener noreferrer" className="mt-2 block">
                      <img
                        src={docUrl(selected.validIdUrl)}
                        alt="Valid ID"
                        className="mt-2 max-h-48 w-full rounded-lg border border-slate-200 object-contain bg-white"
                        onError={(e) => {
                          const target = e.currentTarget;
                          target.style.display = "none";
                          const link = target.nextElementSibling;
                          if (link) (link as HTMLElement).style.display = "block";
                        }}
                      />
                      <span className="mt-2 hidden text-sm font-semibold text-blue-600 hover:underline">
                        Open document (PDF or image)
                      </span>
                    </a>
                  ) : (
                    <p className="mt-2 text-sm text-slate-500">No document</p>
                  )}
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Selfie with ID</p>
                  {selected.selfieUrl ? (
                    <a href={docUrl(selected.selfieUrl)} target="_blank" rel="noopener noreferrer" className="mt-2 block">
                      <img
                        src={docUrl(selected.selfieUrl)}
                        alt="Selfie with ID"
                        className="mt-2 max-h-48 w-full rounded-lg border border-slate-200 object-contain bg-white"
                      />
                    </a>
                  ) : (
                    <p className="mt-2 text-sm text-slate-500">No document</p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 border-t border-slate-200 p-4">
                <button
                  type="button"
                  disabled={busyId === Number(selected.id) || selected.verificationStatus === "approved"}
                  onClick={() => void approve(selected)}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {busyId === Number(selected.id) ? "Working…" : "Approve Verification"}
                </button>
                <button
                  type="button"
                  disabled={busyId === Number(selected.id) || selected.verificationStatus === "approved"}
                  onClick={() => {
                    setRejectTarget(selected);
                    setRejectReason("");
                  }}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                >
                  Reject Verification
                </button>
                <a
                  href={docUrl(selected.validIdUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  View Documents
                </a>
              </div>
            </>
          )}
        </div>
      </div>

      {rejectTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Reject verification</h3>
            <p className="mt-1 text-sm text-slate-600">
              Provide a reason for {rejectTarget.fullName ?? "this user"}. They will be able to re-upload documents.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {REJECT_REASON_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setRejectReason(preset)}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  {preset}
                </button>
              ))}
            </div>
            <textarea
              rows={4}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Reason for rejection…"
              className="mt-4 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-violet-600"
            />
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busyId === Number(rejectTarget.id)}
                onClick={() => void submitReject()}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                Confirm reject
              </button>
              <button
                type="button"
                onClick={() => {
                  setRejectTarget(null);
                  setRejectReason("");
                }}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </AdminPageShell>
  );
}
