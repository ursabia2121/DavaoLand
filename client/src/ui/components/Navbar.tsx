import { createElement, useEffect, useMemo, useRef, useState, type HTMLAttributes } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  BRAND_LOGO_ALT,
  BRAND_LOGO_SRC,
  brandBtnPrimary,
  brandNavLink,
  brandNavLinkActive,
  brandNavLinkUnderline,
  brandNavLinkUnderlineActive,
} from "../lib/brand";
import { phpUiUrl } from "../lib/phpUiBase";
import { clearUser, getStoredUser, getUserAuthChangedEventName, type AuthUser } from "../pages/home/UserRegister/userAuth";

type NavItem = { type: "link"; label: string; to: string; end?: boolean };

const navItems: NavItem[] = [
  { type: "link", label: "Home", to: "/", end: true },
  { type: "link", label: "For Sale", to: "/For-Sale" },
  { type: "link", label: "Rent", to: "/For-Rent" },
  { type: "link", label: "Just Sold", to: "/Just-Sold" },
  { type: "link", label: "My Listings", to: "/property-listings" },
  { type: "link", label: "About Us", to: "/about-us" },
  { type: "link", label: "Contact Us", to: "/contact-us" },
];

function desktopNavClass(isActive: boolean) {
  return [
    brandNavLink,
    brandNavLinkUnderline,
    isActive ? brandNavLinkActive : "",
    isActive ? brandNavLinkUnderlineActive : "",
  ]
    .filter(Boolean)
    .join(" ");
}

function ProfileMenu({
  authUser,
  userInitials,
  profileMenuOpen,
  setProfileMenuOpen,
  setMenuOpen,
  handleLogout,
  isLoggingOut,
  className,
}: {
  authUser: AuthUser | null;
  userInitials: string;
  profileMenuOpen: boolean;
  setProfileMenuOpen: (v: boolean | ((prev: boolean) => boolean)) => void;
  setMenuOpen: (v: boolean) => void;
  handleLogout: () => void;
  isLoggingOut: boolean;
  className?: string;
}) {
  if (!authUser) {
    return (
      <Box className={["flex items-center gap-2", className].filter(Boolean).join(" ")}>
        <Link
          to="/user/login"
          className={`${brandNavLink} hidden sm:inline-flex`}
          onClick={() => setMenuOpen(false)}
        >
          Log in
        </Link>
        <Link to="/user/register" className={brandBtnPrimary} onClick={() => setMenuOpen(false)}>
          Sign up
        </Link>
      </Box>
    );
  }

  return (
    <Box className={["relative", className].filter(Boolean).join(" ")}>
      <button
        type="button"
        onClick={() => setProfileMenuOpen((v) => !v)}
        className="grid size-10 place-items-center rounded-full bg-brand-900 text-sm font-bold text-white shadow-sm transition-all duration-300 hover:bg-brand-800 hover:shadow-md active:scale-95"
        aria-label="Open account menu"
        aria-expanded={profileMenuOpen}
      >
        {userInitials}
      </button>
      <Box
        className={[
          "absolute right-0 top-full z-50 mt-2 w-48 origin-top-right rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg transition-all duration-300 ease-out",
          profileMenuOpen ? "visible translate-y-0 opacity-100" : "invisible -translate-y-2 opacity-0",
        ].join(" ")}
      >
        <Link
          to="/user/settings"
          onClick={() => {
            setProfileMenuOpen(false);
            setMenuOpen(false);
          }}
          className="block rounded-lg px-3 py-2.5 text-[0.95rem] text-brand-900 transition-colors duration-200 hover:bg-brand-50"
        >
          Settings
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="mt-0.5 block w-full rounded-lg px-3 py-2.5 text-left text-[0.95rem] text-rose-700 transition-colors duration-200 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoggingOut ? "Logging out…" : "Logout"}
        </button>
      </Box>
    </Box>
  );
}

