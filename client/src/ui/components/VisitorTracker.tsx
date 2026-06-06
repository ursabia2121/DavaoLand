import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { phpUiUrl } from "../lib/phpUiBase";

/** Records public page views for admin dashboard visitor stats. */
export function VisitorTracker() {
  const location = useLocation();
  const lastPath = useRef("");

  useEffect(() => {
    const path = `${location.pathname}${location.search}`;
    if (path === lastPath.current) return;
    lastPath.current = path;

    void fetch(phpUiUrl("/database/TrackVisitor.php"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ pagePath: path }),
    }).catch(() => {
      /* non-blocking */
    });
  }, [location.pathname, location.search]);

  return null;
}
