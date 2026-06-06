import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getStoredUser, storeUser, type AuthUser } from "./userAuth";
import { phpUiUrl } from "../../../lib/phpUiBase";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type LoginResponse = {
  success?: boolean;
  message?: string;
  user?: Partial<AuthUser> & Record<string, unknown>;
};

function getLoginEndpoint(): string {
  const fromEnv = import.meta.env.VITE_USER_LOGIN_URL as string | undefined;
  if (fromEnv?.trim()) return fromEnv.trim();
  return phpUiUrl("/pages/home/UserRegister/api/user_login.php");
}

function coerceAuthUserFromLogin(user: LoginResponse["user"]): AuthUser | null {
  if (!user) return null;
  const emailVal = typeof user.email === "string" ? user.email.trim() : "";
  const firstnameVal = typeof user.firstname === "string" ? user.firstname.trim() : "";
  const lastnameVal = typeof user.lastname === "string" ? user.lastname.trim() : "";
  if (!emailVal || !firstnameVal || !lastnameVal) return null;
  const id = typeof user.id === "number" || typeof user.id === "string" ? user.id : "";
  if (id === "") return null;
  const contactVal =
    typeof user.contact === "string"
      ? user.contact.trim()
      : typeof (user as { OwnersContact?: string }).OwnersContact === "string"
        ? String((user as { OwnersContact?: string }).OwnersContact).trim()
        : "";
  return {
    id,
    firstname: firstnameVal,
    lastname: lastnameVal,
    email: emailVal,
    contact: contactVal || undefined,
    sourceTable: typeof user.sourceTable === "string" ? user.sourceTable : undefined,
  };
}

export function UserLogin() {
  const navigate = useNavigate();
  /** Mirrors `OwnersEmail` in `user` table. */
  const [ownersEmail, setOwnersEmail] = useState("");
  /** Mirrors `OwnersPassword` in `user` table. */
  const [ownersPassword, setOwnersPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (getStoredUser()) {
      navigate("/", { replace: true });
    }
  }, [navigate]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedEmail = ownersEmail.trim();
    if (!trimmedEmail || !ownersPassword.trim()) {
      setIsError(true);
      setMessage("Email (OwnersEmail) and password (OwnersPassword) are required.");
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setIsError(true);
      setMessage("Enter a valid email address.");
      return;
    }

    setIsLoading(true);
    setMessage("");

    try {
      const response = await fetch(getLoginEndpoint(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          OwnersEmail: trimmedEmail,
          OwnersPassword: ownersPassword,
        }),
      });

      const raw = await response.text();
      let data: LoginResponse;
      try {
        data = JSON.parse(raw) as LoginResponse;
      } catch {
        setIsError(true);
        setMessage("Login server returned an invalid response. Check Apache/PHP service.");
        return;
      }

      const serverMessage =
        typeof data.message === "string" && data.message.trim() !== ""
          ? data.message
          : "Unexpected server response.";

      const authUser = coerceAuthUserFromLogin(data.user);

      if (response.ok && data.success === true && authUser) {
        storeUser(authUser);
        setIsError(false);
        setMessage(serverMessage);
        navigate("/", { replace: true });
        return;
      }

      setIsError(true);
      if (data.success === true && data.user != null && !authUser) {
        setMessage("Login returned incomplete account data.");
      } else {
        setMessage(serverMessage);
      }
    } catch {
      setIsError(true);
      setMessage("Unable to connect to login server. Ensure XAMPP Apache/MySQL are running.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="min-h-dvh bg-slate-50 px-4 py-10">
      <div className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Welcome back</p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">Log In</h1>
        <p className="mt-1 text-sm text-slate-600">Access your account to continue browsing and saving listings.</p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
          <div>
            <label htmlFor="login-email" className="mb-1 block text-sm font-medium text-slate-700">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              value={ownersEmail}
              onChange={(event) => setOwnersEmail(event.target.value)}
              className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-blue-600"
              placeholder="you@example.com"
              autoComplete="username"
              required
            />
          </div>

          <div>
            <label htmlFor="login-password" className="mb-1 block text-sm font-medium text-slate-700">
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                value={ownersPassword}
                onChange={(event) => setOwnersPassword(event.target.value)}
                className="h-11 w-full rounded-xl border border-slate-300 px-3 pr-20 text-sm outline-none focus:border-blue-600"
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                {showPassword ? "Hide" : "Show"}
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
            disabled={isLoading}
            className="h-11 w-full rounded-xl bg-slate-900 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? "Logging in..." : "Log In"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Don&apos;t have an account?{" "}
          <Link to="/user/register" className="font-semibold text-blue-700 hover:underline">
            Sign Up
          </Link>
        </p>
      </div>
    </section>
  );
}
