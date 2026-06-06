import { FormEvent, useEffect, useRef, useState } from "react";
import type { AuthUser } from "./userAuth";
import {
  getUploadSelfieIdEndpoint,
  getUploadValidIdEndpoint,
  getUserSettingsEndpoint,
  verificationAuthBody,
  verificationDocumentUrl,
  type VerificationStatus,
} from "./verificationEndpoints";

function stepIcon(step: VerificationStatus["steps"][number]) {
  if (step.status === "complete" || step.done) return "✅";
  if (step.status === "rejected") return "❌";
  if (step.status === "pending_review") return "📄";
  return "⏳";
}

function stepBadge(step: VerificationStatus["steps"][number]) {
  if (step.status === "complete" || step.done) {
    return { text: "Verified", className: "bg-emerald-600 text-white" };
  }
  if (step.status === "pending_review") {
    return { text: "Pending Review", className: "bg-sky-100 text-sky-800" };
  }
  if (step.status === "rejected") {
    return { text: "Rejected", className: "bg-rose-100 text-rose-800" };
  }
  return { text: "Pending", className: "bg-amber-100 text-amber-800" };
}

function stepCardClass(step: VerificationStatus["steps"][number]) {
  if (step.status === "complete" || step.done) return "border-emerald-200 bg-emerald-50/50";
  if (step.status === "pending_review") return "border-sky-200 bg-sky-50/40";
  if (step.status === "rejected") return "border-rose-200 bg-rose-50/40";
  return "border-slate-200 bg-white/80";
}

type Props = {
  authUser: AuthUser;
  verification: VerificationStatus | null;
  schemaReady: boolean;
  setupMessage?: string | null;
  settingsLoading: boolean;
  onReload: () => void;
};

