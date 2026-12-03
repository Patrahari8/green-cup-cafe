/**
 * Resolves a public-folder path ("/images/x.webp") against the deploy base, so
 * images work both at a domain root (Firebase Hosting) and under a sub-path
 * (GitHub Pages project site: /green-cup-cafe/). External URLs pass through.
 */
export function asset(path: string): string {
  if (!path || /^(https?:|data:|blob:)/.test(path)) return path;
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
}
