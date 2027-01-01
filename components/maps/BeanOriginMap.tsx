"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import * as maplibregl from "maplibre-gl";
import {
  Check,
  ChevronRight,
  ExternalLink,
  Globe2,
  Loader2,
  MapPin,
  Mountain,
  Plus,
  Radar,
  RotateCcw,
  Satellite,
  Search,
  Sparkles,
  Sprout,
  Star,
  X,
} from "lucide-react";
import { CountryFlag } from "@/components/ui/CountryFlag";
import {
  GLOBAL_COFFEE_FARMS,
  type CoffeeFarm,
} from "@/lib/domain/global-coffee-farms";
import { useLocale } from "@/lib/i18n/LocaleContext";
import {
  COFFEE_REGION_I18N,
  getCountryNameEn,
  getProcessLabel,
  translateFarmTerm,
  translateFlavorNote,
} from "@/lib/i18n/translations";
import type { BeanLog, BeanMapOriginStat } from "@/lib/domain/types";
import {
  GoogleBeanMapCanvas,
  type BeanCameraTarget,
  type BeanViewportBounds,
  type GoogleMapMode,
  type PickedFarmPlace,
} from "./GoogleBeanMapCanvas";
import { HarvestCalendarBanner } from "./HarvestCalendarBanner";

interface BeanOriginMapProps {
  communityStats: BeanMapOriginStat[];
  personalStats: BeanMapOriginStat[];
  beanLogs: BeanLog[];
  googleMapsApiKey: string | null;
  mapStyleUrl: string;
  currentUserId?: string | null;
}

type CoffeeRegionKey =
  | "전체"
  | "아프리카·중동"
  | "중미·카리브"
  | "남미"
  | "아시아·태평양";

const COFFEE_REGIONS: {
  key: CoffeeRegionKey;
  subtitle: string;
  center: [number, number];
  zoom: number;
}[] = [
  {
    key: "전체",
    subtitle: "커피 벨트 전체",
    center: [12, 4],
    zoom: 2,
  },
  {
    key: "아프리카·중동",
    subtitle: "에티오피아·케냐·예멘·사우디 등",
    center: [28, 3],
    zoom: 4,
  },
  {
    key: "중미·카리브",
    subtitle: "파나마·코스타리카·과테말라·자메이카 등",
    center: [-84, 15],
    zoom: 5,
  },
  {
    key: "남미",
    subtitle: "콜롬비아·브라질·페루·볼리비아 등",
    center: [-64, -9],
    zoom: 4,
  },
  {
    key: "아시아·태평양",
    subtitle: "인도네시아·베트남·대만·하와이 등",
    center: [112, 6],
    zoom: 4,
  },
];

const FARM_TYPE_I18N: Record<
  CoffeeFarm["farm_type"],
  { ko: string; en: string }
> = {
  estate: { ko: "싱글 에스테이트", en: "Single Estate" },
  washing_station: { ko: "워싱스테이션", en: "Washing Station" },
  micromill: { ko: "마이크로밀", en: "Micromill" },
  cooperative: { ko: "생산자 협동조합", en: "Cooperative" },
  live: { ko: "실시간 탐색 농장", en: "Live Farm" },
};

const AFRICA_ME_CODES = new Set([
  "ET",
  "KE",
  "RW",
  "BI",
  "TZ",
  "UG",
  "CD",
  "MW",
  "ZM",
  "ZW",
  "CM",
  "CI",
  "YE",
  "SA",
  "AO",
  "MG",
  "RE",
  "ZA",
  "NG",
  "GH",
  "GN",
  "LR",
  "SL",
  "TG",
  "GA",
  "CG",
  "CF",
  "ST",
]);

const CENTRAL_AMERICA_CODES = new Set([
  "PA",
  "CR",
  "GT",
  "SV",
  "HN",
  "MX",
  "NI",
  "JM",
  "DO",
  "PR",
  "CU",
  "HT",
  "BZ",
  "TT",
  "GP",
]);

const SOUTH_AMERICA_CODES = new Set([
  "CO",
  "BR",
  "PE",
  "EC",
  "BO",
  "VE",
  "PY",
  "GY",
]);

function getOriginCoffeeRegion(
  countryCode: string
): Exclude<CoffeeRegionKey, "전체"> {
  const code = countryCode.toUpperCase();
  if (AFRICA_ME_CODES.has(code)) return "아프리카·중동";
  if (CENTRAL_AMERICA_CODES.has(code)) return "중미·카리브";
  if (SOUTH_AMERICA_CODES.has(code)) return "남미";
  return "아시아·태평양";
}

type GeoJsonData = Extract<
  maplibregl.SourceSpecification,
  { type: "geojson" }
>["data"];

const COFFEE_BELT_BAND_GEOJSON: GeoJsonData = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { kind: "band" },
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [-180, -23.5],
            [180, -23.5],
            [180, 23.5],
            [-180, 23.5],
            [-180, -23.5],
          ],
        ],
      },
    },
    {
      type: "Feature",
      properties: { kind: "tropic" },
      geometry: {
        type: "LineString",
        coordinates: [
          [-180, 23.5],
          [180, 23.5],
        ],
      },
    },
    {
      type: "Feature",
      properties: { kind: "tropic" },
      geometry: {
        type: "LineString",
        coordinates: [
          [-180, -23.5],
          [180, -23.5],
        ],
      },
    },
  ],
};

function buildOriginsGeoJson(
  origins: BeanMapOriginStat[],
  selectedId: string | undefined
): GeoJsonData {
  return {
    type: "FeatureCollection",
    features: origins.map((o) => ({
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [o.longitude, o.latitude],
      },
      properties: {
        origin_id: o.origin_id,
        country_code: o.country_code,
        region_name_ko: o.region_name_ko,
        log_count: o.log_count,
        tasted: o.log_count > 0 ? 1 : 0,
        selected: o.origin_id === selectedId ? 1 : 0,
      },
    })),
  };
}

function buildFarmsGeoJson(
  farms: CoffeeFarm[],
  selectedFarmId: string | undefined
): GeoJsonData {
  return {
    type: "FeatureCollection",
    features: farms.map((f) => ({
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [f.longitude, f.latitude],
      },
      properties: {
        farm_id: f.id,
        country_code: f.country_code,
        name_ko: f.name_ko,
        is_live: f.farm_type === "live" ? 1 : 0,
        selected: f.id === selectedFarmId ? 1 : 0,
      },
    })),
  };
}

interface CountrySummary {
  code: string;
  nameKo: string;
  nameEn: string;
  region: Exclude<CoffeeRegionKey, "전체">;
  origins: BeanMapOriginStat[];
  tastedCount: number;
  totalLogs: number;
}

