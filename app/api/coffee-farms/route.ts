import { NextResponse, type NextRequest } from "next/server";
import {
  GLOBAL_COFFEE_FARMS,
  type CoffeeFarm,
} from "@/lib/domain/global-coffee-farms";
import { sanitizeHttpUrl } from "@/lib/security/url";

interface OverpassElement {
  id: number;
  type: "node" | "way" | "relation";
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

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawSouth = Number(searchParams.get("south"));
  const rawWest = Number(searchParams.get("west"));
  const rawNorth = Number(searchParams.get("north"));
  const rawEast = Number(searchParams.get("east"));
  const countryCode = (searchParams.get("country") || "").toUpperCase();
  const countryNameKo = searchParams.get("countryNameKo") || countryCode || "산지";
  const regionNameKo = searchParams.get("regionNameKo") || "커피 재배 지역";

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
      { error: "유효한 지도 좌표 범위가 필요합니다." },
      { status: 400 }
    );
  }

  // Allow wider regional bounding box (~1.4 deg) since farms are spread across highlands
  const [south, north] = clampSpan(rawSouth, rawNorth, 1.4);
  const [west, east] = clampSpan(rawWest, rawEast, 1.4);

  const curatedInBox = GLOBAL_COFFEE_FARMS.filter(
    (f) =>
      f.latitude >= south &&
      f.latitude <= north &&
      f.longitude >= west &&
      f.longitude <= east
  );

  const bbox = `${south.toFixed(4)},${west.toFixed(4)},${north.toFixed(4)},${east.toFixed(4)}`;
  const query = `
    [out:json][timeout:14];
    (
      nwr["crop"="coffee"](${bbox});
      nwr["produce"="coffee"](${bbox});
      nwr["landuse"~"farmland|orchard|plantation"]["name"~"coffee|café|cafe|finca|fazenda|hacienda|estate",i](${bbox});
      nwr["name"~"coffee farm|coffee estate|coffee plantation|washing station|finca.*caf|fazenda.*caf|beneficio.*caf",i](${bbox});
    );
    out center 80;
  `;

  let liveFarms: CoffeeFarm[] = [];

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
      const parsed: CoffeeFarm[] = [];

      for (const el of elements) {
        const lat = el.lat ?? el.center?.lat;
        const lon = el.lon ?? el.center?.lon;
        if (!lat || !lon) continue;

        const tags = el.tags ?? {};
        const rawName =
          tags["name:ko"] ||
          tags["name:en"] ||
          tags.name ||
          (tags.crop === "coffee" || tags.produce === "coffee"
            ? `${regionNameKo} 커피 재배지`
            : "");

        if (!rawName) continue;

        // Exclude retail coffee shops/cafes from farm results
        if (tags.amenity === "cafe" || tags.shop === "coffee") continue;

        const dedupeKey = `${rawName.toLowerCase()}-${lat.toFixed(3)}-${lon.toFixed(3)}`;
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);

        const eleRaw = tags.ele ? `${tags.ele}m` : "산지 고지대";
        const isWashing = /washing|station|beneficio|mill/i.test(rawName);

        parsed.push({
          id: `osm-farm-${el.type}-${el.id}`,
          name: tags.name || rawName,
          name_ko: rawName,
          country_code: (tags["addr:country"] || countryCode || "ET")
            .slice(0, 2)
            .toUpperCase(),
          country_name_ko: countryNameKo,
          region_name_ko: tags["addr:city"] || regionNameKo,
          latitude: Number(lat.toFixed(5)),
          longitude: Number(lon.toFixed(5)),
          elevation: eleRaw,
          varieties: tags.species ? [tags.species] : ["아라비카 / 지역 품종"],
          processes: isWashing
            ? ["워싱스테이션 가공"]
            : ["현지 농장 재배"],
          farm_type: "live",
          description:
            tags.description ||
            "OpenStreetMap 실시간 지리 데이터에서 탐색된 실제 커피 재배 농장·플랜테이션입니다. 위성 지도 모드로 전환하면 실제 경작 지형을 자세히 볼 수 있습니다.",
          website_url: sanitizeHttpUrl(
            tags.website || tags["contact:website"] || null
          ),
        });
      }

      liveFarms = parsed;
      break;
    } catch {
      // Try next Overpass mirror
    }
  }

  const seenCurated = new Set(
    curatedInBox.map(
      (f) =>
        `${f.name.toLowerCase()}-${f.latitude.toFixed(2)}-${f.longitude.toFixed(2)}`
    )
  );
  const merged = [
    ...curatedInBox,
    ...liveFarms.filter(
      (f) =>
        !seenCurated.has(
          `${f.name.toLowerCase()}-${f.latitude.toFixed(2)}-${f.longitude.toFixed(2)}`
        )
    ),
  ];

  return NextResponse.json({
    farms: merged,
    curatedCount: curatedInBox.length,
    liveCount: merged.length - curatedInBox.length,
    count: merged.length,
  });
}
