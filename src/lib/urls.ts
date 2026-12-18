const EXTERNAL_SCHEME_REGEX = /^[a-zA-Z][a-zA-Z\d+.-]*:/;

function normalizeBaseUrl(raw: string | undefined): string {
  const value = (raw ?? '/').trim();
  if (!value || value === '/') return '/';
  const withLeading = value.startsWith('/') ? value : `/${value}`;
  return withLeading.endsWith('/') ? withLeading.slice(0, -1) : withLeading;
}

/**
 * Joins a canonical site-internal path (starting with a single `/`) with Astro's BASE_URL
 * exactly once. Rejects external URLs, protocol-relative URLs, and path traversal.
 */
export function sitePath(path: string, baseOverride?: string): string {
  if (typeof path !== 'string' || path.length === 0) {
    throw new Error(`Invalid sitePath: empty path`);
  }
  if (EXTERNAL_SCHEME_REGEX.test(path)) {
    throw new Error(`Invalid sitePath (external scheme not allowed): ${path}`);
  }
  if (path.startsWith('//')) {
    throw new Error(`Invalid sitePath (protocol-relative path not allowed): ${path}`);
  }
  if (!path.startsWith('/')) {
    throw new Error(`Invalid sitePath (must start with single '/'): ${path}`);
  }
  if (path.includes('..')) {
    throw new Error(`Invalid sitePath (path traversal not allowed): ${path}`);
  }

  const base = normalizeBaseUrl(baseOverride ?? import.meta.env?.BASE_URL);
  if (base === '/') return path;
  if (path === '/') return `${base}/`;
  return `${base}${path}`;
}

export function absoluteSiteUrl(path: string, originOverride?: string): string {
  const origin = (originOverride ?? import.meta.env?.SITE ?? 'http://localhost:4321')
    .trim()
    .replace(/\/+$/, '');
  return `${origin}${sitePath(path)}`;
}

export function isSafeExternalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}
