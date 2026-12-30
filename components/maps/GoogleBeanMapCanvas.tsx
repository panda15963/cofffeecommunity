/// <reference types="@types/google.maps" />
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  APIProvider,
  Map as GoogleMap,
  useMap,
  useMapsLibrary,
  type MapMouseEvent,
} from "@vis.gl/react-google-maps";
import { MarkerClusterer } from "@googlemaps/markerclusterer";
import {
  Layers,
  Loader2,
  Radar,
  Search,
  Sprout,
  X,
} from "lucide-react";
import type { CoffeeFarm } from "@/lib/domain/global-coffee-farms";
import { useLocale } from "@/lib/i18n/LocaleContext";
import type { BeanMapOriginStat } from "@/lib/domain/types";

export type GoogleMapMode = "terrain" | "hybrid" | "roadmap";

export interface BeanCameraTarget {
  lat: number;
  lng: number;
  zoom: number;
  seq: number;
  bounds?: {
    south: number;
    west: number;
    north: number;
    east: number;
  };
}

export interface BeanViewportBounds {
  south: number;
  west: number;
  north: number;
  east: number;
  zoom: number;
}

export interface PickedFarmPlace {
  placeId: string;
  name: string;
  address: string;
  countryCode: string;
  regionName: string;
  lat: number;
  lng: number;
  websiteUrl: string | null;
}

interface GoogleBeanMapCanvasProps {
  apiKey: string;
  origins: BeanMapOriginStat[];
  farms: CoffeeFarm[];
  showFarms: boolean;
  selectedOriginId: string | undefined;
  selectedFarmId: string | undefined;
  mapTypeId: GoogleMapMode;
  cameraTarget: BeanCameraTarget | null;
  isLoadingFarms: boolean;
  onChangeMapType: (mode: GoogleMapMode) => void;
  onSelectOrigin: (origin: BeanMapOriginStat) => void;
  onSelectFarm: (farm: CoffeeFarm) => void;
  onSelectGooglePlace: (place: PickedFarmPlace) => void;
  onFetchFarmsInBounds: (bounds: BeanViewportBounds) => void;
}

const GOOGLE_MAPS_LIBRARIES = ["places", "marker"];

const PLACE_DETAIL_FIELDS = [
  "id",
  "displayName",
  "formattedAddress",
  "location",
  "addressComponents",
  "websiteURI",
];

function parseFarmPlace(
  place: google.maps.places.Place
): PickedFarmPlace | null {
  const loc = place.location;
  const name = place.displayName;
  if (!loc || !name) return null;

  const components = place.addressComponents ?? [];
  const countryComp = components.find((c) => c.types.includes("country"));
  const regionComp =
    components.find((c) => c.types.includes("locality")) ??
    components.find((c) => c.types.includes("administrative_area_level_1"));

  return {
    placeId: place.id || `${loc.lat().toFixed(5)}-${loc.lng().toFixed(5)}`,
    name,
    address: place.formattedAddress ?? "",
    countryCode: (countryComp?.shortText ?? "CO").toUpperCase(),
    regionName: regionComp?.longText ?? "커피 산지",
    lat: Number(loc.lat().toFixed(5)),
    lng: Number(loc.lng().toFixed(5)),
    websiteUrl: place.websiteURI ?? null,
  };
}

function CoffeeBeltLinesOverlay() {
  const map = useMap();

  useEffect(() => {
    if (!map || typeof google === "undefined" || !google.maps) return;

    const lineSymbol = {
      path: "M 0,-1 0,1",
      strokeOpacity: 0.55,
      scale: 2.5,
    };

    const northTropic = new google.maps.Polyline({
      path: [
        { lat: 23.5, lng: -180 },
        { lat: 23.5, lng: 0 },
        { lat: 23.5, lng: 180 },
      ],
      strokeOpacity: 0,
      strokeColor: "#1f5c3a",
      icons: [{ icon: lineSymbol, offset: "0", repeat: "14px" }],
      clickable: false,
      map,
    });

    const southTropic = new google.maps.Polyline({
      path: [
        { lat: -23.5, lng: -180 },
        { lat: -23.5, lng: 0 },
        { lat: -23.5, lng: 180 },
      ],
      strokeOpacity: 0,
      strokeColor: "#1f5c3a",
      icons: [{ icon: lineSymbol, offset: "0", repeat: "14px" }],
      clickable: false,
      map,
    });

    return () => {
      northTropic.setMap(null);
      southTropic.setMap(null);
    };
  }, [map]);

  return null;
}