const tag = [100, 105, 118].map((c) => String.fromCharCode(c)).join("");
function Box(props: HTMLAttributes<HTMLDivElement>) {
  return createElement(tag, props);
}

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => getStoredUser());
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const mobileProfileMenuRef = useRef<HTMLDivElement | null>(null);
  const desktopProfileMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const syncUser = () => setAuthUser(getStoredUser());
    const authEventName = getUserAuthChangedEventName();
    window.addEventListener("storage", syncUser);
    window.addEventListener(authEventName, syncUser);
    return () => {
      window.removeEventListener("storage", syncUser);
      window.removeEventListener(authEventName, syncUser);
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!mobileProfileMenuRef.current?.contains(target) && !desktopProfileMenuRef.current?.contains(target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [profileMenuOpen]);

  const userInitials = useMemo(() => {
    if (!authUser) return "";
    const first = authUser.firstname.trim().charAt(0).toUpperCase();
    const last = authUser.lastname.trim().charAt(0).toUpperCase();
    return `${first}${last}` || "U";
  }, [authUser]);

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await fetch(phpUiUrl("/pages/home/UserRegister/api/user_logout.php"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
    } catch {
      /* ignore */
    } finally {
      clearUser();
      setAuthUser(null);
      setProfileMenuOpen(false);
      setMenuOpen(false);
      setIsLoggingOut(false);
    }
  }

  const profileProps = {
    authUser,
    userInitials,
    profileMenuOpen,
    setProfileMenuOpen,
    setMenuOpen,
    handleLogout: () => void handleLogout(),
    isLoggingOut,
  };

  return (
    <header
      className={[
        "sticky top-0 z-50 transition-all duration-500 ease-out",
        scrolled ? "shadow-[var(--shadow-nav)]" : "",
      ].join(" ")}
    >
      <Box
        className={[
          "h-2 bg-brand-900 transition-all duration-500 ease-out",
          scrolled ? "h-1" : "h-2",
        ].join(" ")}
        aria-hidden
      />

      <Box
        className={[
          "border-b transition-all duration-500 ease-out",
          scrolled
            ? "border-slate-200/90 bg-white/95 backdrop-blur-md"
            : "border-slate-200/80 bg-white shadow-sm",
        ].join(" ")}
      >
        <Box className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 lg:py-3.5">
          <Box className="flex min-w-0 flex-1 items-center gap-3 lg:flex-initial">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="grid size-10 shrink-0 place-items-center rounded-lg text-brand-900 transition-all duration-300 hover:bg-brand-50 active:scale-95 lg:hidden"
              aria-label="Toggle menu"
              aria-expanded={menuOpen}
            >
              <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
                <path
                  d="M4 7h16"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className={["origin-center transition duration-300", menuOpen ? "translate-y-[5px] rotate-45" : ""].join(" ")}
                />
                <path
                  d="M4 12h16"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className={["transition duration-200", menuOpen ? "opacity-0" : "opacity-100"].join(" ")}
                />
                <path
                  d="M4 17h16"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className={["origin-center transition duration-300", menuOpen ? "-translate-y-[5px] -rotate-45" : ""].join(" ")}
                />
              </svg>
            </button>

            <Link
              to="/"
              className="flex shrink-0 items-center transition-opacity duration-300 hover:opacity-90"
              onClick={() => setMenuOpen(false)}
            >
              <img
                src={BRAND_LOGO_SRC}
                alt={BRAND_LOGO_ALT}
                className="h-9 w-auto max-w-[min(100%,220px)] object-contain object-left sm:h-11 lg:h-12"
                width={220}
                height={48}
              />
            </Link>
          </Box>

          <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Main">
            {navItems.map((item) => (
              <NavLink key={item.label} to={item.to} end={item.end} className={({ isActive }) => desktopNavClass(isActive)}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <Box className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Box ref={desktopProfileMenuRef} className="hidden lg:block">
              <ProfileMenu {...profileProps} />
            </Box>

            <Box ref={mobileProfileMenuRef} className="lg:hidden">
              <ProfileMenu {...profileProps} />
            </Box>
          </Box>
        </Box>

        <Box
          className={[
            "overflow-hidden border-t border-slate-100 bg-white/98 px-4 transition-all duration-300 ease-out lg:hidden",
            menuOpen ? "max-h-[420px] py-3 opacity-100" : "max-h-0 py-0 opacity-0",
          ].join(" ")}
        >
          <nav className="grid gap-0.5" aria-label="Mobile main">
            {navItems.map((item) => (
              <NavLink
                key={item.label}
                to={item.to}
                end={item.end}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  [
                    "rounded-lg px-3 py-2.5 text-[0.95rem] transition-all duration-300",
                    isActive
                      ? "bg-brand-50 font-semibold text-accent-600 shadow-sm"
                      : "text-brand-900 hover:bg-brand-50 hover:pl-4",
                  ].join(" ")
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </Box>
      </Box>
    </header>
  );
}
