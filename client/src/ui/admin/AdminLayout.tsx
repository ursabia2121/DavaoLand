import { createContext, useContext, useMemo, type ReactNode } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { phpUiUrl } from "../lib/phpUiBase";
import { clearStoredAdmin, getAdminInitials, getStoredAdmin, type AdminUser } from "./adminAuth";

type AdminAuthContextValue = {
  admin: AdminUser;
};

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminLayout() {
  const navigate = useNavigate();
  const admin = getStoredAdmin();

  if (!admin) {
    return null;
  }

  const sidebarInitial = admin.name.trim().charAt(0).toUpperCase();

  const contextValue = useMemo(
    () => ({
      admin
    }),
    [admin]
  );

  async function handleLogout() {
    try {
      await fetch(phpUiUrl("/admin/admin_logout.php"), {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // Still clear client state if the request fails.
    }
    clearStoredAdmin();
    navigate("/admin/login", { replace: true });
  }

  return (
    <AdminAuthContext.Provider value={contextValue}>
      <div className="min-h-dvh bg-[#f6f2ee] px-2 py-2 text-slate-900 sm:px-3 sm:py-3 lg:px-4 lg:py-4">
        <div className="mx-auto flex min-h-[calc(100dvh-1rem)] w-full max-w-[1600px] overflow-hidden rounded-[24px] border border-white/60 bg-white shadow-[0_24px_80px_rgba(36,23,66,0.08)] sm:min-h-[calc(100dvh-1.5rem)] sm:rounded-[28px]">
          <aside className="hidden w-72 flex-col bg-[#3d2478] p-5 text-white md:flex">
            <div className="mb-8 grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-lg font-bold">
              {sidebarInitial}
            </div>

            <nav className="space-y-3">
              <SidebarButton label="Dashboard" to="/admin" icon={<SquaresIcon />} />
              <SidebarButton label="All Clients" to="/admin/clients" icon={<UsersIcon />} />
              <SidebarButton label="Pending Clients" to="/admin/pending-clients" icon={<ClockIcon />} />
              <SidebarButton label="User Verify" to="/admin/user-verify" icon={<ShieldIcon />} />
              <SidebarButton label="Mail Inquiries" to="/admin/inquiries" icon={<MailIcon />} />
              <SidebarButton label="Settings" to="/admin/settings" icon={<GearIcon />} />
            </nav>

            <button
              type="button"
              onClick={handleLogout}
              className="mt-auto flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 text-left text-sm font-medium text-white/90 transition hover:bg-white/15"
            >
              <LogoutIcon />
              Logout
            </button>
          </aside>

          <main className="min-w-0 flex-1 bg-[#f8f5f1] p-3 sm:p-4 lg:p-5">
            <div className="rounded-[20px] bg-white p-4 shadow-[inset_0_0_0_1px_rgba(148,163,184,0.12)] sm:rounded-[24px] sm:p-5 lg:p-6">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </AdminAuthContext.Provider>
  );
}

function useAdminAuth() {
  const context = useContext(AdminAuthContext);

  if (!context) {
    throw new Error("useAdminAuth must be used inside AdminLayout.");
  }

  return context;
}

function SidebarButton({
  label,
  to,
  icon
}: {
  label: string;
  to: string;
  icon: ReactNode;
}) {
  const end = to === "/admin";

  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        [
          "flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-medium transition",
          isActive ? "bg-white/15 text-white shadow-lg shadow-violet-950/20" : "text-white/80 hover:bg-white/10 hover:text-white"
        ].join(" ")
      }
    >
      {icon}
      {label}
    </NavLink>
  );
}

function MobileTabButton({
  label,
  to
}: {
  label: string;
  to: string;
}) {
  const end = to === "/admin";

  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        [
          "rounded-xl px-3 py-2 text-center text-sm font-medium transition",
          isActive ? "bg-[#3d2478] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
        ].join(" ")
      }
    >
      {label}
    </NavLink>
  );
}

export function AdminPageShell({
  title,
  children
}: {
  title: string;
  children: ReactNode;
}) {
  const { admin } = useAdminAuth();
  const initials = getAdminInitials(admin);

  return (
    <>
      <div className="flex flex-col gap-4 border-b border-slate-200/70 pb-4 md:flex-row md:items-center md:justify-between lg:pb-5">
        <div>
          <p className="text-sm font-medium text-slate-400">Admin Panel</p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3 rounded-full bg-slate-50 px-2 py-1 shadow-sm ring-1 ring-slate-200">
            <div className="grid h-10 w-10 place-items-center rounded-full bg-[linear-gradient(135deg,#e9d5ff,#c4b5fd)] text-xs font-bold text-[#3d2478]">
              {initials}
            </div>
            <div className="pr-2 text-xs leading-tight text-slate-600">
              <p className="font-semibold text-slate-800">{admin.name} {admin.lastname}</p>
              <p>{admin.email}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 md:hidden sm:mt-6">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <MobileTabButton label="Dashboard" to="/admin" />
          <MobileTabButton label="Clients" to="/admin/clients" />
          <MobileTabButton label="Pending" to="/admin/pending-clients" />
          <MobileTabButton label="Settings" to="/admin/settings" />
        </div>
      </div>

      {children}
    </>
  );
}

function SquaresIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
      <rect x="4" y="4" width="6" height="6" rx="1.5" fill="currentColor" />
      <rect x="14" y="4" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.8" />
      <rect x="4" y="14" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.8" />
      <rect x="14" y="14" width="6" height="6" rx="1.5" fill="currentColor" />
    </svg>
  );
}

function UsersIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
      <path d="M8 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" fill="currentColor" />
      <path d="M16 11a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" fill="currentColor" opacity="0.7" />
      <path d="M3.5 18.5c.8-2.4 2.9-3.5 4.9-3.5s4.1 1.1 4.9 3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M13.5 18.5c.55-1.74 2-2.75 3.6-3.05" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
      <path
        d="M4 7.5h16a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 17V9A1.5 1.5 0 0 1 4 7.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path d="m3.5 8.5 8.1 5.4a1.5 1.5 0 0 0 1.6 0l8.3-5.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 8v4.5l2.5 1.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
      <path
        d="M12 3.5 5.5 6v5.2c0 4.1 2.7 7.9 6.5 9.3 3.8-1.4 6.5-5.2 6.5-9.3V6L12 3.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="m9.2 12.1 1.8 1.8 3.8-3.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function GearIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
      <path
        d="M12 8.75a3.25 3.25 0 1 0 0 6.5 3.25 3.25 0 0 0 0-6.5Zm8 3.25-1.77-.58a6.74 6.74 0 0 0-.55-1.32l.83-1.67-1.76-1.76-1.67.83c-.42-.22-.86-.4-1.32-.55L13 3h-2l-.58 1.77c-.46.15-.9.33-1.32.55l-1.67-.83-1.76 1.76.83 1.67c-.22.42-.4.86-.55 1.32L4 12v2l1.77.58c.15.46.33.9.55 1.32l-.83 1.67 1.76 1.76 1.67-.83c.42.22.86.4 1.32.55L11 21h2l.58-1.77c.46-.15.9-.33 1.32-.55l1.67.83 1.76-1.76-.83-1.67c.22-.42.4-.86.55-1.32L20 14v-2Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
      <path d="M10 6H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M14 16l4-4-4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M18 12H9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="m16 16 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
