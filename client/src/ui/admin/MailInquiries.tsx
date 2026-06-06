import { useCallback, useEffect, useState } from "react";
import {
  getInquiryDetailEndpoint,
  getMailInquiriesEndpoint,
  getPostInquiryReplyEndpoint,
} from "../lib/saleListingShared";
import { AdminPageShell } from "./AdminLayout";

type InquiryRow = {
  id: number | string;
  BuyerName: string;
  BuyerEmail: string;
  BuyerPhone?: string | null;
  BuyerMessage: string;
  PropertyId?: number | string | null;
  PropertyType?: string | null;
  ListingKind?: string | null;
  PropertyLabel?: string | null;
  Status?: string | null;
  CreatedAt?: string | null;
  UnreadByAdmin?: number | string | null;
  messageCount?: number;
};

type ThreadMessage = {
  id: number | string;
  InquiryId?: number | string;
  SenderRole: "buyer" | "admin" | string;
  SenderName?: string;
  SenderEmail?: string;
  MessageBody: string;
  CreatedAt?: string | null;
};

type InquiryDetail = InquiryRow & Record<string, unknown>;

function statusBadgeClass(status: string) {
  const s = status.toLowerCase();
  if (s === "replied") return "bg-blue-50 text-blue-800 ring-blue-200";
  if (s === "closed") return "bg-slate-100 text-slate-700 ring-slate-200";
  return "bg-emerald-50 text-emerald-800 ring-emerald-200";
}

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function MailInquiries() {
  const [rows, setRows] = useState<InquiryRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<InquiryDetail | null>(null);
  const [messages, setMessages] = useState<ThreadMessage[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [replyText, setReplyText] = useState("");
  const [replyBusy, setReplyBusy] = useState(false);
  const [replySuccess, setReplySuccess] = useState("");

  const loadList = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const res = await fetch(getMailInquiriesEndpoint(), { credentials: "include" });
      const raw = await res.text();
      const data = JSON.parse(raw) as {
        success?: boolean;
        message?: string;
        inquiries?: InquiryRow[];
      };
      if (res.status === 401) {
        throw new Error("Please log in to the admin panel.");
      }
      if (!res.ok || !data.success) {
        throw new Error(data.message ?? "Could not load inquiries.");
      }
      setRows(data.inquiries ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load inquiries.");
      setRows([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadDetail = useCallback(async (id: number) => {
    setDetailLoading(true);
    setDetailError("");
    setReplySuccess("");
    try {
      const res = await fetch(`${getInquiryDetailEndpoint()}?id=${id}`, { credentials: "include" });
      const raw = await res.text();
      const data = JSON.parse(raw) as {
        success?: boolean;
        message?: string;
        inquiry?: InquiryDetail;
        messages?: ThreadMessage[];
      };
      if (res.status === 401) {
        throw new Error("Please log in to the admin panel.");
      }
      if (!res.ok || !data.success || !data.inquiry) {
        throw new Error(data.message ?? "Could not load inquiry.");
      }
      setDetail(data.inquiry);
      setMessages(data.messages ?? []);
      setRows((prev) =>
        prev.map((r) => (Number(r.id) === id ? { ...r, UnreadByAdmin: 0 } : r))
      );
    } catch (e) {
      setDetailError(e instanceof Error ? e.message : "Failed to load conversation.");
      setDetail(null);
      setMessages([]);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    if (selectedId == null) {
      setDetail(null);
      setMessages([]);
      return;
    }
    void loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  async function sendReply() {
    if (selectedId == null || !replyText.trim()) return;
    setReplyBusy(true);
    setReplySuccess("");
    setDetailError("");
    try {
      const res = await fetch(getPostInquiryReplyEndpoint(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ inquiryId: selectedId, message: replyText.trim() }),
      });
      const data = JSON.parse(await res.text()) as { success?: boolean; message?: string };
      if (!res.ok || !data.success) {
        throw new Error(data.message ?? "Could not send reply.");
      }
      setReplyText("");
      setReplySuccess(data.message ?? "Reply sent.");
      await loadDetail(selectedId);
      void loadList();
    } catch (e) {
      setDetailError(e instanceof Error ? e.message : "Failed to send reply.");
    } finally {
      setReplyBusy(false);
    }
  }

  const selectedRow = selectedId != null ? rows.find((r) => Number(r.id) === selectedId) : null;

  return (
    <AdminPageShell title="Mail Inquiries">
      <p className="mt-2 max-w-2xl text-sm text-slate-600">
        Property listing inquiries and Contact Us form messages are stored here, emailed to your admin inbox, and can be
        continued in a conversation thread below.
      </p>

      {error ? (
        <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
          <button type="button" onClick={() => void loadList()} className="mt-3 block text-sm font-semibold underline">
            Try again
          </button>
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="whitespace-nowrap px-4 py-3">Date</th>
                <th className="whitespace-nowrap px-4 py-3">Buyer</th>
                <th className="whitespace-nowrap px-4 py-3">Property</th>
                <th className="whitespace-nowrap px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-12 text-center text-slate-500">
                    Loading inquiries…
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-12 text-center text-slate-500">
                    No inquiries yet.
                  </td>
                </tr>
              ) : (
                rows.map((r) => {
                  const id = Number(r.id);
                  const unread = Number(r.UnreadByAdmin ?? 0) === 1;
                  const active = selectedId === id;
                  return (
                    <tr
                      key={String(r.id)}
                      onClick={() => setSelectedId(id)}
                      className={[
                        "cursor-pointer border-b border-slate-100 last:border-0 transition-colors",
                        active ? "bg-blue-50/80" : "hover:bg-slate-50/80",
                      ].join(" ")}
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        <span className="flex items-center gap-2">
                          {unread ? (
                            <span className="size-2 shrink-0 rounded-full bg-blue-600" title="Unread" />
                          ) : null}
                          {formatDate(r.CreatedAt ?? null)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{r.BuyerName}</p>
                        <p className="text-xs text-slate-500">{r.BuyerEmail}</p>
                        {r.BuyerPhone ? <p className="text-xs text-slate-500">{r.BuyerPhone}</p> : null}
                      </td>
                      <td className="max-w-[12rem] px-4 py-3 text-slate-700">
                        <p className="line-clamp-2">{r.PropertyLabel?.trim() || "—"}</p>
                        <p className="text-xs text-slate-500">
                          {r.ListingKind === "Contact" ? "Contact Us" : r.ListingKind ?? "Sale"}
                          {r.PropertyId ? ` · #${r.PropertyId}` : ""}
                          {r.PropertyType && r.ListingKind !== "Contact" ? ` · ${r.PropertyType}` : ""}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${statusBadgeClass(
                            r.Status ?? "New"
                          )}`}
                        >
                          {r.Status ?? "New"}
                        </span>
                        {(r.messageCount ?? 1) > 1 ? (
                          <p className="mt-1 text-xs text-slate-500">{r.messageCount} messages</p>
                        ) : null}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex min-h-[20rem] flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
          {selectedId == null ? (
            <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-slate-500">
              Select an inquiry to view the conversation and reply.
            </div>
          ) : detailLoading && !detail ? (
            <div className="flex flex-1 items-center justify-center p-8 text-sm text-slate-500">Loading conversation…</div>
          ) : (
            <>
              <div className="border-b border-slate-200 p-4">
                <h3 className="text-lg font-bold text-slate-900">
                  {detail?.BuyerName ?? selectedRow?.BuyerName ?? "Inquiry"}
                </h3>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                  <a href={`mailto:${detail?.BuyerEmail ?? selectedRow?.BuyerEmail}`} className="text-blue-600 hover:underline">
                    {detail?.BuyerEmail ?? selectedRow?.BuyerEmail}
                  </a>
                  {(detail?.BuyerPhone ?? selectedRow?.BuyerPhone) ? (
                    <a
                      href={`tel:${String(detail?.BuyerPhone ?? selectedRow?.BuyerPhone).replace(/\s/g, "")}`}
                      className="text-blue-600 hover:underline"
                    >
                      {String(detail?.BuyerPhone ?? selectedRow?.BuyerPhone)}
                    </a>
                  ) : null}
                </div>
                <p className="mt-2 text-sm font-medium text-slate-800">
                  {detail?.PropertyLabel ?? selectedRow?.PropertyLabel ?? "—"}
                </p>
                <p className="text-xs text-slate-500">
                  {formatDate(String(detail?.CreatedAt ?? selectedRow?.CreatedAt ?? ""))}
                  {" · "}
                  <span
                    className={`inline rounded-full px-2 py-0.5 font-semibold ring-1 ${statusBadgeClass(
                      String(detail?.Status ?? selectedRow?.Status ?? "New")
                    )}`}
                  >
                    {String(detail?.Status ?? selectedRow?.Status ?? "New")}
                  </span>
                </p>
              </div>

              <div className="flex min-h-0 flex-1 flex-col">
                <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
                  {detailError && !detail ? (
                    <p className="text-sm text-rose-600">{detailError}</p>
                  ) : messages.length === 0 ? (
                    <p className="text-sm text-slate-500">No messages in thread.</p>
                  ) : (
                    messages.map((m) => {
                      const isAdmin = m.SenderRole === "admin";
                      return (
                        <div
                          key={String(m.id)}
                          className={`flex ${isAdmin ? "justify-end" : "justify-start"}`}
                        >
                          <div
                            className={[
                              "max-w-[92%] rounded-2xl px-4 py-3 text-sm shadow-sm ring-1",
                              isAdmin
                                ? "bg-blue-600 text-white ring-blue-700/30"
                                : "bg-slate-50 text-slate-800 ring-slate-200",
                            ].join(" ")}
                          >
                            <p className="text-xs font-semibold opacity-80">
                              {m.SenderName || (isAdmin ? "Admin" : "Buyer")}
                              {m.CreatedAt ? ` · ${formatDate(m.CreatedAt)}` : ""}
                            </p>
                            <p className="mt-1 whitespace-pre-wrap">{m.MessageBody}</p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="border-t border-slate-200 p-4">
                  <label className="mb-1 block text-sm font-medium text-slate-700">Reply to buyer</label>
                  <textarea
                    rows={3}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Type your reply…"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
                  />
                  {detailError ? <p className="mt-2 text-sm text-rose-600">{detailError}</p> : null}
                  {replySuccess ? <p className="mt-2 text-sm font-medium text-emerald-700">{replySuccess}</p> : null}
                  <button
                    type="button"
                    disabled={replyBusy || !replyText.trim()}
                    onClick={() => void sendReply()}
                    className="mt-3 w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
                  >
                    {replyBusy ? "Sending…" : "Send reply"}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </AdminPageShell>
  );
}
