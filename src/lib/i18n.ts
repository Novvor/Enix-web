export type Lang = "es" | "en";

/** Routes that have a translated English twin under /en/. Same design, only copy changes. */
export const EN_TRANSLATED_ROUTES = new Set<string>([
  "/",
  "/industries/",
  "/factory/",
  "/factory/agentic-systems/",
  "/growth/",
  "/partners/",
  "/contact/"
]);

function normalize(path: string): string {
  const clean = (path || "/").split("?")[0].split("#")[0];
  const withLead = clean.startsWith("/") ? clean : `/${clean}`;
  return withLead.endsWith("/") ? withLead : `${withLead}/`;
}

/** Strips the /en prefix and returns the canonical Spanish path. */
export function toBasePath(path: string): string {
  const p = normalize(path);
  if (p === "/en/") return "/";
  return p.startsWith("/en/") ? p.slice(3) : p;
}

/**
 * Returns the localized href for a base (Spanish) path.
 * Falls back to the Spanish page when no English twin exists yet (hash preserved).
 */
export function localizedHref(path: string, lang: Lang): string {
  const [rawPath, hash] = path.split("#");
  const base = toBasePath(rawPath);
  const suffix = hash ? `#${hash}` : "";
  if (lang === "en" && EN_TRANSLATED_ROUTES.has(base)) {
    return `${base === "/" ? "/en/" : `/en${base}`}${suffix}`;
  }
  return `${base}${suffix}`;
}

/** Equivalent page in the other language (used by the ES / EN switch). */
export function alternateLangHref(currentPath: string, currentLang: Lang): string {
  const base = toBasePath(currentPath);
  if (currentLang === "en") return base;
  return EN_TRANSLATED_ROUTES.has(base) ? localizedHref(base, "en") : "/en/";
}

export function isHomePath(path: string): boolean {
  const p = normalize(path);
  return p === "/" || p === "/en/";
}
