import { NextResponse, type NextRequest } from "next/server";
import { GLOBAL_SPECIALTY_CAFES } from "@/lib/domain/global-cafes";
import type { Cafe } from "@/lib/domain/types";
import {
  sanitizeHttpUrl,
  sanitizeInstagramHandle,
} from "@/lib/security/url";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface OverpassElement {
  id: number;
  type: "node" | "way";
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];

function clampSpan(min: number, max: number, maxSpan: number): [number, number] {
  if (max - min <= maxSpan) return [min, max];
  const center = (min + max) / 2;
  return [center - maxSpan / 2, center + maxSpan / 2];
}

async function fetchCommunityCafesInBounds(
  south: number,
  west: number,
  north: number,
  east: number
): Promise<Cafe[]> {
  // Include curated specialty cafes inside this viewport
  const curatedInBox = GLOBAL_SPECIALTY_CAFES.filter(
    (c) =>
      c.latitude >= south &&
      c.latitude <= north &&
      c.longitude >= west &&
      c.longitude <= east
  );

  if (!isSupabaseConfigured()) {
    return curatedInBox;
  }

  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return curatedInBox;

    const { data, error } = await supabase.rpc("get_cafes_in_bounds", {
      min_lng: west,
      min_lat: south,
      max_lng: east,
      max_lat: north,
      only_roastery: false,
      filter_tag: null,
    });

    if (error || !data) return curatedInBox;

    const dbCafes: Cafe[] = (data as Record<string, unknown>[]).map((row) => ({
      id: String(row.id),
      name: String(row.name),
      country_code: String(row.country_code ?? "KR").trim(),
      city: String(row.city ?? ""),
      address: String(row.address ?? ""),
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
      is_roastery: Boolean(row.is_roastery),
      tags: (row.tags as string[] | null) ?? [],
      description: String(row.description ?? ""),
      website_url: (row.website_url as string | null) ?? null,
      instagram_handle: (row.instagram_handle as string | null) ?? null,
      cover_photo_url: (row.cover_photo_url as string | null) ?? null,
      avg_rating: Number(row.avg_rating ?? 0),
      review_count: Number(row.review_count ?? 0),
    }));

    const seen = new Set(
      dbCafes.map(
        (c) =>
          `${c.name.toLowerCase()}-${c.latitude.toFixed(3)}-${c.longitude.toFixed(3)}`
      )
    );
    return [
      ...dbCafes,
      ...curatedInBox.filter(
        (c) =>
          !seen.has(
            `${c.name.toLowerCase()}-${c.latitude.toFixed(3)}-${c.longitude.toFixed(3)}`
          )
      ),
    ];
  } catch {
    return curatedInBox;
  }
}

