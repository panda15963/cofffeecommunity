"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import {
  Check,
  ChevronRight,
  Compass,
  Globe2,
  Loader2,
  MapPin,
  Plus,
  Radar,
  RefreshCw,
  RotateCcw,
  Search,
  Store,
  X,
} from "lucide-react";
import { saveCafeToCommunityAction } from "@/app/actions/cafes";
import { useLoginModal } from "@/components/auth/LoginModalContext";
import { CountryFlag } from "@/components/ui/CountryFlag";
import { CAFE_FILTER_TAGS } from "@/lib/domain/constants";
import { createCafeSchema } from "@/lib/domain/schemas";
import type { Cafe, CafeCollection } from "@/lib/domain/types";
import type {
  CityOption,
  ContinentName,
  WorldCountryItem,
} from "@/lib/domain/world-locations";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { CONTINENT_I18N, translateCafeTag } from "@/lib/i18n/translations";
import { CafeDetailPanel } from "./CafeDetailPanel";
import {
  GoogleCafeMapCanvas,
  type CameraTarget,
  type PickedPlaceResult,
  type ViewportBounds,
} from "./GoogleCafeMapCanvas";

interface CafeWorldMapProps {
  countries: WorldCountryItem[];
  initialSavedCafeIds?: string[];
  initialCollections?: CafeCollection[];
  googleMapsApiKey: string | null;
  mapStyleUrl: string;
}

const CONTINENTS: { name: ContinentName; subtitle: string }[] = [
  { name: "아시아", subtitle: "동아시아·동남아·남아시아·중앙아" },
  { name: "유럽", subtitle: "서유럽·북유럽·남유럽·동유럽" },
  { name: "북미·중미", subtitle: "북미·중앙아메리카·카리브해" },
  { name: "오세아니아", subtitle: "호주·뉴질랜드·태평양 도서" },
  { name: "남미", subtitle: "남아메리카 전 국가" },
  { name: "중동·아프리카", subtitle: "서아시아(중동)·아프리카 전 국가" },
];

const AUTO_REFRESH_MIN_ZOOM = 12;

type GeoJsonData = Extract<
  maplibregl.SourceSpecification,
  { type: "geojson" }
>["data"];

function buildCafesGeoJson(
  cafes: Cafe[],
  selectedId: string | undefined
): GeoJsonData {
  return {
    type: "FeatureCollection",
    features: cafes.map((c) => {
      const isLive = c.id.startsWith("osm-") || c.id.startsWith("gplace-");
      return {
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [c.longitude, c.latitude],
        },
        properties: {
          cafe_id: c.id,
          name: c.name,
          is_roastery: c.is_roastery ? 1 : 0,
          is_live: isLive ? 1 : 0,
          selected: c.id === selectedId ? 1 : 0,
        },
      };
    }),
  };
}

function getCityBounds(city: CityOption): ViewportBounds {
  const half = city.span / 2;
  return {
    south: city.lat - half,
    west: city.lng - half,
    north: city.lat + half,
    east: city.lng + half,
    zoom: city.zoom,
  };
}

interface AreaCafesResult {
  ok: boolean;
  cafes: Cafe[];
  communityCount: number;
  liveCount: number;
  error?: string;
}

async function requestAreaCafes(
  bounds: ViewportBounds,
  country: WorldCountryItem,
  city: CityOption,
  signal: AbortSignal
): Promise<AreaCafesResult> {
  const params = new URLSearchParams({
    south: String(bounds.south),
    west: String(bounds.west),
    north: String(bounds.north),
    east: String(bounds.east),
    city: city.nameEn,
    country: country.code,
  });

  const res = await fetch(`/api/global-cafes?${params.toString()}`, {
    signal,
  });
  const json = (await res.json()) as {
    cafes?: Cafe[];
    communityCount?: number;
    liveCount?: number;
    error?: string;
  };

  if (!res.ok) {
    return {
      ok: false,
      cafes: [],
      communityCount: 0,
      liveCount: 0,
      error: json.error,
    };
  }

  const fetched = json.cafes ?? [];
  const communityCount = json.communityCount ?? 0;
  const liveCount =
    json.liveCount ?? Math.max(0, fetched.length - communityCount);

  return {
    ok: true,
    cafes: fetched,
    communityCount,
    liveCount,
  };
}

