import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { phpUiUrl } from "../../../lib/phpUiBase";
import { storeUser, type AuthUser } from "./userAuth";

type RegisterResponse = {
  success?: boolean;
  message?: string;
  requiresVerification?: boolean;
  email?: string;
  error?: string;
  devLogged?: boolean;
};

type VerifyResponse = {
  success?: boolean;
  message?: string;
  user?: Partial<AuthUser> & Record<string, unknown>;
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getRegisterEndpoint(): string {
  const fromEnv = import.meta.env.VITE_USER_REGISTER_URL as string | undefined;
  if (fromEnv?.trim()) return fromEnv.trim();
  return phpUiUrl("/pages/home/UserRegister/api/user_register.php");
}

function getVerifyEndpoint(): string {
  return phpUiUrl("/pages/home/UserRegister/api/user_verify_registration.php");
}

function getResendEndpoint(): string {
  return phpUiUrl("/pages/home/UserRegister/api/user_resend_verification.php");
}

function coerceAuthUser(user: VerifyResponse["user"]): AuthUser | null {
  if (!user) return null;
  const emailVal = typeof user.email === "string" ? user.email.trim() : "";
  const firstnameVal = typeof user.firstname === "string" ? user.firstname.trim() : "";
  const lastnameVal = typeof user.lastname === "string" ? user.lastname.trim() : "";
  if (!emailVal || !firstnameVal || !lastnameVal) return null;
  const id = typeof user.id === "number" || typeof user.id === "string" ? user.id : "";
  if (id === "") return null;
  const contactVal = typeof user.contact === "string" ? user.contact.trim() : "";
  return {
    id,
    firstname: firstnameVal,
    lastname: lastnameVal,
    email: emailVal,
    contact: contactVal || undefined,
    sourceTable: typeof user.sourceTable === "string" ? user.sourceTable : undefined,
  };
}

export function UserRegister() {
  const navigate = useNavigate();
  const otpInputRef = useRef<HTMLInputElement>(null);
  const [firstname, setFirstname] = useState("");
  const [lastname, setLastname] = useState("");
  const [contact, setContact] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [showVerification, setShowVerification] = useState(false);
  const [pendingEmail, setPendingEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [verifyMessage, setVerifyMessage] = useState("");
  const [verifyIsError, setVerifyIsError] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const normalizedEmail = useMemo(() => email.trim().toLowerCase(), [email]);

  const canSubmit = useMemo(
    () =>
      firstname.trim() !== "" &&
      lastname.trim() !== "" &&
      contact.trim() !== "" &&
      email.trim() !== "" &&
      password.trim() !== "" &&
      confirmPassword.trim() !== "",
    [firstname, lastname, contact, email, password, confirmPassword],
  );

  useEffect(() => {
    if (showVerification) {
      otpInputRef.current?.focus();
    }
  }, [showVerification]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (!canSubmit) {
      setIsError(true);
      setMessage("Please fill in all required fields.");
      return;
    }
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      setIsError(true);
      setMessage("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setIsError(true);
      setMessage("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setIsError(true);
      setMessage("Password and Confirm Password do not match.");
      return;
    }

    const contactTrimmed = contact.trim();
    if (!/^\d+$/.test(contactTrimmed)) {
      setIsError(true);
      setMessage("Contact must contain numbers only.");
      return;
    }
    if (contactTrimmed.length < 7 || contactTrimmed.length > 32) {
      setIsError(true);
      setMessage("Contact must be between 7 and 32 digits.");
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(getRegisterEndpoint(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          firstname: firstname.trim(),
          lastname: lastname.trim(),
          contact: contactTrimmed,
          email: normalizedEmail,
          password,
          confirmPassword,
        }),
      });
      const raw = await response.text();
      let data: RegisterResponse;
      try {
        data = JSON.parse(raw) as RegisterResponse;
      } catch {
        setIsError(true);
        setMessage("Registration server returned an invalid response. Check Apache/PHP service.");
        return;
      }

      if (response.ok && data.success && data.requiresVerification) {
        setIsError(false);
        setMessage(
          data.devLogged
            ? "Local dev mode: open client/src/ui/storage/dev_verification_otp.log for your verification code."
            : "",
        );
        setPendingEmail(data.email ?? normalizedEmail);
        setOtp("");
        setVerifyMessage("");
        setVerifyIsError(false);
        setShowVerification(true);
        return;
      }

      setIsError(!data.success);
      const detail = typeof data.error === "string" && data.error.trim() !== "" ? ` (${data.error})` : "";
      setMessage((data.message ?? "Unexpected server response.") + detail);
    } catch {
      setIsError(true);
      setMessage("Unable to connect to registration server. Ensure XAMPP Apache/MySQL are running.");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = otp.replace(/\D/g, "");
    if (code.length < 6) {
      setVerifyIsError(true);
      setVerifyMessage("Please enter the 6-digit verification code.");
      return;
    }

    setIsVerifying(true);
    setVerifyMessage("");
    try {
      const response = await fetch(getVerifyEndpoint(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: pendingEmail, code }),
      });
      const raw = await response.text();
      let data: VerifyResponse;
      try {
        data = JSON.parse(raw) as VerifyResponse;
      } catch {
        setVerifyIsError(true);
        setVerifyMessage("Verification server returned an invalid response.");
        return;
      }

      if (response.ok && data.success) {
        const authUser = coerceAuthUser(data.user);
        if (authUser) {
          storeUser(authUser);
        }
        setShowVerification(false);
        navigate("/", { replace: true });
        return;
      }

      setVerifyIsError(true);
      setVerifyMessage(data.message ?? "Verification failed.");
    } catch {
      setVerifyIsError(true);
      setVerifyMessage("Unable to reach the verification server.");
    } finally {
      setIsVerifying(false);
    }
  }

  async function handleResend() {
    setIsResending(true);
    setVerifyMessage("");
    try {
      const response = await fetch(getResendEndpoint(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: pendingEmail }),
      });
      const raw = await response.text();
      const data = JSON.parse(raw) as { success?: boolean; message?: string };
      setVerifyIsError(!data.success);
      setVerifyMessage(data.message ?? (data.success ? "Code sent." : "Could not resend code."));
      if (data.success) {
        setOtp("");
        otpInputRef.current?.focus();
      }
    } catch {
      setVerifyIsError(true);
      setVerifyMessage("Unable to resend verification code.");
    } finally {
      setIsResending(false);
    }
  }

  return (
    <section className="min-h-dvh bg-slate-50 px-4 py-10">
      <div className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Create account</p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">Sign Up</h1>
        <p className="mt-1 text-sm text-slate-600">Register to save properties, inquiries, and updates.</p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="register-firstname" className="mb-1 block text-sm font-medium text-slate-700">
                Firstname
              </label>
              <input
                id="register-firstname"
                type="text"
                value={firstname}
                onChange={(event) => setFirstname(event.target.value)}
                className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-blue-600"
                placeholder="Juan"
                required
                disabled={showVerification}
              />
            </div>
            <div>
              <label htmlFor="register-lastname" className="mb-1 block text-sm font-medium text-slate-700">
                Lastname
              </label>
              <input
                id="register-lastname"
                type="text"
                value={lastname}
                onChange={(event) => setLastname(event.target.value)}
                className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-blue-600"
                placeholder="Dela Cruz"
                required
                disabled={showVerification}
              />
            </div>
          </div>

          <div>
            <label htmlFor="register-email" className="mb-1 block text-sm font-medium text-slate-700">
              Email
            </label>
            <input
              id="register-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-blue-600"
              placeholder="you@example.com"
              required
              disabled={showVerification}
            />
          </div>

          <div>
            <label htmlFor="register-contact" className="mb-1 block text-sm font-medium text-slate-700">
              Contact
            </label>
            <input
              id="register-contact"
              type="tel"
              value={contact}
              onChange={(event) => setContact(event.target.value)}
              className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-blue-600"
              placeholder="09XXXXXXXXX"
              inputMode="numeric"
              autoComplete="tel"
              minLength={7}
              maxLength={32}
              required
              disabled={showVerification}
            />
          </div>

          <div>
            <label htmlFor="register-password" className="mb-1 block text-sm font-medium text-slate-700">
              Password
            </label>
            <div className="relative">
              <input
                id="register-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="h-11 w-full rounded-xl border border-slate-300 px-3 pr-20 text-sm outline-none focus:border-blue-600"
                placeholder="Minimum 8 characters"
                required
                disabled={showVerification}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                disabled={showVerification}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="register-confirm-password" className="mb-1 block text-sm font-medium text-slate-700">
              Confirm Password
            </label>
            <div className="relative">
              <input
                id="register-confirm-password"
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="h-11 w-full rounded-xl border border-slate-300 px-3 pr-20 text-sm outline-none focus:border-blue-600"
                placeholder="Re-enter password"
                required
                disabled={showVerification}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((value) => !value)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                disabled={showVerification}
              >
                {showConfirmPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {message ? (
            <p className={`rounded-xl px-3 py-2 text-sm ${isError ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>
              {message}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={isLoading || showVerification}
            className="h-11 w-full rounded-xl bg-slate-900 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? "Sending verification code…" : "Sign Up"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link to="/user/login" className="font-semibold text-blue-700 hover:underline">
            Log In
          </Link>
        </p>
      </div>

      {showVerification ? (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/50 p-4 sm:items-center"
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="verify-email-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="flex size-12 items-center justify-center rounded-full bg-blue-100 text-blue-700">
              <svg viewBox="0 0 24 24" className="size-6" fill="none" aria-hidden="true">
                <path
                  d="M4 7.5h16a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 17V9A1.5 1.5 0 0 1 4 7.5Z"
                  stroke="currentColor"
                  strokeWidth="1.8"
                />
                <path d="m3.5 8.5 8.1 5.4a1.5 1.5 0 0 0 1.6 0l8.3-5.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </div>
            <h2 id="verify-email-title" className="mt-4 text-xl font-bold text-slate-900">
              Please verify your email address
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              A verification code has been sent to{" "}
              <span className="font-semibold text-slate-900">{pendingEmail}</span>. Enter the code below to create your
              account. Your account is not active until verification succeeds.
            </p>

            <form className="mt-5 space-y-4" onSubmit={handleVerify}>
              <div>
                <label htmlFor="register-otp" className="mb-1 block text-sm font-medium text-slate-700">
                  Verification code
                </label>
                <input
                  ref={otpInputRef}
                  id="register-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={otp}
                  onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="h-12 w-full rounded-xl border border-slate-300 px-3 text-center text-lg font-semibold tracking-[0.35em] outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  placeholder="000000"
                  required
                />
              </div>

              {verifyMessage ? (
                <p
                  className={`rounded-xl px-3 py-2 text-sm ${verifyIsError ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}
                >
                  {verifyMessage}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={isVerifying}
                className="h-11 w-full rounded-xl bg-slate-900 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                {isVerifying ? "Verifying…" : "Verify"}
              </button>
            </form>

            <button
              type="button"
              disabled={isResending || isVerifying}
              onClick={() => void handleResend()}
              className="mt-3 h-11 w-full rounded-xl border border-slate-200 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 disabled:opacity-60"
            >
              {isResending ? "Sending…" : "Resend code"}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowVerification(false);
                setOtp("");
                setVerifyMessage("");
              }}
              className="mt-3 w-full text-center text-sm font-medium text-slate-500 hover:text-slate-700"
            >
              Cancel and edit registration
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
