import type { Locale } from "@/lib/i18n/translations";

export type RegionSource = "geo_header" | "accept_language";

export interface VisitorRegion {
  countryCode: string | null;
  isDomestic: boolean;
  source: RegionSource;
}

const ISO2_REGEX = /^[A-Z]{2}$/;

/**
 * Distinguishes domestic (KR) vs overseas visitors on the server:
 * 1. Authoritative CDN Geo-IP headers (`x-vercel-ip-country`, `cf-ipcountry`) in production.
 * 2. `Accept-Language` fallback on localhost / dev where Geo-IP headers are absent.
 */
export function detectVisitorRegion(headerStore: Headers): VisitorRegion {
  const rawGeo = (
    headerStore.get("x-vercel-ip-country") ||
    headerStore.get("cf-ipcountry") ||
    ""
  )
    .trim()
    .toUpperCase();

  if (ISO2_REGEX.test(rawGeo) && rawGeo !== "XX" && rawGeo !== "T1") {
    return {
      countryCode: rawGeo,
      isDomestic: rawGeo === "KR",
      source: "geo_header",
    };
  }

  const acceptLang = (headerStore.get("accept-language") || "").toLowerCase();
  const primaryLang = acceptLang.split(",")[0]?.trim() ?? "";
  const isKoreanBrowser = primaryLang.startsWith("ko");

  return {
    countryCode: isKoreanBrowser ? "KR" : null,
    isDomestic: isKoreanBrowser,
    source: "accept_language",
  };
}

/**
 * Respects explicit user language cookie first; otherwise defaults to `ko`
 * for domestic (KR) visitors and `en` for overseas visitors.
 */
export function resolveInitialLocale(
  cookieLocale: string | undefined,
  region: VisitorRegion
): Locale {
  if (cookieLocale === "en") return "en";
  if (cookieLocale === "ko") return "ko";
  return region.isDomestic ? "ko" : "en";
}