function CameraController({
  cameraTarget,
}: {
  cameraTarget: BeanCameraTarget | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map || !cameraTarget) return;
    if (cameraTarget.bounds) {
      map.fitBounds(cameraTarget.bounds, 70);
      return;
    }
    map.panTo({ lat: cameraTarget.lat, lng: cameraTarget.lng });
    map.setZoom(cameraTarget.zoom);
  }, [map, cameraTarget]);

  return null;
}

function createOriginClusterNode(count: number): HTMLElement {
  const fill = count >= 15 ? "#183d29" : count >= 6 ? "#2b5c43" : "#3e7d5a";
  const size = count >= 15 ? 42 : count >= 6 ? 36 : 30;

  const el = document.createElement("div");
  el.style.width = `${size}px`;
  el.style.height = `${size}px`;
  el.style.borderRadius = "9999px";
  el.style.backgroundColor = fill;
  el.style.border = "2.5px solid #ffffff";
  el.style.color = "#ffffff";
  el.style.display = "flex";
  el.style.alignItems = "center";
  el.style.justifyContent = "center";
  el.style.fontSize = "12px";
  el.style.fontWeight = "700";
  el.style.boxShadow = "0 4px 12px rgba(24, 61, 41, 0.35)";
  el.style.cursor = "pointer";
  el.textContent = String(count);
  return el;
}

function createOriginPinNode(
  origin: BeanMapOriginStat,
  isSelected: boolean
): HTMLElement {
  const tasted = origin.log_count > 0;
  const size = isSelected ? 26 : tasted ? 20 : 16;

  const el = document.createElement("div");
  el.style.width = `${size}px`;
  el.style.height = `${size}px`;
  el.style.borderRadius = "9999px";
  el.style.backgroundColor = tasted ? "#1f5c3a" : "#faf7f2";
  el.style.border = isSelected
    ? "3px solid #f59e0b"
    : tasted
      ? "2px solid #ffffff"
      : "2px solid #1f4230";
  el.style.boxShadow = isSelected
    ? "0 0 0 5px rgba(245, 158, 11, 0.38)"
    : "0 2px 6px rgba(0, 0, 0, 0.25)";
  el.style.cursor = "pointer";
  return el;
}

function createFarmPinNode(
  farm: CoffeeFarm,
  isSelected: boolean,
  isEn: boolean
): HTMLElement {
  const isLive = farm.farm_type === "live";
  const bg = isLive ? "#0f766e" : "#b45309";

  const el = document.createElement("div");
  el.style.display = "inline-flex";
  el.style.alignItems = "center";
  el.style.gap = "4px";
  el.style.padding = isSelected ? "4px 9px" : "3px 7px";
  el.style.borderRadius = "9999px";
  el.style.backgroundColor = bg;
  el.style.border = isSelected ? "2.5px solid #fde047" : "2px solid #ffffff";
  el.style.color = "#ffffff";
  el.style.fontSize = isSelected ? "11px" : "10px";
  el.style.fontWeight = "700";
  el.style.whiteSpace = "nowrap";
  el.style.boxShadow = isSelected
    ? "0 0 0 5px rgba(250, 204, 21, 0.38)"
    : "0 3px 9px rgba(0, 0, 0, 0.32)";
  el.style.cursor = "pointer";
  el.textContent = isSelected
    ? isEn
      ? farm.name
      : farm.name_ko
    : isEn
      ? "Farm"
      : "농장";
  return el;
}

