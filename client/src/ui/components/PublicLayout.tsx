import { Outlet } from "react-router-dom";
import { Footer } from "../pages/home/sections/Footer";

/** Wraps public routes with the site footer (excludes /admin). */
export function PublicLayout() {
  return (
    <div className="reveal-on-scroll flex min-h-dvh flex-col">
      <Outlet />
      <Footer />
    </div>
  );
}
