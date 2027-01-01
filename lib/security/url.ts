/**
 * Strict URL & handle sanitization helpers to prevent stored XSS
 * (e.g. `javascript:`, `data:`, `vbscript:` URI injection) on both server and client.
 */

export function sanitizeHttpUrl(
  raw: string | null | undefined
): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function sanitizeHttpUrlList(
  urls: string[] | null | undefined,
  maxCount = 3
): string[] {
  if (!Array.isArray(urls)) return [];
  const safe: string[] = [];
  for (const item of urls) {
    const clean = sanitizeHttpUrl(item);
    if (clean) {
      safe.push(clean);
      if (safe.length >= maxCount) break;
    }
  }
  return safe;
}

export function sanitizeInstagramHandle(
  raw: string | null | undefined
): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^@+/, "");
  if (!cleaned) return null;
  if (!/^[a-zA-Z0-9._]{1,30}$/.test(cleaned)) {
    return null;
  }
  return `@${cleaned}`;
}
