/** Vite `base` without trailing slash — for React Router `basename`. */
export function appBasename(): string {
  const base = import.meta.env.BASE_URL;
  return base.endsWith("/") ? base.slice(0, -1) : base;
}

/** Public asset path (brand images, hero banner, etc.) respecting Vite base. */
export function assetUrl(pathFromPublic: string): string {
  const normalized = pathFromPublic.startsWith("/") ? pathFromPublic.slice(1) : pathFromPublic;
  return `${import.meta.env.BASE_URL}${normalized}`;
}