export function BeanOriginMap({
  communityStats,
  personalStats,
  beanLogs,
  googleMapsApiKey,
  mapStyleUrl,
  currentUserId,
}: BeanOriginMapProps) {
  const useGoogleMaps = Boolean(googleMapsApiKey);
  const { locale, isEn, pick } = useLocale();

  const [mode, setMode] = useState<"community" | "personal">("community");
  const [onlyTasted, setOnlyTasted] = useState(false);

  // Hybrid 3-step explorer state (map stays open immediately on full Coffee Belt!)
  const [selectedRegion, setSelectedRegion] = useState<CoffeeRegionKey>("전체");
  const [selectedCountryCode, setSelectedCountryCode] = useState<string | null>(
    null
  );
  const [countrySearch, setCountrySearch] = useState("");
  const [selectedOriginId, setSelectedOriginId] = useState<string>(
    communityStats[0]?.origin_id ?? ""
  );

  // Real Coffee Farms state (curated + live OSM / Google Places farms)
  const [showFarms, setShowFarms] = useState<boolean>(true);
  const [liveFarms, setLiveFarms] = useState<CoffeeFarm[]>([]);
  const [selectedFarmId, setSelectedFarmId] = useState<string | null>(null);
  const [isLoadingFarms, setIsLoadingFarms] = useState<boolean>(false);
  const [farmStatus, setFarmStatus] = useState<string | null>(null);
  const [sidebarTab, setSidebarTab] = useState<"farms" | "origins">("farms");

  // Google Maps camera & layer state (default Satellite Hybrid view)
  const [mapTypeId, setMapTypeId] = useState<GoogleMapMode>("hybrid");
  const [cameraTarget, setCameraTarget] = useState<BeanCameraTarget | null>(
    null
  );

  // MapLibre fallback state
  const [mapReady, setMapReady] = useState(false);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const farmAbortRef = useRef<AbortController | null>(null);

  const rawStats = mode === "community" ? communityStats : personalStats;

  // Merge curated iconic coffee farms + live discovered farms
  const allFarms = useMemo(() => {
    const seen = new Set(
      GLOBAL_COFFEE_FARMS.map(
        (f) =>
          `${f.name.toLowerCase()}-${f.latitude.toFixed(2)}-${f.longitude.toFixed(2)}`
      )
    );
    const extra = liveFarms.filter(
      (f) =>
        !seen.has(
          `${f.name.toLowerCase()}-${f.latitude.toFixed(2)}-${f.longitude.toFixed(2)}`
        )
    );
    return [...GLOBAL_COFFEE_FARMS, ...extra];
  }, [liveFarms]);

  // Group all origins by coffee-producing country
  const allCountries = useMemo<CountrySummary[]>(() => {
    const map = new Map<string, CountrySummary>();
    for (const origin of rawStats) {
      const code = origin.country_code.toUpperCase();
      let entry = map.get(code);
      if (!entry) {
        entry = {
          code,
          nameKo: origin.country_name_ko,
          nameEn: origin.country_name,
          region: getOriginCoffeeRegion(code),
          origins: [],
          tastedCount: 0,
          totalLogs: 0,
        };
        map.set(code, entry);
      }
      entry.origins.push(origin);
      if (origin.log_count > 0) entry.tastedCount += 1;
      entry.totalLogs += origin.log_count;
    }

    return Array.from(map.values()).sort((a, b) =>
      a.nameKo.localeCompare(b.nameKo, "ko")
    );
  }, [rawStats]);

  const regionCountryCounts = useMemo(() => {
    const counts: Record<CoffeeRegionKey, number> = {
      전체: allCountries.length,
      "아프리카·중동": 0,
      "중미·카리브": 0,
      남미: 0,
      "아시아·태평양": 0,
    };
    for (const c of allCountries) {
      counts[c.region] += 1;
    }
    return counts;
  }, [allCountries]);

  // Step 2 visible countries
  const visibleCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    return allCountries.filter((country) => {
      if (selectedRegion !== "전체" && country.region !== selectedRegion) {
        return false;
      }
      if (onlyTasted && country.tastedCount === 0) return false;
      if (!q) return true;
      return (
        country.nameKo.toLowerCase().includes(q) ||
        country.nameEn.toLowerCase().includes(q) ||
        country.code.toLowerCase().includes(q) ||
        country.origins.some(
          (o) =>
            o.region_name_ko.toLowerCase().includes(q) ||
            o.region_name.toLowerCase().includes(q) ||
            o.top_flavors.some((f) => f.toLowerCase().includes(q))
        )
      );
    });
  }, [allCountries, countrySearch, onlyTasted, selectedRegion]);

  const selectedCountry = useMemo(
    () =>
      selectedCountryCode
        ? (allCountries.find((c) => c.code === selectedCountryCode) ?? null)
        : null,
    [allCountries, selectedCountryCode]
  );

  const visibleOrigins = useMemo(() => {
    return rawStats.filter((origin) => {
      if (onlyTasted && origin.log_count === 0) return false;
      if (
        selectedRegion !== "전체" &&
        getOriginCoffeeRegion(origin.country_code) !== selectedRegion
      ) {
        return false;
      }
      if (
        selectedCountryCode &&
        origin.country_code.toUpperCase() !== selectedCountryCode
      ) {
        return false;
      }
      return true;
    });
  }, [onlyTasted, rawStats, selectedCountryCode, selectedRegion]);

  const visibleFarms = useMemo(() => {
    return allFarms.filter((farm) => {
      if (
        selectedRegion !== "전체" &&
        getOriginCoffeeRegion(farm.country_code) !== selectedRegion
      ) {
        return false;
      }
      if (
        selectedCountryCode &&
        farm.country_code.toUpperCase() !== selectedCountryCode
      ) {
        return false;
      }
      return true;
    });
  }, [allFarms, selectedCountryCode, selectedRegion]);

  const terroirsForSelectedCountry = useMemo(() => {
    if (!selectedCountry) return [];
    return onlyTasted
      ? selectedCountry.origins.filter((o) => o.log_count > 0)
      : selectedCountry.origins;
  }, [onlyTasted, selectedCountry]);

  const selectedOrigin = useMemo(
    () =>
      visibleOrigins.find((item) => item.origin_id === selectedOriginId) ??
      rawStats.find((item) => item.origin_id === selectedOriginId) ??
      visibleOrigins[0] ??
      rawStats[0],
    [visibleOrigins, rawStats, selectedOriginId]
  );

  const selectedFarm = useMemo(
    () =>
      selectedFarmId
        ? (allFarms.find((f) => f.id === selectedFarmId) ?? null)
        : null,
    [allFarms, selectedFarmId]
  );

  // Farms near/belonging to the currently selected origin
  const farmsNearSelectedOrigin = useMemo(() => {
    if (!selectedOrigin) return [];
    return allFarms.filter((f) => {
      if (f.origin_id && f.origin_id === selectedOrigin.origin_id) return true;
      const dLat = Math.abs(f.latitude - selectedOrigin.latitude);
      const dLng = Math.abs(f.longitude - selectedOrigin.longitude);
      return (
        f.country_code.toUpperCase() ===
          selectedOrigin.country_code.toUpperCase() &&
        dLat < 1.2 &&
        dLng < 1.2
      );
    });
  }, [allFarms, selectedOrigin]);

  const rawStatsRef = useRef(rawStats);
  const visibleFarmsRef = useRef(visibleFarms);

  useEffect(() => {
    rawStatsRef.current = rawStats;
  }, [rawStats]);

  useEffect(() => {
    visibleFarmsRef.current = visibleFarms;
  }, [visibleFarms]);

  useEffect(() => {
    return () => {
      farmAbortRef.current?.abort();
    };
  }, []);

  const summary = useMemo(() => {
    const tasted = rawStats.filter((s) => s.log_count > 0);
    const tastedCountries = new Set(tasted.map((s) => s.country_code));
    const allCountrySet = new Set(rawStats.map((s) => s.country_code));
    const totalLogs = tasted.reduce((sum, s) => sum + s.log_count, 0);
    return {
      tastedCountryCount: tastedCountries.size,
      totalCountryCount: allCountrySet.size,
      regionCount: tasted.length,
      totalRegions: rawStats.length,
      totalLogs,
    };
  }, [rawStats]);

  const tastedCountryCodes = useMemo(
    () =>
      Array.from(
        new Set(
          rawStats
            .filter((s) => s.log_count > 0)
            .map((s) => s.country_code.toUpperCase())
        )
      ),
    [rawStats]
  );

  const matchingLogs = useMemo(() => {
    if (!selectedOrigin) return [];
    const targetPersonalId = currentUserId || "demo-user";
    return beanLogs.filter((log) => {
      if (log.origin_id !== selectedOrigin.origin_id) return false;
      if (mode === "personal") return log.user_id === targetPersonalId;
      return true;
    });
  }, [beanLogs, currentUserId, mode, selectedOrigin]);

  const moveCamera = useCallback(
    (
      lng: number,
      lat: number,
      zoom: number,
      bounds?: { south: number; west: number; north: number; east: number }
    ) => {
      setCameraTarget((prev) => ({
        lat,
        lng,
        zoom: useGoogleMaps ? Math.round(zoom) : zoom,
        bounds,
        seq: (prev?.seq ?? 0) + 1,
      }));
    },
    [useGoogleMaps]
  );

  // Fetch live coffee farms around a bounding box via /api/coffee-farms
  const fetchLiveFarmsInBounds = useCallback(
    async (
      bounds: BeanViewportBounds,
      meta?: { countryCode?: string; countryNameKo?: string; regionNameKo?: string }
    ) => {
      farmAbortRef.current?.abort();
      const controller = new AbortController();
      farmAbortRef.current = controller;

      setIsLoadingFarms(true);
      setShowFarms(true);
      setFarmStatus("현재 산지 주변의 실제 커피 재배 농장을 탐색하는 중...");

      try {
        const params = new URLSearchParams({
          south: String(bounds.south),
          west: String(bounds.west),
          north: String(bounds.north),
          east: String(bounds.east),
        });
        if (meta?.countryCode) params.set("country", meta.countryCode);
        if (meta?.countryNameKo) params.set("countryNameKo", meta.countryNameKo);
        if (meta?.regionNameKo) params.set("regionNameKo", meta.regionNameKo);

        const res = await fetch(`/api/coffee-farms?${params.toString()}`, {
          signal: controller.signal,
        });
        const json = (await res.json()) as {
          farms?: CoffeeFarm[];
          liveCount?: number;
          curatedCount?: number;
          error?: string;
        };

        if (controller.signal.aborted) return;

        if (!res.ok) {
          setFarmStatus(
            json.error ?? "농장 데이터를 불러오는 중 오류가 발생했습니다."
          );
          return;
        }

        const fetched = json.farms ?? [];
        const liveOnly = fetched.filter((f) => f.farm_type === "live");
        if (liveOnly.length > 0) {
          setLiveFarms((prev) => {
            const byId = new Map<string, CoffeeFarm>();
            for (const f of liveOnly) byId.set(f.id, f);
            for (const f of prev) {
              if (!byId.has(f.id)) byId.set(f.id, f);
            }
            return Array.from(byId.values()).slice(0, 200);
          });
        }

        setFarmStatus(
          fetched.length > 0
            ? `현재 영역에서 실제 커피 농장 ${fetched.length}곳을 찾았습니다. (큐레이션 ${json.curatedCount ?? 0} · 실시간 탐색 ${json.liveCount ?? 0})`
            : "현재 영역에서 추가 등록된 농장을 찾지 못했습니다. 산지 쪽으로 조금 더 확대하거나 상단 검색창에 농장 이름을 입력해 보세요."
        );
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        setFarmStatus("네트워크 오류로 실시간 농장을 불러오지 못했습니다.");
      } finally {
        if (!controller.signal.aborted) setIsLoadingFarms(false);
      }
    },
    []
  );

  // Select a Real Coffee Farm -> flies straight in and switches Google Map to Satellite Hybrid!
  const handleSelectFarm = useCallback(
    (farm: CoffeeFarm, zoomLevel = 15) => {
      setSelectedFarmId(farm.id);
      setShowFarms(true);
      const code = farm.country_code.toUpperCase();
      setSelectedRegion(getOriginCoffeeRegion(code));
      if (allCountries.some((c) => c.code === code)) {
        setSelectedCountryCode(code);
      }
      if (useGoogleMaps) {
        setMapTypeId("hybrid");
      }
      moveCamera(farm.longitude, farm.latitude, zoomLevel);
    },
    [allCountries, moveCamera, useGoogleMaps]
  );

  // Handle Google Places (New) search or native Google Maps POI click for a farm
  const handleSelectGooglePlace = useCallback(
    (place: PickedFarmPlace) => {
      const existing = allFarms.find(
        (f) =>
          f.id === `gfarm-${place.placeId}` ||
          (Math.abs(f.latitude - place.lat) < 0.005 &&
            Math.abs(f.longitude - place.lng) < 0.005)
      );
      if (existing) {
        handleSelectFarm(existing, 16);
        return;
      }

      const countryMatch = allCountries.find(
        (c) => c.code === place.countryCode
      );
      const newFarm: CoffeeFarm = {
        id: `gfarm-${place.placeId}`,
        name: place.name,
        name_ko: place.name,
        country_code: place.countryCode,
        country_name_ko: countryMatch?.nameKo ?? place.countryCode,
        region_name_ko: place.regionName,
        latitude: place.lat,
        longitude: place.lng,
        elevation: "Google 지도 위치",
        varieties: ["현지 재배 품종"],
        processes: ["농장/가공소"],
        farm_type: "live",
        description:
          place.address
            ? `주소: ${place.address} — Google 지도 위성 뷰로 실제 농장 지형과 주변 산지를 직접 확인할 수 있습니다.`
            : "Google Places에서 찾은 커피 농장/산지 위치입니다.",
        website_url: place.websiteUrl,
      };

      setLiveFarms((prev) => [
        newFarm,
        ...prev.filter((f) => f.id !== newFarm.id),
      ]);
      setSelectedFarmId(newFarm.id);
      setShowFarms(true);
      setMapTypeId("hybrid");
      setFarmStatus(`"${place.name}" 위치를 위성 지도로 열었습니다.`);
      moveCamera(place.lng, place.lat, 16);
    },
    [allCountries, allFarms, handleSelectFarm, moveCamera]
  );

  // Step 3: Select Micro-Region (Terroir)
  const flyToOrigin = useCallback(
    (origin: BeanMapOriginStat) => {
      setSelectedFarmId(null);
      setSelectedOriginId(origin.origin_id);
      const code = origin.country_code.toUpperCase();
      setSelectedRegion(getOriginCoffeeRegion(code));
      setSelectedCountryCode(code);
      moveCamera(origin.longitude, origin.latitude, 8);
    },
    [moveCamera]
  );

  // Initialize MapLibre WebGL fallback ONLY when Google Maps API key is not configured
  useEffect(() => {
    if (useGoogleMaps || !mapContainerRef.current || mapRef.current) return;

    maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: mapStyleUrl,
      center: [12, 4],
      zoom: 1.45,
      attributionControl: false,
    });

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      "top-right"
    );
    map.addControl(
      new maplibregl.AttributionControl({ compact: true }),
      "bottom-right"
    );

    let cancelled = false;

    map.on("load", async () => {
      if (cancelled) return;

      map.addSource("coffee-belt-band", {
        type: "geojson",
        data: COFFEE_BELT_BAND_GEOJSON,
      });

      map.addLayer({
        id: "coffee-belt-band-fill",
        type: "fill",
        source: "coffee-belt-band",
        filter: ["==", ["get", "kind"], "band"],
        paint: { "fill-color": "#2b5c43", "fill-opacity": 0.06 },
      });

      map.addLayer({
        id: "coffee-belt-tropic-lines",
        type: "line",
        source: "coffee-belt-band",
        filter: ["==", ["get", "kind"], "tropic"],
        paint: {
          "line-color": "#2b5c43",
          "line-opacity": 0.32,
          "line-width": 1,
          "line-dasharray": [4, 4],
        },
      });

      try {
        const res = await fetch("/api/coffee-belt-geojson");
        if (res.ok && !cancelled) {
          const geojson = (await res.json()) as {
            type: "FeatureCollection";
            features: unknown[];
          };
          if (geojson.features.length > 0 && !map.getSource("coffee-countries")) {
            map.addSource("coffee-countries", {
              type: "geojson",
              data: geojson as GeoJsonData,
            });
            map.addLayer({
              id: "coffee-countries-fill",
              type: "fill",
              source: "coffee-countries",
              paint: { "fill-color": "#68a37f", "fill-opacity": 0.22 },
            });
            map.addLayer({
              id: "coffee-countries-outline",
              type: "line",
              source: "coffee-countries",
              paint: {
                "line-color": "#1f4230",
                "line-width": 1.1,
                "line-opacity": 0.65,
              },
            });
          }
        }
      } catch {
        // Non-blocking
      }

      if (cancelled) return;

      map.addSource("coffee-origins", {
        type: "geojson",
        data: buildOriginsGeoJson(rawStatsRef.current, undefined),
        cluster: true,
        clusterMaxZoom: 6,
        clusterRadius: 42,
      });

      map.addLayer({
        id: "origin-clusters",
        type: "circle",
        source: "coffee-origins",
        filter: ["has", "point_count"],
        paint: {
          "circle-color": [
            "step",
            ["get", "point_count"],
            "#3e7d5a",
            6,
            "#2b5c43",
            15,
            "#183d29",
          ],
          "circle-radius": [
            "step",
            ["get", "point_count"],
            15,
            6,
            19,
            15,
            24,
          ],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
        },
      });

      map.addLayer({
        id: "origin-cluster-count",
        type: "symbol",
        source: "coffee-origins",
        filter: ["has", "point_count"],
        layout: {
          "text-field": ["get", "point_count_abbreviated"],
          "text-font": ["Noto Sans Bold"],
          "text-size": 12,
          "text-allow-overlap": true,
        },
        paint: { "text-color": "#ffffff" },
      });

      map.addLayer({
        id: "origin-points",
        type: "circle",
        source: "coffee-origins",
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-radius": [
            "case",
            ["==", ["get", "selected"], 1],
            11,
            ["==", ["get", "tasted"], 1],
            9,
            6.5,
          ],
          "circle-color": [
            "case",
            ["==", ["get", "tasted"], 1],
            "#1f5c3a",
            "#faf7f2",
          ],
          "circle-stroke-width": ["case", ["==", ["get", "selected"], 1], 3, 2],
          "circle-stroke-color": [
            "case",
            ["==", ["get", "selected"], 1],
            "#f59e0b",
            ["==", ["get", "tasted"], 1],
            "#ffffff",
            "#1f4230",
          ],
        },
      });

      // Real coffee farms layer on MapLibre fallback
      map.addSource("coffee-farms", {
        type: "geojson",
        data: buildFarmsGeoJson(visibleFarmsRef.current, undefined),
      });

      map.addLayer({
        id: "farm-points",
        type: "circle",
        source: "coffee-farms",
        paint: {
          "circle-radius": ["case", ["==", ["get", "selected"], 1], 10, 7],
          "circle-color": [
            "case",
            ["==", ["get", "is_live"], 1],
            "#0f766e",
            "#b45309",
          ],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
        },
      });

      map.on("click", "origin-points", (e) => {
        const feature = e.features?.[0];
        const originId = String(feature?.properties?.origin_id ?? "");
        const countryCode = String(
          feature?.properties?.country_code ?? ""
        ).toUpperCase();
        if (!originId) return;
        setSelectedFarmId(null);
        setSelectedOriginId(originId);
        if (countryCode) {
          setSelectedRegion(getOriginCoffeeRegion(countryCode));
          setSelectedCountryCode(countryCode);
        }
      });

      map.on("click", "farm-points", (e) => {
        const feature = e.features?.[0];
        const farmId = String(feature?.properties?.farm_id ?? "");
        if (!farmId) return;
        setSelectedFarmId(farmId);
      });

      setMapReady(true);
    });

    mapRef.current = map;

    return () => {
      cancelled = true;
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, [mapStyleUrl, useGoogleMaps]);

  useEffect(() => {
    if (useGoogleMaps || !mapReady) return;
    const map = mapRef.current;
    if (!map) return;
    const originSrc = map.getSource("coffee-origins") as
      | maplibregl.GeoJSONSource
      | undefined;
    originSrc?.setData(
      buildOriginsGeoJson(
        visibleOrigins,
        selectedFarmId ? undefined : selectedOrigin?.origin_id
      )
    );
    const farmSrc = map.getSource("coffee-farms") as
      | maplibregl.GeoJSONSource
      | undefined;
    farmSrc?.setData(
      buildFarmsGeoJson(showFarms ? visibleFarms : [], selectedFarmId ?? undefined)
    );
  }, [
    mapReady,
    selectedFarmId,
    selectedOrigin,
    showFarms,
    useGoogleMaps,
    visibleFarms,
    visibleOrigins,
  ]);

  useEffect(() => {
    if (useGoogleMaps || !mapReady || !cameraTarget) return;
    const map = mapRef.current;
    if (!map) return;
    if (cameraTarget.bounds) {
      map.fitBounds(
        [
          [cameraTarget.bounds.west, cameraTarget.bounds.south],
          [cameraTarget.bounds.east, cameraTarget.bounds.north],
        ],
        { padding: 80, maxZoom: 7.5, duration: 800 }
      );
    } else {
      map.flyTo({
        center: [cameraTarget.lng, cameraTarget.lat],
        zoom: cameraTarget.zoom,
        duration: 750,
      });
    }
  }, [cameraTarget, mapReady, useGoogleMaps]);

  useEffect(() => {
    if (useGoogleMaps || !mapReady) return;
    const map = mapRef.current;
    if (!map || !map.getLayer("coffee-countries-fill")) return;
    if (tastedCountryCodes.length > 0) {
      map.setPaintProperty("coffee-countries-fill", "fill-color", [
        "case",
        ["in", ["get", "country_code"], ["literal", tastedCountryCodes]],
        "#1f5c3a",
        "#68a37f",
      ]);
    }
  }, [mapReady, tastedCountryCodes, useGoogleMaps]);

  // Step 1: Select Coffee Belt Region
  function handleSelectRegion(regionKey: CoffeeRegionKey) {
    setSelectedRegion(regionKey);
    setSelectedCountryCode(null);
    setSelectedFarmId(null);
    setCountrySearch("");
    const preset = COFFEE_REGIONS.find((r) => r.key === regionKey);
    if (preset) {
      moveCamera(preset.center[0], preset.center[1], preset.zoom);
    }
  }

  // Step 2: Select Coffee Producing Country
  function handleSelectCountry(country: CountrySummary) {
    setSelectedRegion(country.region);
    setSelectedCountryCode(country.code);
    setSelectedFarmId(null);
    if (country.origins[0]) {
      setSelectedOriginId(country.origins[0].origin_id);
    }

    if (country.origins.length === 0) return;

    if (country.origins.length === 1) {
      const only = country.origins[0];
      moveCamera(only.longitude, only.latitude, 7);
      return;
    }

    let south = Infinity;
    let north = -Infinity;
    let west = Infinity;
    let east = -Infinity;
    for (const o of country.origins) {
      if (o.latitude < south) south = o.latitude;
      if (o.latitude > north) north = o.latitude;
      if (o.longitude < west) west = o.longitude;
      if (o.longitude > east) east = o.longitude;
    }
    moveCamera((west + east) / 2, (south + north) / 2, 6, {
      south: south - 0.6,
      west: west - 0.6,
      north: north + 0.6,
      east: east + 0.6,
    });
  }

  function handleSelectCountryCode(code: string) {
    const matched = allCountries.find(
      (c) => c.code.toUpperCase() === code.toUpperCase()
    );
    if (matched) {
      handleSelectCountry(matched);
    }
  }

  function handleResetExplorer() {
    setSelectedRegion("전체");
    setSelectedCountryCode(null);
    setSelectedFarmId(null);
    setCountrySearch("");
    setOnlyTasted(false);
    setFarmStatus(null);
    moveCamera(12, 4, useGoogleMaps ? 2 : 1.45);
  }

  const isFiltered =
    selectedRegion !== "전체" ||
    Boolean(selectedCountryCode) ||
    Boolean(selectedFarmId) ||
    onlyTasted;

  return (
    <div className="w-full px-4 py-6 sm:px-6 lg:px-8 space-y-5">
      {/* Header Banner — Origin Green Theme */}
      <div className="flex flex-col gap-4 rounded-3xl border border-origin/25 bg-gradient-to-r from-[#1f4230] to-[#2b5c43] p-5 sm:p-6 text-emerald-50 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-semibold text-emerald-100">
              <Globe2 className="h-3.5 w-3.5" />
              {pick(
                `${summary.totalCountryCount}개 커피 생산국 · ${summary.totalRegions}개 산지 · 실제 농장 ${allFarms.length}곳+`,
                `${summary.totalCountryCount} Origin Countries · ${summary.totalRegions} Terroirs · ${allFarms.length}+ Farms`
              )}
            </span>
            <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
              {useGoogleMaps
                ? pick("Google 지도 (위성·지형 뷰)", "Google Satellite & Terrain")
                : "MapLibre WebGL"}
            </span>
            {selectedCountry && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                <CountryFlag
                  code={selectedCountry.code}
                  name={isEn ? selectedCountry.nameEn : selectedCountry.nameKo}
                  size="xs"
                />
                <span>
                  {isEn ? selectedCountry.nameEn : selectedCountry.nameKo}
                </span>
                {selectedFarm ? (
                  <>
                    <ChevronRight className="h-3 w-3" />
                    <span className="inline-flex items-center gap-1">
                      <Sprout className="h-3 w-3" />
                      {isEn ? selectedFarm.name : selectedFarm.name_ko}
                    </span>
                  </>
                ) : (
                  selectedOrigin?.country_code.toUpperCase() ===
                    selectedCountry.code && (
                    <>
                      <ChevronRight className="h-3 w-3" />
                      <span>
                        {isEn
                          ? selectedOrigin.region_name
                          : selectedOrigin.region_name_ko}
                      </span>
                    </>
                  )
                )}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold tracking-tight">
            {pick("전 세계 원두 · 농장 지도", "Global Coffee Origins & Farms")}
          </h1>
          <p className="text-xs text-emerald-100/85">
            {pick(
              "커피 벨트 산지와 실제 원두 재배 농장(에스테이트·워싱스테이션)을 구글 지형·위성 지도로 탐색하세요. 농장을 클릭하면 위성 뷰로 실제 재배 현장을 바로 확대해 볼 수 있습니다.",
              "Explore 70 coffee-producing countries and real specialty estates on satellite maps. Click any farm to zoom straight into the plantation."
            )}
          </p>
        </div>

        {/* Mode Toggle + Stats */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-full bg-black/25 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setMode("community")}
              className={`rounded-full px-3.5 py-1.5 transition ${
                mode === "community"
                  ? "bg-white text-origin shadow-xs"
                  : "text-emerald-100 hover:text-white"
              }`}
            >
              {pick("커뮤니티 도감", "Community Atlas")}
            </button>
            <button
              type="button"
              onClick={() => setMode("personal")}
              className={`rounded-full px-3.5 py-1.5 transition ${
                mode === "personal"
                  ? "bg-white text-origin shadow-xs"
                  : "text-emerald-100 hover:text-white"
              }`}
            >
              {pick("내 원두 도감", "My Atlas")}
            </button>
          </div>

          <div className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-2 text-xs">
            <div>
              <div className="text-emerald-200/80 text-[10px]">
                {pick("정복 국가", "Countries")}
              </div>
              <div className="font-bold text-white">
                {summary.tastedCountryCount}/{summary.totalCountryCount}
                {pick("개국", "")}
              </div>
            </div>
            <div className="h-6 w-px bg-white/20" />
            <div>
              <div className="text-emerald-200/80 text-[10px]">
                {pick("실제 농장", "Real Farms")}
              </div>
              <div className="font-bold text-amber-200">
                {allFarms.length}
                {pick("곳", "")}
              </div>
            </div>
            <div className="h-6 w-px bg-white/20" />
            <div>
              <div className="text-emerald-200/80 text-[10px]">
                {pick("누적 노트", "Logs")}
              </div>
              <div className="font-bold text-white">
                {summary.totalLogs}
                {pick("건", "")}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fresh Crop Harvest Season Calendar */}
      <HarvestCalendarBanner
        selectedCountryCode={selectedCountryCode}
        onSelectCountryCode={handleSelectCountryCode}
      />

      {/* Hybrid 3-Step Explorer Card: 1. Coffee Belt Region -> 2. Producing Country -> 3. Micro-Region */}
      <div className="rounded-3xl border border-border-subtle bg-surface p-4 sm:p-5 shadow-xs space-y-4">
        {/* STEP 1: Coffee Belt Region */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-origin text-[11px] font-bold text-white">
                1
              </span>
              <h2 className="text-xs font-bold text-espresso">
                {pick("1단계 · 커피 권역 선택", "Step 1 · Coffee Belt Region")}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowFarms((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  showFarms
                    ? "bg-amber-600 text-white"
                    : "border border-border-subtle bg-background text-[#5f5248] hover:bg-surface-muted"
                }`}
              >
                <Sprout className="h-3 w-3" />
                {pick("실제 농장 핀", "Farm Pins")} {showFarms ? "ON" : "OFF"}
              </button>

              <button
                type="button"
                onClick={() => setOnlyTasted((v) => !v)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  onlyTasted
                    ? "bg-origin text-white"
                    : "border border-border-subtle bg-background text-[#5f5248] hover:bg-surface-muted"
                }`}
              >
                {pick("기록 있는 산지만", "Logged Only")}
              </button>

              {isFiltered && (
                <button
                  type="button"
                  onClick={handleResetExplorer}
                  className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-background px-3 py-1 text-[11px] font-semibold text-espresso hover:bg-surface-muted"
                >
                  <RotateCcw className="h-3 w-3" />
                  {pick("전체 벨트 보기", "Full Coffee Belt")}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {COFFEE_REGIONS.map((region) => {
              const active = selectedRegion === region.key;
              return (
                <button
                  key={region.key}
                  type="button"
                  onClick={() => handleSelectRegion(region.key)}
                  className={`flex flex-col items-start rounded-2xl border px-3.5 py-2.5 text-left transition ${
                    active
                      ? "border-origin bg-origin text-white shadow-sm"
                      : "border-border-subtle bg-background text-espresso hover:border-origin/50 hover:bg-origin/5"
                  }`}
                >
                  <div className="flex w-full items-center justify-between text-xs font-bold">
                    <span>
                      {isEn
                        ? COFFEE_REGION_I18N[region.key].en
                        : COFFEE_REGION_I18N[region.key].ko}
                    </span>
                    <span
                      className={`text-[10px] font-semibold ${
                        active ? "text-emerald-200" : "text-[#8a7c71]"
                      }`}
                    >
                      {regionCountryCounts[region.key]}
                      {pick("개국", "")}
                    </span>
                  </div>
                  <span
                    className={`mt-0.5 truncate w-full text-[10px] ${
                      active ? "text-emerald-100/85" : "text-[#8a7c71]"
                    }`}
                  >
                    {isEn
                      ? COFFEE_REGION_I18N[region.key].subtitleEn
                      : COFFEE_REGION_I18N[region.key].subtitleKo}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-border-subtle/70" />

        {/* STEP 2: Coffee Producing Country */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                  selectedCountry
                    ? "bg-emerald-600 text-white"
                    : "bg-origin text-white"
                }`}
              >
                {selectedCountry ? <Check className="h-3 w-3" /> : "2"}
              </span>
              <h2 className="text-xs font-bold text-espresso flex items-center gap-1">
                <span>
                  {pick("2단계 · 커피 생산국 선택", "Step 2 · Coffee Origin Country")}
                </span>
                <span className="font-normal text-[#7c6d63]">
                  (
                  {isEn
                    ? `${COFFEE_REGION_I18N[selectedRegion].en} · ${visibleCountries.length}`
                    : `${selectedRegion} ${visibleCountries.length}개국`}
                  )
                </span>
              </h2>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a7c71]" />
              <input
                type="text"
                value={countrySearch}
                onChange={(e) => setCountrySearch(e.target.value)}
                placeholder={pick(
                  "생산국·산지·향미 검색 (예: 파나마, 에티오피아)",
                  "Search country, terroir, or flavor..."
                )}
                className="w-full rounded-full border border-border-subtle bg-background py-1.5 pl-8 pr-7 text-xs outline-none focus:border-origin"
              />
              {countrySearch && (
                <button
                  type="button"
                  onClick={() => setCountrySearch("")}
                  aria-label={pick("검색어 지우기", "Clear search")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8a7c71] hover:text-espresso"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {visibleCountries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border-subtle bg-surface-muted/40 px-4 py-3 text-xs text-[#8a7c71]">
              {pick(
                "조건에 맞는 커피 생산국이 없습니다. 검색어나 필터를 초기화해 보세요.",
                "No coffee-producing countries match. Try clearing your search or filters."
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5 max-h-40 overflow-y-auto pr-1">
              {visibleCountries.map((country) => {
                const active = country.code === selectedCountryCode;
                return (
                  <button
                    key={country.code}
                    type="button"
                    onClick={() => handleSelectCountry(country)}
                    className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-origin text-white shadow-xs"
                        : "border border-border-subtle bg-background text-espresso hover:border-origin/50 hover:bg-origin/5"
                    }`}
                  >
                    <CountryFlag
                      code={country.code}
                      name={isEn ? country.nameEn : country.nameKo}
                      size="sm"
                    />
                    <span>{isEn ? country.nameEn : country.nameKo}</span>
                    {country.tastedCount > 0 && (
                      <span
                        className={`h-2 w-2 rounded-full ${
                          active ? "bg-amber-300" : "bg-emerald-600"
                        }`}
                        title="테이스팅 기록 있음"
                      />
                    )}
                    <span
                      className={`text-[10px] ${
                        active ? "text-emerald-200" : "text-[#8a7c71]"
                      }`}
                    >
                      ({country.origins.length})
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="border-t border-border-subtle/70" />

        {/* STEP 3: Micro-Region (Terroir) Selection */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                  selectedCountry
                    ? "bg-amber-600 text-white"
                    : "bg-surface-muted text-[#9c8e83]"
                }`}
              >
                3
              </span>
              <h2
                className={`text-xs font-bold flex items-center gap-1 ${
                  selectedCountry ? "text-espresso" : "text-[#9c8e83]"
                }`}
              >
                <span>
                  {pick("3단계 · 세부 산지 선택", "Step 3 · Micro-Region (Terroir)")}
                </span>
                {selectedCountry && (
                  <span className="inline-flex items-center gap-1.5 font-normal text-[#7c6d63]">
                    <span>(</span>
                    <CountryFlag
                      code={selectedCountry.code}
                      name={isEn ? selectedCountry.nameEn : selectedCountry.nameKo}
                      size="xs"
                    />
                    <span>
                      {isEn
                        ? `${selectedCountry.nameEn} · ${terroirsForSelectedCountry.length}`
                        : `${selectedCountry.nameKo} ${terroirsForSelectedCountry.length}곳`}
                      )
                    </span>
                  </span>
                )}
              </h2>
            </div>

            {selectedCountry && (
              <button
                type="button"
                onClick={() => handleSelectRegion(selectedRegion)}
                className="text-[11px] font-semibold text-origin hover:underline"
              >
                {isEn
                  ? `View all in ${COFFEE_REGION_I18N[selectedRegion].en}`
                  : `${selectedRegion} 전체 보기`}
              </button>
            )}
          </div>

          {!selectedCountry ? (
            <div className="rounded-2xl border border-dashed border-border-subtle bg-surface-muted/40 px-4 py-2.5 text-xs text-[#8a7c71]">
              {isEn ? (
                <>
                  Select a coffee-producing country in Step 2 to view its
                  micro-regions, or click any{" "}
                  <strong className="text-amber-700">Farm</strong> pin on the
                  map below to zoom straight into satellite view.
                </>
              ) : (
                <>
                  위 2단계에서 커피 생산국을 선택하면 세부 산지가 표시됩니다.
                  아래 지도에서 <strong className="text-amber-700">농장</strong>{" "}
                  핀을 직접 클릭하면 위성 지도로 바로 이동합니다.
                </>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {terroirsForSelectedCountry.map((origin) => {
                const active =
                  !selectedFarmId &&
                  origin.origin_id === selectedOrigin?.origin_id;
                return (
                  <button
                    key={origin.origin_id}
                    type="button"
                    onClick={() => flyToOrigin(origin)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-amber-600 text-white shadow-xs"
                        : "border border-border-subtle bg-surface-muted/60 text-espresso hover:border-origin/50 hover:bg-origin/10"
                    }`}
                  >
                    <MapPin className="h-3 w-3" />
                    <span>
                      {isEn ? origin.region_name : origin.region_name_ko}
                    </span>
                    {origin.log_count > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-origin/15 text-origin"
                        }`}
                      >
                        {origin.log_count}건
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Live Farm Discovery Status */}
      {farmStatus && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-950">
          <span className="inline-flex items-center gap-2">
            {isLoadingFarms ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-amber-700" />
            ) : (
              <Sprout className="h-4 w-4 shrink-0 text-amber-700" />
            )}
            <span>{farmStatus}</span>
          </span>
          <button
            type="button"
            onClick={() => setFarmStatus(null)}
            aria-label="알림 닫기"
            className="text-amber-700 hover:text-amber-950"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Google Maps / MapLibre Canvas + Farm & Origin Inspector Split Layout */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Map Canvas */}
        <div className="lg:col-span-8 overflow-hidden rounded-3xl border border-border-subtle bg-surface shadow-xs relative">
          {googleMapsApiKey ? (
            <GoogleBeanMapCanvas
              apiKey={googleMapsApiKey}
              origins={visibleOrigins}
              farms={visibleFarms}
              showFarms={showFarms}
              selectedOriginId={selectedOrigin?.origin_id}
              selectedFarmId={selectedFarmId ?? undefined}
              mapTypeId={mapTypeId}
              cameraTarget={cameraTarget}
              isLoadingFarms={isLoadingFarms}
              onChangeMapType={setMapTypeId}
              onSelectOrigin={flyToOrigin}
              onSelectFarm={(farm) => handleSelectFarm(farm, 15)}
              onSelectGooglePlace={handleSelectGooglePlace}
              onFetchFarmsInBounds={(bounds) =>
                void fetchLiveFarmsInBounds(bounds, {
                  countryCode: selectedCountry?.code,
                  countryNameKo: selectedCountry?.nameKo,
                  regionNameKo: selectedOrigin?.region_name_ko,
                })
              }
            />
          ) : (
            <div ref={mapContainerRef} className="h-[480px] lg:h-[600px] w-full" />
          )}

          {/* Legend */}
          <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-2.5 rounded-full bg-surface/94 px-3.5 py-1.5 text-[11px] font-medium text-espresso shadow-xs backdrop-blur-sm">
            <span className="inline-flex items-center gap-1">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-amber-700 text-white">
                <Sprout className="h-2.5 w-2.5" />
              </span>
              {pick("대표 농장", "Featured Farm")}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded-full bg-teal-700 inline-block" />
              {pick("실시간 농장", "Live Farm")}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded-full bg-[#1f5c3a] inline-block" />
              {pick("테이스팅 완료 산지", "Logged Origin")}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded-full border-2 border-[#1f4230] bg-[#faf7f2] inline-block" />
              {pick("세부 산지", "Terroirs")} ({visibleOrigins.length})
            </span>
          </div>
        </div>

        {/* Right Panel: Selected Farm Card OR Selected Origin Card + Tabbed Directory */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {selectedFarm ? (
            /* REAL COFFEE FARM INSPECTOR CARD */
            <div className="rounded-3xl border border-amber-500/35 bg-surface p-5 shadow-xs space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                      <Sprout className="h-3 w-3" />
                      {isEn
                        ? FARM_TYPE_I18N[selectedFarm.farm_type].en
                        : FARM_TYPE_I18N[selectedFarm.farm_type].ko}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-origin">
                      <CountryFlag
                        code={selectedFarm.country_code}
                        name={
                          isEn
                            ? getCountryNameEn(
                                selectedFarm.country_code,
                                selectedFarm.country_name_ko
                              )
                            : selectedFarm.country_name_ko
                        }
                        size="xs"
                      />
                      <span>
                        {isEn
                          ? getCountryNameEn(
                              selectedFarm.country_code,
                              selectedFarm.country_name_ko
                            )
                          : `${selectedFarm.country_name_ko} · ${selectedFarm.region_name_ko}`}
                      </span>
                    </span>
                  </div>
                  <h2 className="mt-1.5 text-lg font-bold text-espresso leading-snug">
                    {isEn ? selectedFarm.name : selectedFarm.name_ko}
                  </h2>
                  {!isEn && selectedFarm.name !== selectedFarm.name_ko && (
                    <p className="text-xs text-[#7c6d63]">
                      {selectedFarm.name}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedFarmId(null)}
                  aria-label="농장 카드 닫기"
                  className="rounded-full p-1 text-[#8a7c71] hover:bg-surface-muted hover:text-espresso"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-[#6e6056]">
                <span className="inline-flex items-center gap-1 rounded-lg bg-surface-muted px-2.5 py-1">
                  <Mountain className="h-3.5 w-3.5 text-amber-700" />
                  {pick("해발", "Elevation")} {selectedFarm.elevation}
                </span>
                <span className="rounded-lg bg-surface-muted px-2.5 py-1 font-mono text-[11px]">
                  {selectedFarm.latitude.toFixed(4)},{" "}
                  {selectedFarm.longitude.toFixed(4)}
                </span>
              </div>

              <p className="text-xs leading-relaxed text-[#5f5248]">
                {isEn
                  ? `${FARM_TYPE_I18N[selectedFarm.farm_type].en} in ${getCountryNameEn(selectedFarm.country_code, selectedFarm.country_name_ko)} (${selectedFarm.elevation}), cultivating ${selectedFarm.varieties
                      .map((v) => translateFarmTerm(v, "en"))
                      .join(", ")} with ${selectedFarm.processes
                      .map((p) => translateFarmTerm(p, "en"))
                      .join(", ")} processing.`
                  : selectedFarm.description}
              </p>

              <div className="space-y-2">
                <div>
                  <div className="mb-1 text-[11px] font-semibold text-[#7c6d63]">
                    {pick("주요 재배 품종", "Key Varieties")}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedFarm.varieties.map((v) => (
                      <span
                        key={v}
                        className="rounded-full border border-amber-300/60 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-950"
                      >
                        {translateFarmTerm(v, locale)}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1 text-[11px] font-semibold text-[#7c6d63]">
                    {pick("대표 가공 방식", "Signature Processes")}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedFarm.processes.map((p) => (
                      <span
                        key={p}
                        className="rounded-full border border-border-subtle bg-background px-2.5 py-0.5 text-[11px] font-medium text-espresso"
                      >
                        {translateFarmTerm(p, locale)}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Satellite Zoom + External Google Maps Satellite Link */}
              <div className="flex flex-wrap gap-2 border-t border-border-subtle pt-3">
                {useGoogleMaps && (
                  <button
                    type="button"
                    onClick={() => handleSelectFarm(selectedFarm, 16)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-origin px-3 py-2 text-xs font-semibold text-white transition hover:bg-origin/90"
                  >
                    <Satellite className="h-3.5 w-3.5" />
                    {pick("위성 정밀 확대", "Zoom Satellite")}
                  </button>
                )}
                <a
                  href={`https://www.google.com/maps/@${selectedFarm.latitude},${selectedFarm.longitude},16z/data=!3m1!1e3`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-background px-3 py-2 text-xs font-semibold text-espresso transition hover:bg-surface-muted"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {pick("구글 위성 지도", "Google Satellite")}
                </a>
                <Link
                  href={`/beans?${new URLSearchParams({
                    ...(selectedFarm.origin_id
                      ? { originId: selectedFarm.origin_id }
                      : {}),
                    country: selectedFarm.country_code,
                    farm: selectedFarm.name_ko,
                    variety: selectedFarm.varieties[0] ?? "",
                  }).toString()}#new-log`}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-caramel px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#9c4c13]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {pick("이 농장 원두 기록하기", "Log Bean from This Farm")}
                </Link>
              </div>
            </div>
          ) : (
            selectedOrigin && (
              /* SELECTED ORIGIN CARD (with nearby real coffee farms!) */
              <div className="rounded-3xl border border-origin/25 bg-surface p-5 shadow-xs space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-origin">
                      <CountryFlag
                        code={selectedOrigin.country_code}
                        name={
                          isEn
                            ? selectedOrigin.country_name
                            : selectedOrigin.country_name_ko
                        }
                        size="sm"
                      />
                      <span>
                        {isEn
                          ? selectedOrigin.country_name
                          : `${selectedOrigin.country_name_ko} (${selectedOrigin.country_name})`}
                      </span>
                    </span>
                    <h2 className="mt-0.5 text-xl font-bold text-espresso">
                      {isEn
                        ? selectedOrigin.region_name
                        : selectedOrigin.region_name_ko}
                      {!isEn && (
                        <span className="ml-1.5 text-sm font-medium text-[#8a7c71]">
                          {selectedOrigin.region_name}
                        </span>
                      )}
                    </h2>
                  </div>
                  {selectedOrigin.avg_rating > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
                      <Star className="h-3.5 w-3.5 fill-amber-600 text-amber-600" />
                      {selectedOrigin.avg_rating.toFixed(1)}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-[#6e6056]">
                  {selectedOrigin.altitude_range && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-surface-muted px-2.5 py-1">
                      <Mountain className="h-3.5 w-3.5 text-origin" />
                      {pick("고도", "Altitude")} {selectedOrigin.altitude_range}
                    </span>
                  )}
                  <span className="rounded-lg bg-origin/10 px-2.5 py-1 font-semibold text-origin">
                    {pick(
                      `테이스팅 기록 ${selectedOrigin.log_count}건`,
                      `${selectedOrigin.log_count} Tasting Logs`
                    )}
                  </span>
                </div>

                <div>
                  <div className="mb-1.5 text-[11px] font-semibold text-[#7c6d63]">
                    {pick("대표 향미 프로파일", "Signature Flavor Profile")}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedOrigin.top_flavors.map((flavor) => (
                      <span
                        key={flavor}
                        className="inline-flex items-center gap-1 rounded-full bg-background border border-border-subtle px-2.5 py-0.5 text-xs font-medium text-espresso"
                      >
                        <Sparkles className="h-3 w-3 text-origin" />
                        {translateFlavorNote(flavor, locale)}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Nearby Real Coffee Farms Section */}
                <div className="space-y-2 border-t border-border-subtle pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-espresso">
                      <Sprout className="h-3.5 w-3.5 text-amber-700" />
                      {pick(
                        `이 산지 실제 재배 농장 (${farmsNearSelectedOrigin.length})`,
                        `Real Farms Here (${farmsNearSelectedOrigin.length})`
                      )}
                    </span>
                    <button
                      type="button"
                      disabled={isLoadingFarms}
                      onClick={() =>
                        void fetchLiveFarmsInBounds(
                          {
                            south: selectedOrigin.latitude - 0.55,
                            west: selectedOrigin.longitude - 0.55,
                            north: selectedOrigin.latitude + 0.55,
                            east: selectedOrigin.longitude + 0.55,
                            zoom: 10,
                          },
                          {
                            countryCode: selectedOrigin.country_code,
                            countryNameKo: selectedOrigin.country_name_ko,
                            regionNameKo: selectedOrigin.region_name_ko,
                          }
                        )
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 hover:underline disabled:opacity-50"
                    >
                      {isLoadingFarms ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Radar className="h-3 w-3" />
                      )}
                      {pick("주변 농장 탐색", "Scan Nearby Farms")}
                    </button>
                  </div>

                  {farmsNearSelectedOrigin.length === 0 ? (
                    <p className="rounded-xl bg-background p-2.5 text-[11px] text-[#7c6d63]">
                      {pick(
                        "'주변 농장 탐색'을 누르면 이 산지 반경의 실제 커피 재배지·플랜테이션을 실시간으로 찾아 표시합니다.",
                        "Click 'Scan Nearby Farms' to discover live coffee plantations around this terroir."
                      )}
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                      {farmsNearSelectedOrigin.map((farm) => (
                        <button
                          key={farm.id}
                          type="button"
                          onClick={() => handleSelectFarm(farm, 15)}
                          className="flex w-full items-center justify-between rounded-xl border border-amber-200/70 bg-amber-50/60 px-3 py-2 text-left text-xs transition hover:bg-amber-100/70"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-bold text-espresso">
                              {isEn ? farm.name : farm.name_ko}
                            </div>
                            <div className="truncate text-[10px] text-[#7c6d63]">
                              {farm.elevation} ·{" "}
                              {farm.varieties.slice(0, 2).join(", ")}
                            </div>
                          </div>
                          <span className="ml-2 shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                            {pick("위성 보기", "Satellite")}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Matching Bean Logs */}
                <div className="space-y-2 border-t border-border-subtle pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-espresso">
                      {pick("이 산지의 원두 기록", "Bean Logs from This Origin")}
                    </span>
                    <Link
                      href={`/beans?originId=${encodeURIComponent(selectedOrigin.origin_id)}&country=${encodeURIComponent(selectedOrigin.country_code)}#new-log`}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-origin hover:underline"
                    >
                      <Plus className="h-3 w-3" />
                      {pick("기록 추가", "Add Log")}
                    </Link>
                  </div>

                  {matchingLogs.length === 0 ? (
                    <p className="rounded-xl bg-background p-3 text-xs text-[#7c6d63]">
                      {pick(
                        "아직 이 산지의 기록이 없습니다. 첫 번째 테이스팅 노트를 남겨 산지를 밝혀보세요!",
                        "No tasting logs for this origin yet. Log your first bean to light it up!"
                      )}
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-32 overflow-y-auto pr-1">
                      {matchingLogs.map((log) => (
                        <div
                          key={log.id}
                          className="rounded-xl border border-border-subtle bg-background p-3 text-xs"
                        >
                          <div className="flex items-center justify-between font-bold text-espresso">
                            <span>{log.bean_name}</span>
                            <span className="text-caramel">
                              ★ {log.rating.toFixed(1)}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#7c6d63]">
                            {log.roaster_name} ·{" "}
                            {getProcessLabel(log.process, locale)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )
          )}

          {/* Tabbed Directory: Real Coffee Farms & Micro-Regions */}
          <div className="rounded-3xl border border-border-subtle bg-surface p-4 shadow-xs space-y-3">
            <div className="grid grid-cols-2 gap-1 rounded-2xl bg-surface-muted p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSidebarTab("farms")}
                className={`inline-flex items-center justify-center gap-1 rounded-xl py-1.5 transition ${
                  sidebarTab === "farms"
                    ? "bg-white text-amber-900 shadow-xs"
                    : "text-[#6e6056] hover:text-espresso"
                }`}
              >
                <Sprout className="h-3.5 w-3.5" />
                <span>
                  {pick("실제 농장", "Real Farms")} ({visibleFarms.length})
                </span>
              </button>
              <button
                type="button"
                onClick={() => setSidebarTab("origins")}
                className={`inline-flex items-center justify-center gap-1 rounded-xl py-1.5 transition ${
                  sidebarTab === "origins"
                    ? "bg-white text-origin shadow-xs"
                    : "text-[#6e6056] hover:text-espresso"
                }`}
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>
                  {pick("세부 산지", "Terroirs")} ({visibleOrigins.length})
                </span>
              </button>
            </div>

            {sidebarTab === "farms" ? (
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {visibleFarms.length === 0 ? (
                  <p className="py-5 text-center text-xs text-[#8a7c71]">
                    {pick(
                      "이 국가에 아직 큐레이션된 농장이 없습니다. 지도 상단 '이 지역 실제 농장 탐색'을 눌러보세요!",
                      "No curated farms here yet. Click 'Find Farms Here' on the map above!"
                    )}
                  </p>
                ) : (
                  visibleFarms.map((farm) => {
                    const active = farm.id === selectedFarmId;
                    return (
                      <button
                        key={farm.id}
                        type="button"
                        onClick={() => handleSelectFarm(farm, 15)}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition ${
                          active
                            ? "bg-amber-700 text-white"
                            : "hover:bg-surface-muted text-espresso"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 font-semibold">
                            <CountryFlag
                              code={farm.country_code}
                              name={farm.country_name_ko}
                              size="xs"
                            />
                            <span className="truncate">
                              {isEn ? farm.name : farm.name_ko}
                            </span>
                          </div>
                          <div
                            className={`truncate text-[10px] ${
                              active ? "text-amber-100" : "text-[#8a7c71]"
                            }`}
                          >
                            {isEn
                              ? `${getCountryNameEn(farm.country_code, farm.country_name_ko)} · ${farm.elevation}`
                              : `${farm.country_name_ko} · ${farm.region_name_ko} · ${farm.elevation}`}
                          </div>
                        </div>
                        <span
                          className={`ml-2 shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                            active
                              ? "bg-white/20 text-white"
                              : farm.farm_type === "live"
                                ? "bg-teal-50 text-teal-800"
                                : "bg-amber-50 text-amber-900"
                          }`}
                        >
                          {pick("위성", "Sat")}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            ) : (
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {visibleOrigins.map((origin) => {
                  const active =
                    !selectedFarmId &&
                    origin.origin_id === selectedOrigin?.origin_id;
                  return (
                    <button
                      key={origin.origin_id}
                      type="button"
                      onClick={() => flyToOrigin(origin)}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition ${
                        active
                          ? "bg-origin text-white"
                          : "hover:bg-surface-muted text-espresso"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-1.5 font-semibold">
                        <CountryFlag
                          code={origin.country_code}
                          name={isEn ? origin.country_name : origin.country_name_ko}
                          size="xs"
                        />
                        <span className="truncate">
                          {isEn
                            ? `${origin.country_name} · ${origin.region_name}`
                            : `${origin.country_name_ko} · ${origin.region_name_ko}`}
                        </span>
                      </span>
                      {origin.log_count > 0 && (
                        <span
                          className={`ml-2 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            active
                              ? "bg-white/20 text-white"
                              : "bg-origin/10 text-origin"
                          }`}
                        >
                          {origin.log_count}
                          {pick("건", "")}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