export function CafeWorldMap({
  countries,
  initialSavedCafeIds = [],
  initialCollections = [],
  googleMapsApiKey,
  mapStyleUrl,
}: CafeWorldMapProps) {
  const useGoogleMaps = Boolean(googleMapsApiKey);
  const { openLoginModal } = useLoginModal();
  const { locale, isEn, pick } = useLocale();

  // Strict 3-step selection state: Continent -> Country -> City
  const [selectedContinent, setSelectedContinent] =
    useState<ContinentName | null>(null);
  const [selectedCountryCode, setSelectedCountryCode] = useState<string | null>(
    null
  );
  const [selectedCity, setSelectedCity] = useState<CityOption | null>(null);

  // Step 2 country search & Step 3 dynamic city loader/search
  const [countrySearch, setCountrySearch] = useState("");
  const [citySearch, setCitySearch] = useState("");
  const [citiesForCountry, setCitiesForCountry] = useState<CityOption[]>([]);
  const [totalCitiesInCountry, setTotalCitiesInCountry] = useState<number>(0);
  const [isLoadingCities, setIsLoadingCities] = useState<boolean>(false);

  const continentCounts = useMemo(() => {
    const map: Record<ContinentName, number> = {
      아시아: 0,
      유럽: 0,
      "북미·중미": 0,
      남미: 0,
      오세아니아: 0,
      "중동·아프리카": 0,
    };
    for (const c of countries) {
      map[c.continent] += 1;
    }
    return map;
  }, [countries]);

  const countriesInContinent = useMemo(() => {
    if (!selectedContinent) return [];
    const list = countries.filter((c) => c.continent === selectedContinent);
    const q = countrySearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (c) =>
        c.nameKo.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q)
    );
  }, [countries, countrySearch, selectedContinent]);

  const selectedCountry: WorldCountryItem | null = useMemo(
    () =>
      selectedCountryCode
        ? (countries.find((c) => c.code === selectedCountryCode) ?? null)
        : null,
    [countries, selectedCountryCode]
  );

  const isMapUnlocked = Boolean(
    selectedContinent && selectedCountry && selectedCity
  );

  // Live city cafes state
  const [cafes, setCafes] = useState<Cafe[]>([]);
  const [counts, setCounts] = useState<{ community: number; live: number }>({
    community: 0,
    live: 0,
  });
  const [savedCafeIds, setSavedCafeIds] = useState<Record<string, boolean>>(
    () => Object.fromEntries(initialSavedCafeIds.map((id) => [id, true]))
  );
  const [isLoadingLive, setIsLoadingLive] = useState<boolean>(false);
  const [autoRefreshOnMove, setAutoRefreshOnMove] = useState<boolean>(false);
  const [mapReady, setMapReady] = useState<boolean>(false);
  const [liveStatus, setLiveStatus] = useState<string>("");

  // In-city filters
  const [search, setSearch] = useState("");
  const [onlyRoastery, setOnlyRoastery] = useState(false);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [selectedCafeId, setSelectedCafeId] = useState<string>("");
  const [cameraTarget, setCameraTarget] = useState<CameraTarget | null>(null);

  // Add new cafe form state
  const [isAdding, setIsAdding] = useState(false);
  const [savingNewCafe, setSavingNewCafe] = useState(false);
  const [pickedCoords, setPickedCoords] = useState<{
    lat: number;
    lng: number;
  }>({ lat: 37.548, lng: 126.988 });
  const [newName, setNewName] = useState("");
  const [newCountryCode, setNewCountryCode] = useState("KR");
  const [newCity, setNewCity] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [newIsRoastery, setNewIsRoastery] = useState(true);
  const [newDesc, setNewDesc] = useState("");
  const [addError, setAddError] = useState<string | null>(null);

  // Refs for cancellation, debounce, and MapLibre
  const abortControllerRef = useRef<AbortController | null>(null);
  const cityAbortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const citySearchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const isAddingRef = useRef(isAdding);
  const autoRefreshRef = useRef(autoRefreshOnMove);
  const activeLocationRef = useRef<{
    country: WorldCountryItem | null;
    city: CityOption | null;
  }>({
    country: null,
    city: null,
  });

  useEffect(() => {
    isAddingRef.current = isAdding;
  }, [isAdding]);

  useEffect(() => {
    autoRefreshRef.current = autoRefreshOnMove;
  }, [autoRefreshOnMove]);

  useEffect(() => {
    activeLocationRef.current = {
      country: selectedCountry,
      city: selectedCity,
    };
  }, [selectedCountry, selectedCity]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      cityAbortRef.current?.abort();
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (citySearchDebounceRef.current)
        clearTimeout(citySearchDebounceRef.current);
    };
  }, []);

  const filteredCafes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cafes.filter((cafe) => {
      if (onlyRoastery && !cafe.is_roastery) return false;
      if (activeTag && !cafe.tags.includes(activeTag)) return false;
      if (
        q &&
        !cafe.name.toLowerCase().includes(q) &&
        !cafe.city.toLowerCase().includes(q) &&
        !cafe.address.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [activeTag, cafes, onlyRoastery, search]);

  const selectedCafe = useMemo(
    () =>
      filteredCafes.find((c) => c.id === selectedCafeId) ?? filteredCafes[0],
    [filteredCafes, selectedCafeId]
  );

  const filteredCafesRef = useRef(filteredCafes);
  useEffect(() => {
    filteredCafesRef.current = filteredCafes;
  }, [filteredCafes]);

  const moveCamera = useCallback(
    (lng: number, lat: number, zoom: number) => {
      if (useGoogleMaps) {
        setCameraTarget((prev) => ({
          lat,
          lng,
          zoom: Math.round(zoom),
          seq: (prev?.seq ?? 0) + 1,
        }));
      } else {
        mapRef.current?.flyTo({
          center: [lng, lat],
          zoom,
          duration: 750,
        });
      }
    },
    [useGoogleMaps]
  );

  // Fetch cities for selected country dynamically from /api/world-locations
  const fetchCitiesForCountry = useCallback(
    async (countryCode: string, query: string) => {
      cityAbortRef.current?.abort();
      const controller = new AbortController();
      cityAbortRef.current = controller;
      setIsLoadingCities(true);

      try {
        const params = new URLSearchParams({ country: countryCode, v: "2" });
        if (query.trim()) params.set("q", query.trim());

        const res = await fetch(`/api/world-locations?${params.toString()}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        const json = (await res.json()) as {
          cities?: CityOption[];
          totalCities?: number;
        };

        if (controller.signal.aborted) return;

        setCitiesForCountry(json.cities ?? []);
        setTotalCitiesInCountry(json.totalCities ?? 0);
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        setCitiesForCountry([]);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingCities(false);
        }
      }
    },
    []
  );

  // Live area cafe fetcher (invoked only after Continent -> Country -> City are all chosen)
  const fetchCafesForArea = useCallback(
    async (
      bounds: ViewportBounds,
      country: WorldCountryItem,
      city: CityOption,
      labelOverride?: string
    ) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const label = labelOverride ?? `${country.nameKo} ${city.nameKo}`;
      setIsLoadingLive(true);
      setLiveStatus(`${label} 지역의 실시간 카페를 불러오는 중...`);

      try {
        const result = await requestAreaCafes(
          bounds,
          country,
          city,
          controller.signal
        );

        if (controller.signal.aborted) return;

        if (!result.ok) {
          setLiveStatus(
            result.error ?? `${label} 카페를 불러오는 중 오류가 발생했습니다.`
          );
          return;
        }

        setCafes(result.cafes);
        setCounts({
          community: result.communityCount,
          live: result.liveCount,
        });
        setSelectedCafeId(result.cafes[0]?.id ?? "");

        if (result.cafes.length > 0) {
          setLiveStatus(
            `${label} 실시간 카페 ${result.cafes.length}곳을 불러왔습니다. (커뮤니티 DB ${result.communityCount} · 실시간 지도 ${result.liveCount})`
          );
        } else {
          setLiveStatus(
            `${label} 반경 내 카페가 적습니다. 지도를 이동한 뒤 '이 지역 카페 다시 불러오기'를 눌러 보세요.`
          );
        }
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        setLiveStatus(`${label} 실시간 카페 조회 중 네트워크 오류가 발생했습니다.`);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingLive(false);
        }
      }
    },
    []
  );

  // Reset all 3 steps back to Step 1
  function handleResetSelection() {
    abortControllerRef.current?.abort();
    cityAbortRef.current?.abort();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (citySearchDebounceRef.current)
      clearTimeout(citySearchDebounceRef.current);
    setSelectedContinent(null);
    setSelectedCountryCode(null);
    setSelectedCity(null);
    setCountrySearch("");
    setCitySearch("");
    setCitiesForCountry([]);
    setTotalCitiesInCountry(0);
    setIsLoadingCities(false);
    setCafes([]);
    setCounts({ community: 0, live: 0 });
    setSelectedCafeId("");
    setLiveStatus("");
    setIsLoadingLive(false);
    setSearch("");
    setActiveTag(null);
    setOnlyRoastery(false);
    setIsAdding(false);
  }

  // Step 1: Select Continent -> clears Country & City until chosen
  function handleSelectContinent(continent: ContinentName) {
    abortControllerRef.current?.abort();
    cityAbortRef.current?.abort();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (citySearchDebounceRef.current)
      clearTimeout(citySearchDebounceRef.current);
    setSelectedContinent(continent);
    setSelectedCountryCode(null);
    setSelectedCity(null);
    setCountrySearch("");
    setCitySearch("");
    setCitiesForCountry([]);
    setTotalCitiesInCountry(0);
    setIsLoadingCities(false);
    setCafes([]);
    setCounts({ community: 0, live: 0 });
    setSelectedCafeId("");
    setLiveStatus("");
    setIsLoadingLive(false);
    setSearch("");
    setActiveTag(null);
    setOnlyRoastery(false);
    setIsAdding(false);
  }

  // Step 2: Select Country -> fetches all cities for that country, clears City until chosen
  function handleSelectCountry(country: WorldCountryItem) {
    abortControllerRef.current?.abort();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (citySearchDebounceRef.current)
      clearTimeout(citySearchDebounceRef.current);
    setSelectedCountryCode(country.code);
    setSelectedCity(null);
    setCitySearch("");
    setCitiesForCountry([]);
    setTotalCitiesInCountry(0);
    setCafes([]);
    setCounts({ community: 0, live: 0 });
    setSelectedCafeId("");
    setLiveStatus("");
    setIsLoadingLive(false);
    setSearch("");
    setActiveTag(null);
    setOnlyRoastery(false);
    setNewCountryCode(country.code);
    setIsAdding(false);

    void fetchCitiesForCountry(country.code, "");
  }

  function handleCitySearchChange(nextValue: string) {
    setCitySearch(nextValue);
    if (!selectedCountry) return;
    if (citySearchDebounceRef.current) {
      clearTimeout(citySearchDebounceRef.current);
    }
    const code = selectedCountry.code;
    citySearchDebounceRef.current = setTimeout(() => {
      void fetchCitiesForCountry(code, nextValue);
    }, 220);
  }

  // Step 3: Select City -> unlocks map & fetches live real-time cafes immediately!
  function handleSelectCity(city: CityOption) {
    if (!selectedCountry) return;
    setSelectedCity(city);
    setSearch("");
    setActiveTag(null);
    setNewCountryCode(selectedCountry.code);
    setNewCity(city.nameEn);
    setPickedCoords({ lat: city.lat, lng: city.lng });
    setCafes([]);
    setCounts({ community: 0, live: 0 });
    setSelectedCafeId("");

    moveCamera(city.lng, city.lat, city.zoom);
    void fetchCafesForArea(getCityBounds(city), selectedCountry, city);
  }

  const handleViewportIdle = useCallback(
    (bounds: ViewportBounds) => {
      if (!autoRefreshRef.current || bounds.zoom < AUTO_REFRESH_MIN_ZOOM) {
        return;
      }
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        const { country, city } = activeLocationRef.current;
        if (!country || !city) return;
        void fetchCafesForArea(
          bounds,
          country,
          city,
          `${country.nameKo} 현재 지도 화면`
        );
      }, 650);
    },
    [fetchCafesForArea]
  );

  const handleManualGoogleFetch = useCallback(
    (bounds: ViewportBounds) => {
      const { country, city } = activeLocationRef.current;
      if (!country || !city) return;
      void fetchCafesForArea(
        bounds,
        country,
        city,
        `${country.nameKo} 현재 지도 화면`
      );
    },
    [fetchCafesForArea]
  );

  function handleManualMapLibreFetch() {
    const map = mapRef.current;
    if (!map || !selectedCountry || !selectedCity) return;
    const b = map.getBounds();
    void fetchCafesForArea(
      {
        south: b.getSouth(),
        west: b.getWest(),
        north: b.getNorth(),
        east: b.getEast(),
        zoom: map.getZoom(),
      },
      selectedCountry,
      selectedCity,
      `${selectedCountry.nameKo} 현재 지도 화면`
    );
  }

  // Initialize MapLibre WebGL fallback ONLY once all 3 steps are unlocked
  useEffect(() => {
    if (useGoogleMaps || !isMapUnlocked || !mapContainerRef.current) return;
    if (mapRef.current) return;

    const initialCity = activeLocationRef.current.city;
    if (!initialCity) return;

    maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: mapStyleUrl,
      center: [initialCity.lng, initialCity.lat],
      zoom: initialCity.zoom,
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

    map.on("load", () => {
      map.addSource("city-cafes", {
        type: "geojson",
        data: buildCafesGeoJson(filteredCafesRef.current, undefined),
        cluster: true,
        clusterMaxZoom: 14,
        clusterRadius: 44,
      });

      map.addLayer({
        id: "cafe-clusters",
        type: "circle",
        source: "city-cafes",
        filter: ["has", "point_count"],
        paint: {
          "circle-color": [
            "step",
            ["get", "point_count"],
            "#c26d2d",
            20,
            "#8c4314",
            80,
            "#4a2c1d",
          ],
          "circle-radius": [
            "step",
            ["get", "point_count"],
            15,
            20,
            20,
            80,
            24,
          ],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
        },
      });

      map.addLayer({
        id: "cafe-cluster-count",
        type: "symbol",
        source: "city-cafes",
        filter: ["has", "point_count"],
        layout: {
          "text-field": ["get", "point_count_abbreviated"],
          "text-font": ["Noto Sans Bold"],
          "text-size": 12,
          "text-allow-overlap": true,
        },
        paint: {
          "text-color": "#ffffff",
        },
      });

      map.addLayer({
        id: "cafe-points",
        type: "circle",
        source: "city-cafes",
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-radius": [
            "case",
            ["==", ["get", "selected"], 1],
            11,
            ["==", ["get", "is_live"], 1],
            7,
            8.5,
          ],
          "circle-color": [
            "case",
            ["==", ["get", "is_live"], 1],
            "#0f766e",
            ["==", ["get", "is_roastery"], 1],
            "#4a2c1d",
            "#b85d19",
          ],
          "circle-stroke-width": [
            "case",
            ["==", ["get", "selected"], 1],
            3,
            2,
          ],
          "circle-stroke-color": [
            "case",
            ["==", ["get", "selected"], 1],
            "#fbbf24",
            "#ffffff",
          ],
        },
      });

      map.on("click", "cafe-clusters", async (e) => {
        const feature = e.features?.[0];
        if (!feature) return;
        const clusterId = feature.properties?.cluster_id as number | undefined;
        const source = map.getSource("city-cafes") as
          | maplibregl.GeoJSONSource
          | undefined;
        if (clusterId === undefined || !source) return;
        try {
          const zoom = await source.getClusterExpansionZoom(clusterId);
          if (feature.geometry.type === "Point") {
            const [lng, lat] = feature.geometry.coordinates;
            map.easeTo({
              center: [lng, lat],
              zoom: Math.min(zoom + 1, 16),
              duration: 500,
            });
          }
        } catch {
          // ignore
        }
      });

      map.on("click", "cafe-points", (e) => {
        const feature = e.features?.[0];
        const cafeId = String(feature?.properties?.cafe_id ?? "");
        if (!cafeId) return;
        setSelectedCafeId(cafeId);
        if (feature?.geometry.type === "Point") {
          const [lng, lat] = feature.geometry.coordinates;
          map.flyTo({
            center: [lng, lat],
            zoom: Math.max(map.getZoom(), 14.5),
            duration: 550,
          });
        }
      });

      for (const layerId of ["cafe-clusters", "cafe-points"]) {
        map.on("mouseenter", layerId, () => {
          map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", layerId, () => {
          map.getCanvas().style.cursor = "";
        });
      }

      setMapReady(true);
    });

    map.on("click", (evt: maplibregl.MapMouseEvent) => {
      if (isAddingRef.current) {
        setPickedCoords({
          lat: Number(evt.lngLat.lat.toFixed(5)),
          lng: Number(evt.lngLat.lng.toFixed(5)),
        });
      }
    });

    map.on("moveend", () => {
      const b = map.getBounds();
      handleViewportIdle({
        south: b.getSouth(),
        west: b.getWest(),
        north: b.getNorth(),
        east: b.getEast(),
        zoom: map.getZoom(),
      });
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, [handleViewportIdle, isMapUnlocked, mapStyleUrl, useGoogleMaps]);

  // Sync MapLibre GeoJSON source when filtered cafes or selection changes
  useEffect(() => {
    if (useGoogleMaps || !mapReady || !isMapUnlocked) return;
    const map = mapRef.current;
    if (!map) return;
    const source = map.getSource("city-cafes") as
      | maplibregl.GeoJSONSource
      | undefined;
    if (!source) return;
    source.setData(buildCafesGeoJson(filteredCafes, selectedCafe?.id));
  }, [filteredCafes, isMapUnlocked, mapReady, selectedCafe, useGoogleMaps]);

  const flyToCafe = useCallback(
    (cafe: Cafe) => {
      setSelectedCafeId(cafe.id);
      moveCamera(cafe.longitude, cafe.latitude, 15);
    },
    [moveCamera]
  );

  // Handle Google Places (New) autocomplete selection or native Google POI click
  function handleSelectGooglePlace(place: PickedPlaceResult) {
    moveCamera(place.lng, place.lat, 16);
    setPickedCoords({ lat: place.lat, lng: place.lng });

    if (isAdding) {
      setNewName(place.name);
      setNewAddress(place.address);
      setNewCity(place.city);
      setNewCountryCode(place.countryCode);
      return;
    }

    const existing = cafes.find(
      (c) =>
        c.id === `gplace-${place.placeId}` ||
        (c.name.toLowerCase() === place.name.toLowerCase() &&
          Math.abs(c.latitude - place.lat) < 0.002 &&
          Math.abs(c.longitude - place.lng) < 0.002)
    );

    if (existing) {
      setSelectedCafeId(existing.id);
      setLiveStatus(`"${existing.name}" 카페 정보를 불러왔습니다.`);
      return;
    }

    const isRoastery = /roast|로스터/i.test(place.name);
    const onDemandCafe: Cafe = {
      id: `gplace-${place.placeId}`,
      name: place.name,
      country_code: place.countryCode,
      city: place.city,
      address: place.address,
      latitude: place.lat,
      longitude: place.lng,
      is_roastery: isRoastery,
      tags: isRoastery
        ? ["GooglePlaces", "로스터리", "스페셜티"]
        : ["GooglePlaces", "스페셜티"],
      description:
        "Google Places에서 불러온 카페입니다. 북마크나 방문 리뷰를 남기면 커뮤니티 DB에 자동 저장됩니다.",
      website_url: place.websiteUrl,
      instagram_handle: null,
      cover_photo_url: null,
      avg_rating: place.rating,
      review_count: place.reviewCount,
    };

    setCafes((prev) => [
      onDemandCafe,
      ...prev.filter((c) => c.id !== onDemandCafe.id),
    ]);
    setCounts((prev) => ({ ...prev, live: prev.live + 1 }));
    setSelectedCafeId(onDemandCafe.id);
    setLiveStatus(
      `"${place.name}" 선택됨 — 북마크나 방문 리뷰를 남기면 Supabase DB에 온디맨드 저장됩니다.`
    );
  }

  async function handleAddCafe(e: React.FormEvent) {
    e.preventDefault();
    setAddError(null);

    const parsed = createCafeSchema.safeParse({
      name: newName,
      country_code: newCountryCode.toUpperCase(),
      city: newCity,
      address: newAddress,
      latitude: pickedCoords.lat,
      longitude: pickedCoords.lng,
      is_roastery: newIsRoastery,
      tags: newIsRoastery ? ["스페셜티", "로스터리"] : ["스페셜티"],
      description: newDesc,
    });

    if (!parsed.success) {
      setAddError(parsed.error.issues[0]?.message ?? "입력값을 확인해 주세요.");
      return;
    }

    setSavingNewCafe(true);
    const res = await saveCafeToCommunityAction({
      name: parsed.data.name,
      country_code: parsed.data.country_code,
      city: parsed.data.city,
      address: parsed.data.address,
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      is_roastery: parsed.data.is_roastery,
      tags: parsed.data.tags,
      description: parsed.data.description,
    });
    setSavingNewCafe(false);

    if (res.requiresAuth) {
      openLoginModal();
      return;
    }

    if (!res.ok) {
      setAddError(res.error ?? "카페 등록에 실패했습니다.");
      return;
    }

    const created: Cafe = res.data ?? {
      id: `cafe-local-${cafes.length + 1}`,
      name: parsed.data.name,
      country_code: parsed.data.country_code,
      city: parsed.data.city,
      address: parsed.data.address,
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      is_roastery: parsed.data.is_roastery,
      tags: parsed.data.tags,
      description: parsed.data.description,
      website_url: null,
      instagram_handle: null,
      cover_photo_url: null,
      avg_rating: 0,
      review_count: 0,
    };

    setCafes((prev) => [created, ...prev]);
    setCounts((prev) => ({ ...prev, community: prev.community + 1 }));
    setSelectedCafeId(created.id);
    setNewName("");
    setNewAddress("");
    setNewDesc("");
    setIsAdding(false);
    flyToCafe(created);
  }

  function handleCafePersisted(oldId: string, persisted: Cafe) {
    setCafes((prev) => {
      const exists = prev.some((c) => c.id === persisted.id || c.id === oldId);
      if (exists) {
        return prev.map((c) =>
          c.id === oldId || c.id === persisted.id ? persisted : c
        );
      }
      return [persisted, ...prev];
    });
    setCounts((prev) => ({
      community: prev.community + 1,
      live: Math.max(0, prev.live - 1),
    }));
    setSelectedCafeId(persisted.id);
  }

  function handleReviewAdded(cafeId: string, newRating: number) {
    setCafes((prev) =>
      prev.map((c) => {
        if (c.id !== cafeId) return c;
        const nextCount = c.review_count + 1;
        const nextAvg =
          (c.avg_rating * c.review_count + newRating) / nextCount;
        return {
          ...c,
          review_count: nextCount,
          avg_rating: Number(nextAvg.toFixed(2)),
        };
      })
    );
  }

  const currentStep = !selectedContinent
    ? 1
    : !selectedCountry
      ? 2
      : !selectedCity
        ? 3
        : 4;

  return (
    <div className="w-full px-4 py-6 sm:px-6 lg:px-8 space-y-5">
      {/* Header Banner — Espresso / Caramel Theme */}
      <div className="flex flex-col gap-4 rounded-3xl border border-caramel/25 bg-gradient-to-r from-[#3a2216] to-[#68371c] p-5 sm:p-6 text-amber-50 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-semibold text-amber-100">
              <MapPin className="h-3.5 w-3.5" />
              {selectedContinent
                ? isEn
                  ? CONTINENT_I18N[selectedContinent].en
                  : CONTINENT_I18N[selectedContinent].ko
                : pick("대륙 미선택", "Select Continent")}
              <ChevronRight className="h-3 w-3 opacity-70" />
              {selectedCountry ? (
                <span className="inline-flex items-center gap-1.5">
                  <CountryFlag
                    code={selectedCountry.code}
                    name={isEn ? selectedCountry.nameEn : selectedCountry.nameKo}
                    size="xs"
                  />
                  <span>
                    {isEn ? selectedCountry.nameEn : selectedCountry.nameKo}
                  </span>
                </span>
              ) : (
                pick("국가 미선택", "Select Country")
              )}
              <ChevronRight className="h-3 w-3 opacity-70" />
              {selectedCity
                ? isEn
                  ? selectedCity.nameEn
                  : selectedCity.nameKo
                : pick("도시 미선택", "Select City")}
            </span>
            <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
              {pick(
                `전 세계 ${countries.length}개국 지원`,
                `${countries.length} Countries & Regions`
              )}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">
            {pick("전 세계 실시간 카페 지도", "Live Global Cafe Map")}
          </h1>
          <p className="text-xs text-amber-100/85">
            {pick(
              "대륙 → 전 세계 모든 국가 → 도시를 순서대로 선택하면 선택한 도시의 실제 카페를 실시간으로 지도에서 탐색할 수 있습니다.",
              "Choose Continent → Country → City in order to explore live specialty cafes on satellite Google Maps."
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedContinent && (
            <button
              type="button"
              onClick={handleResetSelection}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-amber-100 transition hover:bg-white/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {pick("선택 초기화", "Reset")}
            </button>
          )}

          {isMapUnlocked && (
            <>
              <button
                type="button"
                onClick={() => setAutoRefreshOnMove((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                  autoRefreshOnMove
                    ? "bg-emerald-500/25 text-emerald-100 border border-emerald-300/40"
                    : "bg-white/10 text-amber-100/80 border border-white/20"
                }`}
              >
                <Radar className="h-3.5 w-3.5" />
                {pick("이동 시 자동 갱신", "Auto Refresh")}{" "}
                {autoRefreshOnMove ? "ON" : "OFF"}
              </button>

              <button
                type="button"
                onClick={() => setIsAdding((v) => !v)}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-amber-400 px-4 py-2 text-xs font-bold text-[#2b170c] shadow-sm transition hover:bg-amber-300"
              >
                {isAdding ? (
                  <X className="h-4 w-4" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                {isAdding
                  ? pick("핀 등록 닫기", "Close Form")
                  : pick("새 카페 핀 등록", "Add Cafe Pin")}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Strict 3-Step Selector Card: 1. Continent -> 2. Country (All ~245) -> 3. City (Dynamic All Cities) */}
      <div className="rounded-3xl border border-border-subtle bg-surface p-4 sm:p-5 shadow-xs space-y-4">
        {/* STEP 1: Continent */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                  selectedContinent
                    ? "bg-emerald-600 text-white"
                    : "bg-espresso text-amber-50"
                }`}
              >
                {selectedContinent ? <Check className="h-3 w-3" /> : "1"}
              </span>
              <h2 className="text-xs font-bold text-espresso flex items-center gap-1.5">
                <Globe2 className="h-3.5 w-3.5 text-caramel" />
                {pick(
                  `1단계 · 대륙 선택 (총 ${countries.length}개국)`,
                  `Step 1 · Select Continent (${countries.length} countries)`
                )}
              </h2>
            </div>
            {selectedContinent && (
              <span className="text-[11px] font-semibold text-emerald-700">
                {pick(
                  `선택됨: ${selectedContinent} (${continentCounts[selectedContinent]}개국)`,
                  `Selected: ${CONTINENT_I18N[selectedContinent].en} (${continentCounts[selectedContinent]} countries)`
                )}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {CONTINENTS.map((cont) => {
              const active = selectedContinent === cont.name;
              const countryCount = continentCounts[cont.name];
              return (
                <button
                  key={cont.name}
                  type="button"
                  onClick={() => handleSelectContinent(cont.name)}
                  className={`flex flex-col items-start rounded-2xl border px-3.5 py-2.5 text-left transition ${
                    active
                      ? "border-espresso bg-espresso text-amber-50 shadow-sm"
                      : "border-border-subtle bg-background text-espresso hover:border-caramel/60 hover:bg-caramel/5"
                  }`}
                >
                  <div className="flex w-full items-center justify-between text-xs font-bold">
                    <span>
                      {isEn
                        ? CONTINENT_I18N[cont.name].en
                        : CONTINENT_I18N[cont.name].ko}
                    </span>
                    <span
                      className={`text-[10px] font-semibold ${
                        active ? "text-amber-300" : "text-[#8a7c71]"
                      }`}
                    >
                      {countryCount}
                      {pick("개국", "")}
                    </span>
                  </div>
                  <span
                    className={`mt-0.5 truncate w-full text-[10px] ${
                      active ? "text-amber-100/80" : "text-[#8a7c71]"
                    }`}
                  >
                    {isEn
                      ? CONTINENT_I18N[cont.name].subtitleEn
                      : CONTINENT_I18N[cont.name].subtitleKo}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-border-subtle/70" />

        {/* STEP 2: Country (All Countries in Chosen Continent + Instant Search) */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                  selectedCountry
                    ? "bg-emerald-600 text-white"
                    : selectedContinent
                      ? "bg-espresso text-amber-50"
                      : "bg-surface-muted text-[#9c8e83]"
                }`}
              >
                {selectedCountry ? <Check className="h-3 w-3" /> : "2"}
              </span>
              <h2
                className={`text-xs font-bold flex items-center gap-1 ${
                  selectedContinent ? "text-espresso" : "text-[#9c8e83]"
                }`}
              >
                <span>{pick("2단계 · 국가 선택", "Step 2 · Select Country")}</span>
                {selectedContinent && (
                  <span className="font-normal text-[#7c6d63]">
                    (
                    {pick(
                      `${selectedContinent} 전체 ${continentCounts[selectedContinent]}개국`,
                      `All ${continentCounts[selectedContinent]} in ${CONTINENT_I18N[selectedContinent].en}`
                    )}
                    )
                  </span>
                )}
              </h2>
            </div>

            {selectedContinent && (
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a7c71]" />
                <input
                  type="text"
                  value={countrySearch}
                  onChange={(e) => setCountrySearch(e.target.value)}
                  placeholder={pick(
                    `${selectedContinent} 국가 검색 (한글/영문)...`,
                    `Search countries in ${CONTINENT_I18N[selectedContinent].en}...`
                  )}
                  className="w-full rounded-full border border-border-subtle bg-background py-1.5 pl-8 pr-7 text-xs outline-none focus:border-caramel"
                />
                {countrySearch && (
                  <button
                    type="button"
                    onClick={() => setCountrySearch("")}
                    aria-label={pick("국가 검색어 지우기", "Clear country search")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8a7c71] hover:text-espresso"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          {!selectedContinent ? (
            <div className="rounded-2xl border border-dashed border-border-subtle bg-surface-muted/40 px-4 py-3 text-xs text-[#8a7c71]">
              {pick(
                "먼저 1단계에서 탐색할 대륙을 선택해 주세요.",
                "Select a continent in Step 1 first."
              )}
            </div>
          ) : countriesInContinent.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border-subtle bg-surface-muted/40 px-4 py-3 text-xs text-[#8a7c71]">
              {pick(
                `"${countrySearch}"에 해당하는 국가를 찾지 못했습니다.`,
                `No countries found matching "${countrySearch}".`
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5 max-h-48 overflow-y-auto pr-1">
              {countriesInContinent.map((country) => {
                const active = country.code === selectedCountryCode;
                return (
                  <button
                    key={country.code}
                    type="button"
                    onClick={() => handleSelectCountry(country)}
                    className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-espresso text-amber-50 shadow-xs"
                        : "border border-border-subtle bg-background text-espresso hover:border-caramel/50 hover:bg-caramel/5"
                    }`}
                  >
                    <CountryFlag
                      code={country.code}
                      name={isEn ? country.nameEn : country.nameKo}
                      size="sm"
                    />
                    <span>{isEn ? country.nameEn : country.nameKo}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="border-t border-border-subtle/70" />

        {/* STEP 3: City (Dynamically Loaded All Cities for Selected Country + Search) */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                  selectedCity
                    ? "bg-emerald-600 text-white"
                    : selectedCountry
                      ? "bg-caramel text-white"
                      : "bg-surface-muted text-[#9c8e83]"
                }`}
              >
                {selectedCity ? <Check className="h-3 w-3" /> : "3"}
              </span>
              <h2
                className={`text-xs font-bold flex items-center gap-1 ${
                  selectedCountry ? "text-espresso" : "text-[#9c8e83]"
                }`}
              >
                <span>{pick("3단계 · 도시 선택", "Step 3 · Select City")}</span>
                {selectedCountry && (
                  <span className="inline-flex items-center gap-1.5 font-normal text-[#7c6d63]">
                    <span>(</span>
                    <CountryFlag
                      code={selectedCountry.code}
                      name={isEn ? selectedCountry.nameEn : selectedCountry.nameKo}
                      size="xs"
                    />
                    <span>
                      {isEn ? selectedCountry.nameEn : selectedCountry.nameKo}
                      {totalCitiesInCountry > 0
                        ? pick(
                            ` · 총 ${totalCitiesInCountry.toLocaleString()}개 도시`,
                            ` · ${totalCitiesInCountry.toLocaleString()} cities`
                          )
                        : ""}
                      )
                    </span>
                  </span>
                )}
              </h2>
            </div>

            {selectedCountry && (
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a7c71]" />
                <input
                  type="text"
                  value={citySearch}
                  onChange={(e) => handleCitySearchChange(e.target.value)}
                  placeholder={pick(
                    `${selectedCountry.nameKo} 도시 검색...`,
                    `Search cities in ${selectedCountry.nameEn}...`
                  )}
                  className="w-full rounded-full border border-border-subtle bg-background py-1.5 pl-8 pr-7 text-xs outline-none focus:border-caramel"
                />
                {citySearch && (
                  <button
                    type="button"
                    onClick={() => handleCitySearchChange("")}
                    aria-label={pick("도시 검색어 지우기", "Clear city search")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8a7c71] hover:text-espresso"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          {!selectedCountry ? (
            <div className="rounded-2xl border border-dashed border-border-subtle bg-surface-muted/40 px-4 py-3 text-xs text-[#8a7c71]">
              {selectedContinent
                ? pick(
                    "2단계에서 국가를 선택하면 해당 국가의 도시 목록이 불러와집니다.",
                    "Select a country in Step 2 to load its cities."
                  )
                : pick(
                    "1단계(대륙)와 2단계(국가)를 순서대로 선택해 주세요.",
                    "Choose Step 1 (Continent) and Step 2 (Country) first."
                  )}
            </div>
          ) : isLoadingCities ? (
            <div className="flex items-center gap-2 rounded-2xl border border-border-subtle bg-surface-muted/40 px-4 py-3 text-xs text-[#7c6d63]">
              <Loader2 className="h-4 w-4 animate-spin text-caramel" />
              <CountryFlag
                code={selectedCountry.code}
                name={isEn ? selectedCountry.nameEn : selectedCountry.nameKo}
                size="xs"
              />
              <span>
                {pick(
                  `${selectedCountry.nameKo}의 도시 목록을 불러오는 중...`,
                  `Loading cities in ${selectedCountry.nameEn}...`
                )}
              </span>
            </div>
          ) : citiesForCountry.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border-subtle bg-surface-muted/40 px-4 py-3 text-xs text-[#8a7c71]">
              {pick(
                `"${citySearch}"에 해당하는 도시를 찾지 못했습니다. 영문 도시명으로도 검색해 보세요.`,
                `No cities found matching "${citySearch}".`
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5 max-h-48 overflow-y-auto pr-1">
                {citiesForCountry.map((city, idx) => {
                  const active = city.id === selectedCity?.id;
                  return (
                    <button
                      key={`${city.id}-${idx}`}
                      type="button"
                      onClick={() => handleSelectCity(city)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "bg-caramel text-white shadow-xs"
                          : city.isMajor
                            ? "border border-caramel/35 bg-caramel/8 text-espresso hover:bg-caramel/15"
                            : "border border-border-subtle bg-surface-muted/60 text-espresso hover:border-caramel/60 hover:bg-caramel/10"
                      }`}
                    >
                      <MapPin className="h-3 w-3" />
                      <span>{isEn ? city.nameEn : city.nameKo}</span>
                    </button>
                  );
                })}
              </div>
              {!citySearch && totalCitiesInCountry > citiesForCountry.length && (
                <p className="text-[11px] text-[#8a7c71]">
                  {pick(
                    `주요 도시 ${citiesForCountry.length}곳을 먼저 표시했습니다. 전체 ${totalCitiesInCountry.toLocaleString()}개 도시 중 다른 지역은 위 검색창에서 바로 찾을 수 있습니다.`,
                    `Showing ${citiesForCountry.length} major cities first. Use the search box above to find any of the ${totalCitiesInCountry.toLocaleString()} cities.`
                  )}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Gated Placeholder until all 3 steps (Continent -> Country -> City) are chosen */}
      {!isMapUnlocked || !selectedCountry || !selectedCity ? (
        <div className="rounded-3xl border border-dashed border-caramel/35 bg-gradient-to-b from-surface to-surface-muted/50 px-6 py-14 text-center shadow-xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-espresso text-amber-300 shadow-sm">
            <Compass className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-base font-bold text-espresso">
            {currentStep === 1 &&
              pick(
                "1단계: 먼저 대륙을 선택해 주세요",
                "Step 1: Choose a continent first"
              )}
            {currentStep === 2 &&
              pick(
                `2단계: ${selectedContinent}의 ${continentCounts[selectedContinent!]}개국 중 국가를 선택해 주세요`,
                `Step 2: Pick a country in ${CONTINENT_I18N[selectedContinent!].en} (${continentCounts[selectedContinent!]})`
              )}
            {currentStep === 3 && selectedCountry && (
              <span className="inline-flex items-center justify-center gap-1.5">
                <span>{pick("3단계:", "Step 3:")}</span>
                <CountryFlag
                  code={selectedCountry.code}
                  name={isEn ? selectedCountry.nameEn : selectedCountry.nameKo}
                  size="md"
                />
                <span>
                  {pick(
                    `${selectedCountry.nameKo}의 도시를 선택하면 실시간 지도가 열립니다`,
                    `Select a city in ${selectedCountry.nameEn} to open the live map`
                  )}
                </span>
              </span>
            )}
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-xs text-[#7c6d63]">
            {pick(
              "대륙 · 국가 · 도시를 모두 선택해야 불필요한 전 세계 로딩 없이 해당 도시의 실제 카페를 실시간으로 빠르게 조회해 지도에서 보여드립니다.",
              "Select Continent → Country → City to load real-time local cafes for that city cleanly and fast."
            )}
          </p>

          {/* 3-Step Visual Progress Chips */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-semibold ${
                selectedContinent
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-espresso text-amber-50"
              }`}
            >
              {selectedContinent ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <span>1</span>
              )}
              {selectedContinent ? `대륙: ${selectedContinent}` : "대륙 선택"}
            </span>
            <ChevronRight className="h-4 w-4 text-[#a39488]" />
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-semibold ${
                selectedCountry
                  ? "bg-emerald-100 text-emerald-800"
                  : currentStep === 2
                    ? "bg-espresso text-amber-50"
                    : "bg-surface-muted text-[#8a7c71]"
              }`}
            >
              {selectedCountry ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <span>2</span>
              )}
              {selectedCountry ? (
                <span className="inline-flex items-center gap-1.5">
                  <span>국가:</span>
                  <CountryFlag
                    code={selectedCountry.code}
                    name={selectedCountry.nameKo}
                    size="xs"
                  />
                  <span>{selectedCountry.nameKo}</span>
                </span>
              ) : (
                "국가 선택"
              )}
            </span>
            <ChevronRight className="h-4 w-4 text-[#a39488]" />
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-semibold ${
                currentStep === 3
                  ? "bg-caramel text-white"
                  : "bg-surface-muted text-[#8a7c71]"
              }`}
            >
              <span>3</span>
              도시 선택 → 실시간 지도 열기
            </span>
          </div>
        </div>
      ) : (
        <>
          {/* Live Fetch Status Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs text-teal-950">
            <span className="inline-flex items-center gap-2">
              {isLoadingLive ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-teal-700" />
              ) : (
                <Radar className="h-4 w-4 shrink-0 text-teal-700" />
              )}
              <span>{liveStatus}</span>
            </span>
            <button
              type="button"
              disabled={isLoadingLive}
              onClick={() =>
                void fetchCafesForArea(
                  getCityBounds(selectedCity),
                  selectedCountry,
                  selectedCity
                )
              }
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-teal-200 bg-white px-3 py-1 text-[11px] font-semibold text-teal-900 hover:bg-teal-100 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3 w-3 ${isLoadingLive ? "animate-spin" : ""}`}
              />
              {pick(
                `${selectedCity.nameKo} 다시 불러오기`,
                `Reload ${selectedCity.nameEn}`
              )}
            </button>
          </div>

          {/* In-City Tag Filters */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setOnlyRoastery((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                onlyRoastery
                  ? "bg-espresso text-amber-50"
                  : "border border-border-subtle bg-surface text-[#5f5248] hover:bg-surface-muted"
              }`}
            >
              <Store className="h-3.5 w-3.5" />
              {pick("로스터리만", "Roasteries Only")}
            </button>
            {CAFE_FILTER_TAGS.slice(0, 5).map((tag) => {
              const active = activeTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setActiveTag(active ? null : tag)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-caramel text-white"
                      : "border border-border-subtle bg-surface text-[#5f5248] hover:bg-surface-muted"
                  }`}
                >
                  #{translateCafeTag(tag, locale)}
                </button>
              );
            })}
          </div>

          {/* Add Cafe Inline Form */}
          {isAdding && (
            <form
              onSubmit={handleAddCafe}
              className="rounded-3xl border border-caramel/30 bg-surface p-5 shadow-sm space-y-4"
            >
              <div>
                <h2 className="flex items-center gap-1.5 text-sm font-bold text-espresso">
                  <span>{pick("새 카페 핀 등록", "Add New Cafe Pin")}</span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#7c6d63]">
                    (
                    <CountryFlag
                      code={selectedCountry.code}
                      name={isEn ? selectedCountry.nameEn : selectedCountry.nameKo}
                      size="xs"
                    />
                    {isEn ? selectedCity.nameEn : selectedCity.nameKo})
                  </span>
                </h2>
                <p className="text-xs text-[#7c6d63]">
                  {useGoogleMaps
                    ? pick(
                        "지도 위 Google Places 검색창에서 카페를 선택하거나 지도를 클릭하면 정보가 자동으로 채워집니다.",
                        "Pick a cafe from Google Places search or click the map to autofill coordinates."
                      )
                    : pick(
                        "아래 지도를 클릭하면 위도/경도가 자동으로 채워집니다.",
                        "Click the map below to set latitude & longitude."
                      )}{" "}
                  ({pick("현재", "Coords")}:{" "}
                  <span className="font-mono font-semibold text-caramel">
                    {pickedCoords.lat}, {pickedCoords.lng}
                  </span>
                  )
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="카페 / 로스터리 이름 *"
                  className="rounded-xl border border-border-subtle bg-background px-3 py-2 text-xs outline-none focus:border-caramel"
                />
                <input
                  type="text"
                  required
                  maxLength={2}
                  value={newCountryCode}
                  onChange={(e) =>
                    setNewCountryCode(e.target.value.toUpperCase())
                  }
                  placeholder="국가코드 (KR, JP, AU...)"
                  className="rounded-xl border border-border-subtle bg-background px-3 py-2 text-xs uppercase outline-none focus:border-caramel"
                />
                <input
                  type="text"
                  required
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value)}
                  placeholder="도시명 (Seoul, Tokyo...)"
                  className="rounded-xl border border-border-subtle bg-background px-3 py-2 text-xs outline-none focus:border-caramel"
                />
                <input
                  type="text"
                  required
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  placeholder="상세 주소 *"
                  className="rounded-xl border border-border-subtle bg-background px-3 py-2 text-xs outline-none focus:border-caramel"
                />
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="추천 메뉴나 카페 특징을 짧게 남겨주세요"
                  className="flex-1 rounded-xl border border-border-subtle bg-background px-3 py-2 text-xs outline-none focus:border-caramel"
                />
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-espresso">
                  <input
                    type="checkbox"
                    checked={newIsRoastery}
                    onChange={(e) => setNewIsRoastery(e.target.checked)}
                    className="accent-caramel"
                  />
                  자체 로스터리 운영
                </label>
                <button
                  type="submit"
                  disabled={savingNewCafe}
                  className="rounded-xl bg-espresso px-5 py-2 text-xs font-semibold text-amber-50 hover:bg-espresso/90 disabled:opacity-60"
                >
                  {savingNewCafe ? "저장 중..." : "지도에 핀 추가"}
                </button>
              </div>
              {addError && <p className="text-xs text-red-600">{addError}</p>}
            </form>
          )}

          {/* Split Map + City Cafe Directory */}
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Interactive City Cafe Canvas */}
            <div className="lg:col-span-8 overflow-hidden rounded-3xl border border-border-subtle bg-surface shadow-xs relative">
              {googleMapsApiKey ? (
                <GoogleCafeMapCanvas
                  apiKey={googleMapsApiKey}
                  cafes={filteredCafes}
                  selectedCafeId={selectedCafe?.id}
                  defaultCenter={{
                    lat: selectedCity.lat,
                    lng: selectedCity.lng,
                  }}
                  defaultZoom={selectedCity.zoom}
                  cameraTarget={cameraTarget}
                  isAdding={isAdding}
                  isLoadingLive={isLoadingLive}
                  pickedCoords={pickedCoords}
                  onSelectCafe={flyToCafe}
                  onPickCoords={setPickedCoords}
                  onSelectPlace={handleSelectGooglePlace}
                  onViewportIdle={handleViewportIdle}
                  onManualFetchBounds={handleManualGoogleFetch}
                />
              ) : (
                <>
                  <div
                    ref={mapContainerRef}
                    className="h-[460px] lg:h-[580px] w-full"
                  />
                  <div className="absolute left-3 right-3 top-3 z-10 flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[200px] max-w-sm">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7c6d63]" />
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={`${selectedCity.nameKo} 내 카페 검색...`}
                        className="w-full rounded-full border border-border-subtle bg-surface/95 py-2.5 pl-10 pr-8 text-xs font-medium text-espresso shadow-md backdrop-blur-sm outline-none focus:border-caramel"
                      />
                      {search && (
                        <button
                          type="button"
                          onClick={() => setSearch("")}
                          aria-label="검색어 지우기"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#7c6d63] hover:text-espresso"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={handleManualMapLibreFetch}
                      disabled={isLoadingLive}
                      className="inline-flex items-center gap-1.5 rounded-full bg-espresso px-3.5 py-2.5 text-xs font-semibold text-amber-50 shadow-md transition hover:bg-espresso/90 disabled:opacity-60"
                    >
                      {isLoadingLive ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Radar className="h-3.5 w-3.5 text-amber-300" />
                      )}
                      이 지역 카페 다시 불러오기
                    </button>
                  </div>
                </>
              )}

              {/* Legend */}
              <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-2 rounded-full bg-surface/92 px-3 py-1.5 text-[11px] font-medium text-espresso shadow-xs backdrop-blur-sm">
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#8c4314] text-[9px] font-bold text-white">
                  99
                </span>
                {pick("클러스터", "Cluster")}
                <span className="ml-1 inline-flex h-3 w-3 rounded-full bg-espresso" />
                {pick("로스터리", "Roastery")}
                <span className="ml-1 inline-flex h-3 w-3 rounded-full bg-caramel" />
                {pick("커뮤니티", "Community")} ({counts.community})
                <span className="ml-1 inline-flex h-3 w-3 rounded-full bg-teal-700" />
                {pick("실시간", "Live")} ({counts.live})
              </div>
            </div>

            {/* Selected Cafe Detail & City Cafe List */}
            <div className="lg:col-span-4 flex flex-col gap-4">
              {selectedCafe ? (
                <CafeDetailPanel
                  key={selectedCafe.id}
                  cafe={selectedCafe}
                  initialBookmarked={Boolean(savedCafeIds[selectedCafe.id])}
                  collections={initialCollections}
                  onBookmarkChanged={(cafeId, saved) =>
                    setSavedCafeIds((prev) => ({ ...prev, [cafeId]: saved }))
                  }
                  onCafePersisted={handleCafePersisted}
                  onReviewAdded={handleReviewAdded}
                />
              ) : (
                <div className="rounded-3xl border border-border-subtle bg-surface p-6 text-center text-xs text-[#7c6d63]">
                  {isLoadingLive ? (
                    <span className="inline-flex items-center justify-center gap-1.5">
                      <CountryFlag
                        code={selectedCountry.code}
                        name={isEn ? selectedCountry.nameEn : selectedCountry.nameKo}
                        size="xs"
                      />
                      <span>
                        {pick(
                          `${selectedCity.nameKo}의 실시간 카페를 불러오는 중...`,
                          `Loading live cafes in ${selectedCity.nameEn}...`
                        )}
                      </span>
                    </span>
                  ) : (
                    pick(
                      "조건에 맞는 카페가 없습니다. 다른 도시를 선택하거나 필터를 초기화해 보세요.",
                      "No cafes matched. Try another city or reset filters."
                    )
                  )}
                </div>
              )}

              {/* City Cafe List */}
              <div className="rounded-3xl border border-border-subtle bg-surface p-4 shadow-xs">
                <h3 className="mb-2.5 flex items-center justify-between text-xs font-bold text-[#6e6056]">
                  <span className="inline-flex items-center gap-1.5">
                    <CountryFlag
                      code={selectedCountry.code}
                      name={isEn ? selectedCountry.nameEn : selectedCountry.nameKo}
                      size="xs"
                    />
                    <span>
                      {pick(
                        `${selectedCity.nameKo} 카페 목록 (${filteredCafes.length.toLocaleString()})`,
                        `${selectedCity.nameEn} Cafes (${filteredCafes.length.toLocaleString()})`
                      )}
                    </span>
                  </span>
                  {isLoadingLive && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-caramel" />
                  )}
                </h3>
                <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                  {filteredCafes.slice(0, 150).map((cafe) => {
                    const active = cafe.id === selectedCafe?.id;
                    const isLive =
                      cafe.id.startsWith("osm-") ||
                      cafe.id.startsWith("gplace-");
                    return (
                      <button
                        key={cafe.id}
                        type="button"
                        onClick={() => flyToCafe(cafe)}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs transition ${
                          active
                            ? "bg-espresso text-amber-50"
                            : "hover:bg-surface-muted text-espresso"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="truncate font-semibold">
                            {cafe.name}
                          </div>
                          <div
                            className={`flex items-center gap-1.5 truncate text-[11px] ${
                              active ? "text-amber-200/85" : "text-[#8a7c71]"
                            }`}
                          >
                            <CountryFlag code={cafe.country_code} size="xs" />
                            <span className="truncate">
                              {cafe.city}
                              {cafe.is_roastery
                                ? pick(" · 로스터리", " · Roastery")
                                : ""}
                            </span>
                          </div>
                        </div>
                        {cafe.avg_rating > 0 ? (
                          <span
                            className={`ml-2 shrink-0 text-[11px] font-bold ${
                              active ? "text-amber-300" : "text-caramel"
                            }`}
                          >
                            ★ {cafe.avg_rating.toFixed(1)}
                          </span>
                        ) : isLive ? (
                          <span
                            className={`ml-2 shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                              active
                                ? "bg-white/15 text-amber-200"
                                : "bg-teal-50 text-teal-800"
                            }`}
                          >
                            LIVE
                          </span>
                        ) : (
                          <span
                            className={`ml-2 shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                              active
                                ? "bg-white/15 text-amber-200"
                                : "bg-amber-50 text-caramel"
                            }`}
                          >
                            DB
                          </span>
                        )}
                      </button>
                    );
                  })}
                  {!isLoadingLive && filteredCafes.length === 0 && (
                    <div className="py-6 text-center text-[11px] text-[#8a7c71]">
                      표시할 카페가 없습니다.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
