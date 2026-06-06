/**
 * Resolves URLs under `client/src/ui` for PHP endpoints.
 * In Vite dev, uses the proxy (`vite.config.ts` → `/xampp-php`) so requests are same-origin
 * and `credentials: "include"` can persist the PHP session cookie.
 */
export function phpUiUrl(pathFromUiRoot: string): string {
  const normalized = pathFromUiRoot.startsWith("/") ? pathFromUiRoot : `/${pathFromUiRoot}`;
  if (import.meta.env.DEV) {
    return `/xampp-php${normalized}`;
  }
  return `http://localhost/restate/client/src/ui${normalized}`;
}
