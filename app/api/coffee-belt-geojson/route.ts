import { connection, NextResponse } from "next/server";
import { GLOBAL_COFFEE_ORIGINS } from "@/lib/domain/global-origins";

const COFFEE_COUNTRY_CODES = new Set(
  GLOBAL_COFFEE_ORIGINS.map((o) => o.country_code.toUpperCase())
);

const COUNTRY_NAME_BY_CODE = new Map(
  GLOBAL_COFFEE_ORIGINS.map((o) => [
    o.country_code.toUpperCase(),
    o.country_name_ko,
  ])
);

const WORLD_COUNTRIES_URLS = [
  "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson",
  "https://d2ad6b4ur7yvpq.cloudfront.net/naturalearth-3.3.0/ne_110m_admin_0_countries.geojson",
];

interface GeoJsonFeature {
  type: "Feature";
  properties?: Record<string, unknown>;
  geometry: unknown;
}

interface GeoJsonCollection {
  type: "FeatureCollection";
  features: GeoJsonFeature[];
}

export async function GET() {
  await connection();

  for (const url of WORLD_COUNTRIES_URLS) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      const res = await fetch(url, {
        signal: controller.signal,
        cache: "no-store",
      });

      clearTimeout(timeoutId);
      if (!res.ok) continue;

      const world = (await res.json()) as GeoJsonCollection;
      const filtered: GeoJsonFeature[] = [];

      for (const feature of world.features ?? []) {
        const props = feature.properties ?? {};
        const isoA2 = String(
          props.ISO_A2 ?? props.iso_a2 ?? props.POSTAL ?? ""
        ).toUpperCase();

        // Exclude continental US polygon (only Hawaii produces Kona coffee — shown as regional pin)
        if (!COFFEE_COUNTRY_CODES.has(isoA2) || isoA2 === "US") continue;

        filtered.push({
          type: "Feature",
          geometry: feature.geometry,
          properties: {
            country_code: isoA2,
            country_name_ko: COUNTRY_NAME_BY_CODE.get(isoA2) ?? isoA2,
          },
        });
      }

      return NextResponse.json(
        {
          type: "FeatureCollection",
          features: filtered,
        },
        {
          headers: {
            "Cache-Control":
              "public, s-maxage=86400, stale-while-revalidate=604800",
          },
        }
      );
    } catch {
      // Fallback to next URL
    }
  }

  return NextResponse.json({
    type: "FeatureCollection",
    features: [],
  });
}
