export function getSupabaseEnv() {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (
    !rawUrl ||
    !anonKey ||
    rawUrl.includes("your-project-ref") ||
    anonKey.includes("your-supabase-anon-key")
  ) {
    return null;
  }

  let url = rawUrl;
  try {
    // Strip accidental `/rest/v1` or trailing path from Supabase Data API URL
    url = new URL(rawUrl).origin;
  } catch {
    return null;
  }

  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseEnv() !== null;
}

/**
 * Google Maps API Key for the Global Cafe Map (/cafe-map).
 * When unset, CafeWorldMap gracefully falls back to MapLibre GL.
 */
export function getGoogleMapsApiKey(): string | null {
  const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim();
  if (!key || key.includes("your-google-maps-api-key")) {
    return null;
  }
  return key;
}

/**
 * Free OpenFreeMap style URL used by the Global Bean Origin Map (/bean-map)
 * and as a zero-config fallback for the Global Cafe Map.
 */
export function getMapStyleUrl(): string {
  return (
    process.env.NEXT_PUBLIC_MAP_STYLE_URL?.trim() ||
    "https://tiles.openfreemap.org/styles/liberty"
  );
}