async function fetchLiveOsmCafes(
  south: number,
  west: number,
  north: number,
  east: number,
  cityFallback: string,
  countryFallback: string
): Promise<Cafe[]> {
  const bbox = `${south.toFixed(5)},${west.toFixed(5)},${north.toFixed(5)},${east.toFixed(5)}`;
  const query = `
    [out:json][timeout:14];
    (
      node["amenity"="cafe"]["name"](${bbox});
      node["shop"="coffee"]["name"](${bbox});
      node["craft"="roaster"]["name"](${bbox});
    );
    out 150;
  `;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 11000);

      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
          "User-Agent": "BrewAtlasCoffeeCommunity/1.0",
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
        cache: "no-store",
      });

      clearTimeout(timeoutId);
      if (!res.ok) continue;

      const json = (await res.json()) as { elements?: OverpassElement[] };
      const elements = json.elements ?? [];

      const seen = new Set<string>();
      const cafes: Cafe[] = [];

      for (const el of elements) {
        const lat = el.lat ?? el.center?.lat;
        const lon = el.lon ?? el.center?.lon;
        const name = el.tags?.["name:ko"] || el.tags?.name;
        if (!lat || !lon || !name) continue;

        const dedupeKey = `${name.toLowerCase()}-${lat.toFixed(4)}-${lon.toFixed(4)}`;
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);

        const tags = el.tags ?? {};
        const isRoastery =
          tags.craft === "roaster" ||
          tags.shop === "coffee" ||
          tags.roastery === "yes" ||
          /roast|로스터/i.test(name);

        const city =
          tags["addr:city"] ||
          tags["addr:district"] ||
          tags["addr:suburb"] ||
          cityFallback;

        const addressParts = [
          tags["addr:city"],
          tags["addr:street"],
          tags["addr:housenumber"],
        ].filter(Boolean);

        const address =
          tags["addr:full"] ||
          (addressParts.length > 0
            ? addressParts.join(" ")
            : `${city} (${lat.toFixed(4)}, ${lon.toFixed(4)})`);

        const countryCode = (tags["addr:country"] || countryFallback || "KR")
          .slice(0, 2)
          .toUpperCase();

        const cafeTags: string[] = ["실시간탐색"];
        if (isRoastery) cafeTags.push("로스터리");
        if (tags.cuisine?.includes("coffee") || tags.shop === "coffee") {
          cafeTags.push("스페셜티");
        }
        if (tags.internet_access === "wlan" || tags.internet_access === "yes") {
          cafeTags.push("작업하기좋은");
        }

        const rawWebsite = tags.website || tags["contact:website"] || null;
        const rawInstagram = tags["contact:instagram"] || tags.instagram || null;
        const safeInstagram = rawInstagram
          ? sanitizeInstagramHandle(rawInstagram) ??
            sanitizeHttpUrl(rawInstagram)
          : null;

        cafes.push({
          id: `osm-${el.type}-${el.id}`,
          name,
          country_code: countryCode,
          city,
          address,
          latitude: Number(lat.toFixed(5)),
          longitude: Number(lon.toFixed(5)),
          is_roastery: isRoastery,
          tags: cafeTags,
          description:
            tags.description ||
            (tags.opening_hours
              ? `영업시간: ${tags.opening_hours}`
              : "실시간 지도 탐색으로 불러온 카페입니다. 리뷰나 북마크를 남기면 커뮤니티 DB에 저장됩니다."),
          website_url: sanitizeHttpUrl(rawWebsite),
          instagram_handle: safeInstagram,
          cover_photo_url: null,
          avg_rating: 0,
          review_count: 0,
        });
      }

      return cafes;
    } catch {
      // Try next Overpass mirror
    }
  }

  return [];
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawSouth = Number(searchParams.get("south"));
  const rawWest = Number(searchParams.get("west"));
  const rawNorth = Number(searchParams.get("north"));
  const rawEast = Number(searchParams.get("east"));
  const cityLabel = searchParams.get("city") || "Local Area";
  const countryLabel = searchParams.get("country") || "KR";

  if (
    !Number.isFinite(rawSouth) ||
    !Number.isFinite(rawWest) ||
    !Number.isFinite(rawNorth) ||
    !Number.isFinite(rawEast) ||
    rawSouth < -90 ||
    rawNorth > 90 ||
    rawWest < -180 ||
    rawEast > 180 ||
    rawSouth > rawNorth
  ) {
    return NextResponse.json(
      { error: "유효한 지도 좌표 범위(south, west, north, east)가 필요합니다." },
      { status: 400 }
    );
  }

  // Clamp box around center (~16km max) for crisp city-level speed
  const [south, north] = clampSpan(rawSouth, rawNorth, 0.16);
  const [west, east] = clampSpan(rawWest, rawEast, 0.16);

  const [communityCafes, liveOsmCafes] = await Promise.all([
    fetchCommunityCafesInBounds(south, west, north, east),
    fetchLiveOsmCafes(south, west, north, east, cityLabel, countryLabel),
  ]);

  const seen = new Set(
    communityCafes.map(
      (c) =>
        `${c.name.toLowerCase()}-${c.latitude.toFixed(3)}-${c.longitude.toFixed(3)}`
    )
  );
  const merged = [
    ...communityCafes,
    ...liveOsmCafes.filter(
      (c) =>
        !seen.has(
          `${c.name.toLowerCase()}-${c.latitude.toFixed(3)}-${c.longitude.toFixed(3)}`
        )
    ),
  ];

  return NextResponse.json({
    cafes: merged,
    communityCount: communityCafes.length,
    liveCount: merged.length - communityCafes.length,
    count: merged.length,
  });
}