function ClusteredBeanAndFarmMarkers({
  origins,
  farms,
  showFarms,
  selectedOriginId,
  selectedFarmId,
  onSelectOrigin,
  onSelectFarm,
}: {
  origins: BeanMapOriginStat[];
  farms: CoffeeFarm[];
  showFarms: boolean;
  selectedOriginId: string | undefined;
  selectedFarmId: string | undefined;
  onSelectOrigin: (origin: BeanMapOriginStat) => void;
  onSelectFarm: (farm: CoffeeFarm) => void;
}) {
  const { isEn } = useLocale();
  const map = useMap();
  const markerLib = useMapsLibrary("marker");
  const originClustererRef = useRef<MarkerClusterer | null>(null);
  const onSelectOriginRef = useRef(onSelectOrigin);
  const onSelectFarmRef = useRef(onSelectFarm);

  useEffect(() => {
    onSelectOriginRef.current = onSelectOrigin;
  }, [onSelectOrigin]);

  useEffect(() => {
    onSelectFarmRef.current = onSelectFarm;
  }, [onSelectFarm]);

  // Setup origin clusterer (native addEventListener("gmp-click") -> zero warnings)
  useEffect(() => {
    if (!map || !markerLib) return;

    const clusterer = new MarkerClusterer({
      map,
      onClusterClick: null as unknown as undefined,
      renderer: {
        render: (cluster) => {
          const clusterMarker = new markerLib.AdvancedMarkerElement({
            position: cluster.position,
            content: createOriginClusterNode(cluster.count),
            zIndex: 80 + cluster.count,
          });
          clusterMarker.addEventListener("gmp-click", () => {
            if (cluster.bounds) {
              map.fitBounds(cluster.bounds);
            }
          });
          return clusterMarker;
        },
      },
    });

    originClustererRef.current = clusterer;

    return () => {
      clusterer.clearMarkers();
      originClustererRef.current = null;
    };
  }, [map, markerLib]);

  // Sync Origin Markers into clusterer
  useEffect(() => {
    const clusterer = originClustererRef.current;
    if (!clusterer || !map || !markerLib) return;

    const markers = origins.map((origin) => {
      const isSelected = !selectedFarmId && origin.origin_id === selectedOriginId;
      const marker = new markerLib.AdvancedMarkerElement({
        position: { lat: origin.latitude, lng: origin.longitude },
        title: `${origin.country_name_ko} · ${origin.region_name_ko}`,
        content: createOriginPinNode(origin, isSelected),
        zIndex: isSelected ? 120 : 10,
      });

      marker.addEventListener("gmp-click", () => {
        onSelectOriginRef.current(origin);
      });

      return marker;
    });

    clusterer.clearMarkers();
    clusterer.addMarkers(markers);

    return () => {
      clusterer.clearMarkers();
      markers.forEach((m) => {
        m.map = null;
      });
    };
  }, [map, markerLib, origins, selectedFarmId, selectedOriginId]);

  // Sync Real Coffee Farm Markers (always distinct & unclustered for direct plantation clicks)
  useEffect(() => {
    if (!map || !markerLib || !showFarms) return;

    const markers = farms.map((farm) => {
      const isSelected = farm.id === selectedFarmId;
      const marker = new markerLib.AdvancedMarkerElement({
        map,
        position: { lat: farm.latitude, lng: farm.longitude },
        title: isEn ? farm.name : `${farm.name_ko} (${farm.name})`,
        content: createFarmPinNode(farm, isSelected, isEn),
        zIndex: isSelected ? 220 : 150,
      });

      marker.addEventListener("gmp-click", () => {
        onSelectFarmRef.current(farm);
      });

      return marker;
    });

    return () => {
      markers.forEach((m) => {
        m.map = null;
      });
    };
  }, [farms, isEn, map, markerLib, selectedFarmId, showFarms]);

  return null;
}

interface PredictionItem {
  placeId: string;
  mainText: string;
  secondaryText: string;
  prediction: google.maps.places.PlacePrediction;
}

