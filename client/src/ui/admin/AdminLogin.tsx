import { FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getStoredAdmin, storeAdmin } from "./adminAuth";

function getAdminLoginEndpoint(): string {
  const fromEnv = import.meta.env.VITE_ADMIN_LOGIN_URL as string | undefined;
  if (fromEnv?.trim()) return fromEnv.trim();
  if (import.meta.env.DEV) return "/xampp-php/admin/AdminLogin.php";
  return "http://localhost/restate/client/src/ui/admin/AdminLogin.php";
}

export function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (getStoredAdmin()) {
      navigate("/admin", { replace: true });
    }
  }, [navigate]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setMessage("");

    try {
      const response = await fetch(getAdminLoginEndpoint(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const raw = await response.text();
      let data: { success?: boolean; message?: string; admin?: unknown };
      try {
        data = JSON.parse(raw) as typeof data;
      } catch {
        setIsError(true);
        setMessage(
          "Login server returned a non-JSON response. Start Apache in XAMPP, open the PHP URL in a browser, or set VITE_ADMIN_LOGIN_URL if Apache uses another host/port.",
        );
        return;
      }

      setIsError(!data.success);
      setMessage(data.message ?? "Unexpected response from server.");

      if (response.ok && data.success && data.admin) {
        storeAdmin(data.admin as Parameters<typeof storeAdmin>[0]);
        navigate("/admin", { replace: true });
      }
    } catch {
      setIsError(true);
      setMessage(
        "Unable to reach the login server. Confirm XAMPP Apache is running and the dev proxy in vite.config.ts matches your htdocs path (default: /restate/...).",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-dvh bg-white px-4 py-10 text-slate-900">
      <div className="mx-auto w-full max-w-sm">
        <h1 className="text-2xl font-semibold">Admin Login</h1>
        <p className="mt-2 text-sm text-slate-600">Sign in to access the admin panel.</p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded border border-slate-300 px-3 py-2 outline-none"
              placeholder="Enter your email"
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-medium">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded border border-slate-300 px-3 py-2 outline-none"
              placeholder="Enter your password"
              required
            />
          </div>

          <div>
            <a href="#" className="text-sm text-slate-600 underline">
              Forgot Password?
            </a>
          </div>

          {message && (
            <p className={`text-sm ${isError ? "text-red-600" : "text-green-600"}`}>{message}</p>
          )}

          <button
            type="submit"
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm font-medium disabled:opacity-60"
            disabled={isLoading}
          >
            {isLoading ? "Logging in..." : "Login"}
          </button>
        </form>
      </div>
    </div>
  );
}