export function UserVerificationPanel({
  authUser,
  verification,
  schemaReady,
  setupMessage,
  settingsLoading,
  onReload,
}: Props) {
  const userId = Number(authUser.id);
  const ownersContact = verification?.ownersContact ?? authUser.contact ?? "";

  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  const [phoneOtp, setPhoneOtp] = useState("");
  const [phoneBusy, setPhoneBusy] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [validIdBusy, setValidIdBusy] = useState(false);
  const [selfieBusy, setSelfieBusy] = useState(false);

  const validIdInputRef = useRef<HTMLInputElement>(null);
  const selfieInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (resendCooldown <= 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  async function sendContactOtp() {
    setPhoneBusy(true);
    setMessage("");
    setDevOtpHint(null);
    try {
      const res = await fetch(getUserSettingsEndpoint(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...verificationAuthBody(authUser), action: "send_contact_otp" }),
      });
      const raw = await res.text();
      let data: {
        success?: boolean;
        message?: string;
        devOtp?: string;
        devMode?: boolean;
        retryAfterSeconds?: number;
      };
      try {
        data = JSON.parse(raw) as typeof data;
      } catch {
        throw new Error("Server returned an invalid response. Check Apache/PHP is running.");
      }
      if (!res.ok || !data.success) {
        if (typeof data.retryAfterSeconds === "number" && data.retryAfterSeconds > 0) {
          setResendCooldown(data.retryAfterSeconds);
        }
        const smsError = (data as { smsError?: string }).smsError;
        const detail = smsError ? `${data.message ?? "SMS failed."} (${smsError})` : data.message;
        throw new Error(detail ?? "Failed to send OTP. Please try again later.");
      }
      setOtpSent(true);
      setResendCooldown(60);
      setIsError(false);
      setMessage(data.message ?? "OTP sent successfully to your mobile number.");
      if (data.devOtp) {
        setDevOtpHint(`Localhost test code: ${data.devOtp}`);
      }
    } catch (e) {
      setIsError(true);
      setMessage(e instanceof Error ? e.message : "Failed to send OTP. Please try again later.");
    } finally {
      setPhoneBusy(false);
    }
  }

  async function verifyContactOtp(event: FormEvent) {
    event.preventDefault();
    const code = phoneOtp.replace(/\D/g, "");
    if (code.length !== 6) {
      setIsError(true);
      setMessage("Please enter the 6-digit verification code.");
      return;
    }
    setPhoneBusy(true);
    setMessage("");
    try {
      const res = await fetch(getUserSettingsEndpoint(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...verificationAuthBody(authUser), action: "verify_contact_otp", code }),
      });
      const raw = await res.text();
      let data: { success?: boolean; message?: string };
      try {
        data = JSON.parse(raw) as typeof data;
      } catch {
        throw new Error("Server returned an invalid response.");
      }
      if (!res.ok || !data.success) {
        throw new Error(data.message ?? "Incorrect verification code. Please try again.");
      }
      setPhoneOtp("");
      setOtpSent(false);
      setDevOtpHint(null);
      setIsError(false);
      setMessage(data.message ?? "✅ Phone Number Verified Successfully");
      onReload();
    } catch (e) {
      setIsError(true);
      setMessage(e instanceof Error ? e.message : "Verification failed. Please try again.");
    } finally {
      setPhoneBusy(false);
    }
  }

  async function uploadDocument(kind: "validId" | "selfie", file: File) {
    const endpoint = kind === "validId" ? getUploadValidIdEndpoint() : getUploadSelfieIdEndpoint();
    const field = kind === "validId" ? "validId" : "selfieWithId";
    const setBusy = kind === "validId" ? setValidIdBusy : setSelfieBusy;
    const auth = verificationAuthBody(authUser);

    setBusy(true);
    setMessage("");
    try {
      const form = new FormData();
      form.append(field, file);
      form.append("id", String(auth.id));
      form.append("email", auth.email);
      form.append("sourceTable", auth.sourceTable);

      const res = await fetch(endpoint, { method: "POST", body: form });
      const raw = await res.text();
      let data: { success?: boolean; message?: string; verification?: VerificationStatus };
      try {
        data = JSON.parse(raw) as typeof data;
      } catch {
        throw new Error("Server returned an invalid response.");
      }
      if (!res.ok || !data.success) {
        throw new Error(data.message ?? "Upload failed.");
      }
      setIsError(false);
      setMessage(data.message ?? "Document submitted for review.");
      onReload();
    } catch (e) {
      setIsError(true);
      setMessage(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  if (!Number.isFinite(userId) || userId <= 0) {
    return null;
  }

  const score = verification?.score ?? 0;
  const maxScore = verification?.maxScore ?? 100;
  const progress = Math.min(100, Math.round((score / maxScore) * 100));

  return (
    <div className="rounded-2xl border border-[#3d2478]/15 bg-gradient-to-br from-white to-violet-50/40 p-5 shadow-sm sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#3d2478]/70">Trust &amp; Safety</p>
          <h2 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">User Verification Score</h2>
          <p className="mt-1 text-sm text-slate-600">Complete each step to build trust and unlock your full score.</p>
        </div>
        <div className="shrink-0 rounded-2xl bg-[#3d2478] px-5 py-3 text-center text-white shadow-md">
          <p className="text-xs font-medium uppercase tracking-wide text-white/80">Score</p>
          <p className="text-3xl font-extrabold leading-tight">
            {score}
            <span className="text-lg font-semibold text-white/70">/{maxScore}</span>
          </p>
        </div>
      </div>

      <div className="mt-5">
        <div className="mb-1 flex justify-between text-xs font-medium text-slate-500">
          <span>Progress</span>
          <span>{progress}%</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-slate-200/80">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#3d2478] to-[#8b6fd4] transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {!schemaReady && setupMessage ? (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">{setupMessage}</p>
      ) : null}

      {verification?.adminVerified ? (
        <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800">
          ✅ Fully Verified User — your identity has been approved by our team.
        </p>
      ) : null}

      {verification?.awaitingAdminReview ? (
        <p className="mt-4 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-sm font-medium text-sky-900">
          ✅ Documents Submitted · ⏳ Waiting for Admin Review
          <span className="mt-1 block text-xs font-normal text-sky-800">
            Your documents have been received. Verification points will be awarded after an administrator approves
            them.
          </span>
        </p>
      ) : null}

      {verification?.adminRejected ? (
        <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          ❌ Verification Rejected
          {verification.rejectReason ? `: ${verification.rejectReason}` : "."} Please re-upload your documents.
        </p>
      ) : null}

      {settingsLoading ? (
        <p className="mt-6 text-sm text-slate-500">Loading verification status…</p>
      ) : verification ? (
        <ul className="mt-6 grid gap-3 sm:gap-4">
          {verification.steps.map((step) => (
            <li key={step.key} className={["rounded-xl border px-4 py-3 transition-colors", stepCardClass(step)].join(" ")}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base">{stepIcon(step)}</span>
                <p className="flex-1 text-sm font-semibold text-slate-900">
                  {step.label}
                  {step.points > 0 ? (
                    <span className="ml-1.5 inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                      +{step.points} pts
                    </span>
                  ) : null}
                </p>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${stepBadge(step).className}`}
                >
                  {stepBadge(step).text}
                </span>
              </div>

              {step.key === "email" ? (
                <p className="mt-2 text-xs text-slate-600">
                  {step.done
                    ? "Completed when you signed up — your email is locked in your profile below."
                    : "Email must be verified during sign up before you can log in."}
                </p>
              ) : null}

              {step.key === "phone" && step.done ? (
                <p className="mt-2 text-xs text-emerald-700">
                  ✅ Phone Verified (+20 Points) — your contact number is locked in your profile.
                </p>
              ) : null}

              {step.key === "phone" && !step.done ? (
                <div className="mt-3 space-y-3">
                  <div className="rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Phone Number</p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900">
                      {ownersContact || "Not set — add in Account Information below"}
                    </p>
                  </div>
                  {!otpSent ? (
                    <button
                      type="button"
                      disabled={phoneBusy || !ownersContact || !schemaReady || resendCooldown > 0}
                      onClick={() => void sendContactOtp()}
                      className="rounded-lg bg-[#3d2478] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#2f1b5c] disabled:opacity-50"
                    >
                      {phoneBusy ? "Sending…" : resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Send OTP"}
                    </button>
                  ) : (
                    <form onSubmit={verifyContactOtp} className="space-y-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-700">OTP Code</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={phoneOtp}
                          onChange={(e) => setPhoneOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                          className="h-10 w-full max-w-[9rem] rounded-lg border border-slate-300 px-3 text-sm tracking-[0.3em]"
                          placeholder="000000"
                          autoComplete="one-time-code"
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="submit"
                          disabled={phoneBusy || phoneOtp.length !== 6}
                          className="rounded-lg bg-[#3d2478] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2f1b5c] disabled:opacity-50"
                        >
                          {phoneBusy ? "Verifying…" : "Verify OTP"}
                        </button>
                        <button
                          type="button"
                          disabled={phoneBusy || resendCooldown > 0}
                          onClick={() => void sendContactOtp()}
                          className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50"
                        >
                          {resendCooldown > 0 ? `Resend OTP (${resendCooldown}s)` : "Resend OTP"}
                        </button>
                      </div>
                    </form>
                  )}
                  {devOtpHint ? (
                    <p className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-mono text-blue-800">
                      {devOtpHint}
                    </p>
                  ) : null}
                  {!ownersContact ? (
                    <p className="text-xs text-amber-700">Add your contact number in Account Information below first.</p>
                  ) : null}
                </div>
              ) : null}

              {step.key === "validId" ? (
                <div className="mt-3 space-y-2">
                  {verification.validIdUploaded && !verification.validIdVerified ? (
                    <p className="text-xs text-sky-800">
                      📄 Valid ID received — pending admin review. No verification points awarded yet.
                    </p>
                  ) : null}
                  {verification.validIdVerified ? (
                    <p className="text-xs text-emerald-700">✅ Valid ID verified by admin (+20 points).</p>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      ref={validIdInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void uploadDocument("validId", file);
                        e.target.value = "";
                      }}
                    />
                    <button
                      type="button"
                      disabled={validIdBusy || !schemaReady || verification.validIdVerified}
                      onClick={() => validIdInputRef.current?.click()}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                    >
                      {validIdBusy
                        ? "Uploading…"
                        : verification.validIdUploaded
                          ? "Replace valid ID"
                          : "Upload valid ID"}
                    </button>
                    {verification.validIdUploaded ? (
                      <a
                        href={verificationDocumentUrl("valid_id", userId)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-blue-600 hover:underline"
                      >
                        Preview
                      </a>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {step.key === "selfie" ? (
                <div className="mt-3 space-y-2">
                  {verification.selfieUploaded && !verification.selfieVerified ? (
                    <p className="text-xs text-sky-800">
                      📄 Selfie received — pending admin review. No verification points awarded yet.
                    </p>
                  ) : null}
                  {verification.selfieVerified ? (
                    <p className="text-xs text-emerald-700">✅ Selfie verified by admin (+20 points).</p>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      ref={selfieInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void uploadDocument("selfie", file);
                        e.target.value = "";
                      }}
                    />
                    <button
                      type="button"
                      disabled={
                        selfieBusy || !verification.validIdUploaded || !schemaReady || verification.selfieVerified
                      }
                      onClick={() => selfieInputRef.current?.click()}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                    >
                      {selfieBusy
                        ? "Uploading…"
                        : verification.selfieUploaded
                          ? "Replace selfie with ID"
                          : "Upload selfie with ID"}
                    </button>
                    {verification.selfieUploaded ? (
                      <a
                        href={verificationDocumentUrl("selfie", userId)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-blue-600 hover:underline"
                      >
                        Preview
                      </a>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {step.key === "admin" && step.status === "pending_review" ? (
                <p className="mt-2 text-xs text-sky-800">
                  ⏳ Your documents are in the admin review queue. You will be notified when verification is complete.
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 text-sm text-slate-500">Verification status will appear after settings load.</p>
      )}

      {message ? (
        <p
          className={`mt-4 rounded-xl px-3 py-2 text-sm ${isError ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}