function GoogleFarmPlacesToolbar({
  mapTypeId,
  isLoadingFarms,
  pendingPlaceId,
  onClearPendingPlaceId,
  onChangeMapType,
  onSelectGooglePlace,
  onFetchFarmsInBounds,
}: {
  mapTypeId: GoogleMapMode;
  isLoadingFarms: boolean;
  pendingPlaceId: string | null;
  onClearPendingPlaceId: () => void;
  onChangeMapType: (mode: GoogleMapMode) => void;
  onSelectGooglePlace: (place: PickedFarmPlace) => void;
  onFetchFarmsInBounds: (bounds: BeanViewportBounds) => void;
}) {
  const map = useMap();
  const placesLib = useMapsLibrary("places");
  const { pick } = useLocale();

  const [query, setQuery] = useState("");
  const [predictions, setPredictions] = useState<PredictionItem[]>([]);
  const [searching, setSearching] = useState(false);

  const sessionTokenRef =
    useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const callbackRef = useRef(onSelectGooglePlace);

  useEffect(() => {
    callbackRef.current = onSelectGooglePlace;
  }, [onSelectGooglePlace]);

  // Places API (New): Autocomplete for real coffee farms / fincas / origins
  useEffect(() => {
    if (!placesLib) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new placesLib.AutocompleteSessionToken();
        }
        const { suggestions } =
          await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
            input: trimmed,
            sessionToken: sessionTokenRef.current,
          });
        if (cancelled) return;

        const items: PredictionItem[] = [];
        for (const s of suggestions) {
          const pred = s.placePrediction;
          if (!pred) continue;
          items.push({
            placeId: pred.placeId,
            mainText: pred.mainText?.text ?? pred.text?.text ?? "",
            secondaryText: pred.secondaryText?.text ?? "",
            prediction: pred,
          });
        }
        setPredictions(items);
      } catch {
        if (!cancelled) setPredictions([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 260);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [placesLib, query]);

  async function handlePickPrediction(item: PredictionItem) {
    setPredictions([]);
    setQuery(item.mainText);
    try {
      const place = item.prediction.toPlace();
      await place.fetchFields({ fields: PLACE_DETAIL_FIELDS });
      sessionTokenRef.current = null;
      const parsed = parseFarmPlace(place);
      if (parsed) callbackRef.current(parsed);
    } catch {
      // ignore
    }
  }

  // Click any native Google Maps farm/estate POI
  useEffect(() => {
    if (!pendingPlaceId || !placesLib) return;
    let cancelled = false;
    (async () => {
      try {
        const place = new placesLib.Place({ id: pendingPlaceId });
        await place.fetchFields({ fields: PLACE_DETAIL_FIELDS });
        if (cancelled) return;
        const parsed = parseFarmPlace(place);
        if (parsed) callbackRef.current(parsed);
      } catch {
        // ignore
      } finally {
        if (!cancelled) onClearPendingPlaceId();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [onClearPendingPlaceId, pendingPlaceId, placesLib]);

  const handleFetchCurrentArea = useCallback(() => {
    if (!map) return;
    const b = map.getBounds();
    const zoom = map.getZoom() ?? 2;
    if (!b) return;
    const sw = b.getSouthWest();
    const ne = b.getNorthEast();
    onFetchFarmsInBounds({
      south: sw.lat(),
      west: sw.lng(),
      north: ne.lat(),
      east: ne.lng(),
      zoom,
    });
  }, [map, onFetchFarmsInBounds]);

  return (
    <div className="absolute left-3 right-3 top-3 z-10 flex flex-wrap items-start justify-between gap-2">
      <div className="flex flex-wrap items-start gap-2 flex-1 min-w-[240px]">
        <div className="relative flex-1 min-w-[210px] max-w-xs">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7c6d63]" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                const next = e.target.value;
                setQuery(next);
                if (next.trim().length < 2) setPredictions([]);
              }}
              placeholder={pick(
                "실제 커피 농장 검색 (예: La Esmeralda)...",
                "Search coffee farms (e.g. La Esmeralda)..."
              )}
              className="w-full rounded-full border border-border-subtle bg-surface/95 py-2 pl-9 pr-8 text-xs font-medium text-espresso shadow-md backdrop-blur-sm outline-none focus:border-origin"
            />
            {searching ? (
              <Loader2 className="absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-origin" />
            ) : query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setPredictions([]);
                }}
                aria-label="검색어 지우기"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#7c6d63] hover:text-espresso"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          {predictions.length > 0 && (
            <div className="mt-1.5 overflow-hidden rounded-2xl border border-border-subtle bg-surface/98 shadow-xl backdrop-blur-md">
              {predictions.map((item) => (
                <button
                  key={item.placeId}
                  type="button"
                  onClick={() => handlePickPrediction(item)}
                  className="flex w-full items-start gap-2.5 border-b border-border-subtle/60 px-3.5 py-2.5 text-left last:border-b-0 hover:bg-surface-muted transition"
                >
                  <Sprout className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-espresso">
                      {item.mainText}
                    </div>
                    {item.secondaryText && (
                      <div className="truncate text-[11px] text-[#7c6d63]">
                        {item.secondaryText}
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleFetchCurrentArea}
          disabled={isLoadingFarms}
          className="inline-flex items-center gap-1.5 rounded-full bg-origin px-3.5 py-2 text-xs font-semibold text-white shadow-md transition hover:bg-origin/90 disabled:opacity-60"
        >
          {isLoadingFarms ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Radar className="h-3.5 w-3.5 text-emerald-200" />
          )}
          {pick("이 지역 실제 농장 탐색", "Find Farms Here")}
        </button>
      </div>

      {/* Map Layer Switcher: Terrain / Satellite Hybrid / Roadmap */}
      <div className="inline-flex items-center rounded-full border border-border-subtle bg-surface/95 p-0.5 text-[11px] font-semibold shadow-md backdrop-blur-sm">
        <Layers className="ml-2 mr-1 h-3.5 w-3.5 text-origin" />
        {(
          [
            { id: "hybrid", labelKo: "위성", labelEn: "Satellite" },
            { id: "terrain", labelKo: "지형", labelEn: "Terrain" },
            { id: "roadmap", labelKo: "기본", labelEn: "Map" },
          ] as { id: GoogleMapMode; labelKo: string; labelEn: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onChangeMapType(item.id)}
            className={`rounded-full px-2.5 py-1 transition ${
              mapTypeId === item.id
                ? "bg-origin text-white"
                : "text-[#5f5248] hover:text-espresso"
            }`}
          >
            {pick(item.labelKo, item.labelEn)}
          </button>
        ))}
      </div>
    </div>
  );
}

export function GoogleBeanMapCanvas({
  apiKey,
  origins,
  farms,
  showFarms,
  selectedOriginId,
  selectedFarmId,
  mapTypeId,
  cameraTarget,
  isLoadingFarms,
  onChangeMapType,
  onSelectOrigin,
  onSelectFarm,
  onSelectGooglePlace,
  onFetchFarmsInBounds,
}: GoogleBeanMapCanvasProps) {
  const [pendingPlaceId, setPendingPlaceId] = useState<string | null>(null);

  function handleMapClick(evt: MapMouseEvent) {
    if (evt.detail.placeId) {
      evt.stop();
      setPendingPlaceId(evt.detail.placeId);
    }
  }

  const clearPendingPlaceId = useCallback(() => setPendingPlaceId(null), []);

  return (
    <div className="relative h-[480px] lg:h-[600px] w-full">
      <APIProvider apiKey={apiKey} libraries={GOOGLE_MAPS_LIBRARIES}>
        <GoogleFarmPlacesToolbar
          mapTypeId={mapTypeId}
          isLoadingFarms={isLoadingFarms}
          pendingPlaceId={pendingPlaceId}
          onClearPendingPlaceId={clearPendingPlaceId}
          onChangeMapType={onChangeMapType}
          onSelectGooglePlace={onSelectGooglePlace}
          onFetchFarmsInBounds={onFetchFarmsInBounds}
        />
        <GoogleMap
          mapId={process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID"}
          defaultCenter={{ lat: 5, lng: 12 }}
          defaultZoom={2}
          mapTypeId={mapTypeId}
          gestureHandling="greedy"
          disableDefaultUI={false}
          streetViewControl={false}
          mapTypeControl={false}
          onClick={handleMapClick}
          className="h-full w-full"
        >
          <CoffeeBeltLinesOverlay />
          <CameraController cameraTarget={cameraTarget} />
          <ClusteredBeanAndFarmMarkers
            origins={origins}
            farms={farms}
            showFarms={showFarms}
            selectedOriginId={selectedOriginId}
            selectedFarmId={selectedFarmId}
            onSelectOrigin={onSelectOrigin}
            onSelectFarm={onSelectFarm}
          />
        </GoogleMap>
      </APIProvider>
    </div>
  );
}
