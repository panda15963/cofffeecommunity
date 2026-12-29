/// <reference types="@types/google.maps" />
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AdvancedMarker,
  APIProvider,
  Map as GoogleMap,
  useMap,
  useMapsLibrary,
  type MapEvent,
  type MapMouseEvent,
} from "@vis.gl/react-google-maps";
import { MarkerClusterer } from "@googlemaps/markerclusterer";
import { Layers, Loader2, MapPin, Radar, Search, X } from "lucide-react";
import { useLocale } from "@/lib/i18n/LocaleContext";
import type { Cafe } from "@/lib/domain/types";

type CafeMapTypeMode = "hybrid" | "roadmap" | "terrain";

export interface CameraTarget {
  lat: number;
  lng: number;
  zoom: number;
  seq: number;
}

export interface ViewportBounds {
  south: number;
  west: number;
  north: number;
  east: number;
  zoom: number;
}

export interface PickedPlaceResult {
  placeId: string;
  name: string;
  address: string;
  city: string;
  countryCode: string;
  lat: number;
  lng: number;
  rating: number;
  reviewCount: number;
  websiteUrl: string | null;
}

interface GoogleCafeMapCanvasProps {
  apiKey: string;
  cafes: Cafe[];
  selectedCafeId: string | undefined;
  defaultCenter?: { lat: number; lng: number };
  defaultZoom?: number;
  cameraTarget: CameraTarget | null;
  isAdding: boolean;
  isLoadingLive: boolean;
  pickedCoords: { lat: number; lng: number };
  onSelectCafe: (cafe: Cafe) => void;
  onPickCoords: (coords: { lat: number; lng: number }) => void;
  onSelectPlace: (place: PickedPlaceResult) => void;
  onViewportIdle: (bounds: ViewportBounds) => void;
  onManualFetchBounds: (bounds: ViewportBounds) => void;
}

const GOOGLE_MAPS_LIBRARIES = ["places", "marker"];

const PLACE_DETAIL_FIELDS = [
  "id",
  "displayName",
  "formattedAddress",
  "location",
  "addressComponents",
  "rating",
  "userRatingCount",
  "websiteURI",
];

function parseNewPlace(place: google.maps.places.Place): PickedPlaceResult | null {
  const loc = place.location;
  const name = place.displayName;
  if (!loc || !name) return null;

  const components = place.addressComponents ?? [];
  const countryComp = components.find((c) => c.types.includes("country"));
  const cityComp =
    components.find((c) => c.types.includes("locality")) ??
    components.find((c) => c.types.includes("administrative_area_level_1"));

  return {
    placeId: place.id || `${loc.lat().toFixed(5)}-${loc.lng().toFixed(5)}`,
    name,
    address: place.formattedAddress ?? "",
    city: cityComp?.longText ?? "Global",
    countryCode: (countryComp?.shortText ?? "KR").toUpperCase(),
    lat: Number(loc.lat().toFixed(5)),
    lng: Number(loc.lng().toFixed(5)),
    rating: Number((place.rating ?? 0).toFixed(1)),
    reviewCount: place.userRatingCount ?? 0,
    websiteUrl: place.websiteURI ?? null,
  };
}

function CameraController({
  cameraTarget,
}: {
  cameraTarget: CameraTarget | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map || !cameraTarget) return;
    map.panTo({ lat: cameraTarget.lat, lng: cameraTarget.lng });
    map.setZoom(cameraTarget.zoom);
  }, [map, cameraTarget]);

  return null;
}

function createClusterNode(count: number): HTMLElement {
  const fill = count >= 100 ? "#4a2c1d" : count >= 20 ? "#8c4314" : "#b85d19";
  const size = count >= 100 ? 46 : count >= 20 ? 38 : 32;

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
  el.style.boxShadow = "0 4px 12px rgba(31, 25, 21, 0.28)";
  el.style.cursor = "pointer";
  el.textContent = String(count);
  return el;
}

function createCafePinNode(
  cafe: Cafe,
  isSelected: boolean
): HTMLElement {
  const isLive = cafe.id.startsWith("osm-") || cafe.id.startsWith("gplace-");
  const bg = isLive ? "#0f766e" : cafe.is_roastery ? "#4a2c1d" : "#b85d19";
  const size = isSelected ? 32 : 24;

  const el = document.createElement("div");
  el.style.width = `${size}px`;
  el.style.height = `${size}px`;
  el.style.borderRadius = "9999px";
  el.style.backgroundColor = bg;
  el.style.border = isSelected ? "3px solid #fbbf24" : "2px solid #ffffff";
  el.style.color = "#ffffff";
  el.style.display = "flex";
  el.style.alignItems = "center";
  el.style.justifyContent = "center";
  el.style.fontSize = isSelected ? "11px" : "10px";
  el.style.fontWeight = "700";
  el.style.boxShadow = isSelected
    ? "0 0 0 5px rgba(251, 191, 36, 0.35)"
    : "0 3px 8px rgba(31, 25, 21, 0.25)";
  el.style.cursor = "pointer";
  el.textContent = cafe.is_roastery ? "R" : "C";
  return el;
}

function ClusteredGoogleMarkers({
  cafes,
  selectedCafeId,
  onSelectCafe,
}: {
  cafes: Cafe[];
  selectedCafeId: string | undefined;
  onSelectCafe: (cafe: Cafe) => void;
}) {
  const map = useMap();
  const markerLib = useMapsLibrary("marker");
  const clustererRef = useRef<MarkerClusterer | null>(null);
  const onSelectRef = useRef(onSelectCafe);

  useEffect(() => {
    onSelectRef.current = onSelectCafe;
  }, [onSelectCafe]);

  useEffect(() => {
    if (!map || !markerLib) return;

    const clusterer = new MarkerClusterer({
      map,
      // Disable MarkerClusterer's internal `addListener("gmp-click")` (which triggers a Maps JS warning)
      // and attach a standard DOM `addEventListener("gmp-click")` inside `renderer.render` instead.
      onClusterClick: null as unknown as undefined,
      renderer: {
        render: (cluster) => {
          const clusterMarker = new markerLib.AdvancedMarkerElement({
            position: cluster.position,
            content: createClusterNode(cluster.count),
            zIndex: 100 + cluster.count,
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

    clustererRef.current = clusterer;

    return () => {
      clusterer.clearMarkers();
      clustererRef.current = null;
    };
  }, [map, markerLib]);

  useEffect(() => {
    const clusterer = clustererRef.current;
    if (!clusterer || !map || !markerLib) return;

    const markers = cafes.map((cafe) => {
      const isSelected = cafe.id === selectedCafeId;
      const marker = new markerLib.AdvancedMarkerElement({
        position: { lat: cafe.latitude, lng: cafe.longitude },
        title: `${cafe.name} (${cafe.city})`,
        content: createCafePinNode(cafe, isSelected),
        zIndex: isSelected ? 50 : 1,
      });

      marker.addEventListener("gmp-click", () => {
        onSelectRef.current(cafe);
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
  }, [cafes, map, markerLib, selectedCafeId]);

  return null;
}

interface PredictionItem {
  placeId: string;
  mainText: string;
  secondaryText: string;
  prediction: google.maps.places.PlacePrediction;
}

function GooglePlacesBridge({
  isAdding,
  isLoadingLive,
  mapTypeId,
  pendingPlaceId,
  onClearPendingPlaceId,
  onChangeMapType,
  onSelectPlace,
  onManualFetchBounds,
}: {
  isAdding: boolean;
  isLoadingLive: boolean;
  mapTypeId: CafeMapTypeMode;
  pendingPlaceId: string | null;
  onClearPendingPlaceId: () => void;
  onChangeMapType: (mode: CafeMapTypeMode) => void;
  onSelectPlace: (place: PickedPlaceResult) => void;
  onManualFetchBounds: (bounds: ViewportBounds) => void;
}) {
  const map = useMap();
  const placesLib = useMapsLibrary("places");
  const { pick } = useLocale();

  const [query, setQuery] = useState("");
  const [predictions, setPredictions] = useState<PredictionItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const sessionTokenRef =
    useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const callbackRef = useRef(onSelectPlace);
  const isAddingRef = useRef(isAdding);

  useEffect(() => {
    callbackRef.current = onSelectPlace;
  }, [onSelectPlace]);

  useEffect(() => {
    isAddingRef.current = isAdding;
  }, [isAdding]);

  // 1) Places API (New): AutocompleteSuggestion.fetchAutocompleteSuggestions with Session Token
  useEffect(() => {
    if (!placesLib) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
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
        if (!cancelled) {
          setPredictions([]);
          setSearchError(
            "Google Cloud에서 'Places API (New)'가 활성화되어 있는지 확인해 주세요."
          );
        }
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
    setSearchError(null);
    try {
      const place = item.prediction.toPlace();
      await place.fetchFields({ fields: PLACE_DETAIL_FIELDS });
      // Session concludes after fetchFields; generate fresh token on next search
      sessionTokenRef.current = null;
      const parsed = parseNewPlace(place);
      if (parsed) {
        callbackRef.current(parsed);
      }
    } catch {
      setSearchError("장소 상세 정보를 불러오지 못했습니다.");
    }
  }

  // 2) Places API (New): Fetch details when user clicks any built-in Google Maps POI icon
  useEffect(() => {
    if (!pendingPlaceId || !placesLib || isAddingRef.current) return;

    let cancelled = false;
    (async () => {
      try {
        const place = new placesLib.Place({ id: pendingPlaceId });
        await place.fetchFields({ fields: PLACE_DETAIL_FIELDS });
        if (cancelled) return;
        const parsed = parseNewPlace(place);
        if (parsed) {
          callbackRef.current(parsed);
        }
      } catch {
        // Ignore if POI lacks details or Places API (New) isn't enabled
      } finally {
        if (!cancelled) onClearPendingPlaceId();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [onClearPendingPlaceId, pendingPlaceId, placesLib]);

  const handleManualFetch = useCallback(() => {
    if (!map) return;
    const b = map.getBounds();
    const zoom = map.getZoom() ?? 2;
    if (!b) return;
    const sw = b.getSouthWest();
    const ne = b.getNorthEast();
    onManualFetchBounds({
      south: sw.lat(),
      west: sw.lng(),
      north: ne.lat(),
      east: ne.lng(),
      zoom,
    });
  }, [map, onManualFetchBounds]);

  return (
    <div className="absolute left-3 right-3 top-3 z-10 flex flex-wrap items-start justify-between gap-2">
      <div className="flex flex-wrap items-start gap-2 flex-1 min-w-[240px]">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7c6d63]" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              const next = e.target.value;
              setQuery(next);
              if (next.trim().length < 2) {
                setPredictions([]);
                setSearchError(null);
              }
            }}
            placeholder={pick(
              "카페 이름으로 검색 (Google Places)...",
              "Search cafes (Google Places)..."
            )}
            className="w-full rounded-full border border-border-subtle bg-surface/95 py-2.5 pl-10 pr-8 text-xs font-medium text-espresso shadow-md backdrop-blur-sm outline-none focus:border-caramel"
          />
          {searching ? (
            <Loader2 className="absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-caramel" />
          ) : query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setPredictions([]);
                setSearchError(null);
              }}
              aria-label="검색어 지우기"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#7c6d63] hover:text-espresso"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        {/* Custom Coffee-Themed Autocomplete Suggestions Dropdown */}
        {predictions.length > 0 && (
          <div className="mt-1.5 overflow-hidden rounded-2xl border border-border-subtle bg-surface/98 shadow-xl backdrop-blur-md">
            {predictions.map((item) => (
              <button
                key={item.placeId}
                type="button"
                onClick={() => handlePickPrediction(item)}
                className="flex w-full items-start gap-2.5 border-b border-border-subtle/60 px-3.5 py-2.5 text-left last:border-b-0 hover:bg-surface-muted transition"
              >
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-caramel" />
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

        {searchError && (
          <div className="mt-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900 shadow-sm">
            {searchError}
          </div>
        )}
      </div>

        <button
          type="button"
          onClick={handleManualFetch}
          disabled={isLoadingLive}
          className="inline-flex items-center gap-1.5 rounded-full bg-espresso px-3.5 py-2.5 text-xs font-semibold text-amber-50 shadow-md transition hover:bg-espresso/90 disabled:opacity-60"
        >
          {isLoadingLive ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Radar className="h-3.5 w-3.5 text-amber-300" />
          )}
          {pick("이 지역 카페 다시 불러오기", "Reload Cafes Here")}
        </button>
      </div>

      {/* Satellite / Roadmap / Terrain Layer Switcher */}
      <div className="inline-flex items-center rounded-full border border-border-subtle bg-surface/95 p-0.5 text-[11px] font-semibold shadow-md backdrop-blur-sm">
        <Layers className="ml-2 mr-1 h-3.5 w-3.5 text-caramel" />
        {(
          [
            { id: "hybrid", labelKo: "위성", labelEn: "Satellite" },
            { id: "roadmap", labelKo: "기본", labelEn: "Map" },
            { id: "terrain", labelKo: "지형", labelEn: "Terrain" },
          ] as { id: CafeMapTypeMode; labelKo: string; labelEn: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onChangeMapType(item.id)}
            className={`rounded-full px-2.5 py-1 transition ${
              mapTypeId === item.id
                ? "bg-espresso text-amber-50"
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

export function GoogleCafeMapCanvas({
  apiKey,
  cafes,
  selectedCafeId,
  defaultCenter = { lat: 37.548, lng: 126.988 },
  defaultZoom = 13,
  cameraTarget,
  isAdding,
  isLoadingLive,
  pickedCoords,
  onSelectCafe,
  onPickCoords,
  onSelectPlace,
  onViewportIdle,
  onManualFetchBounds,
}: GoogleCafeMapCanvasProps) {
  const [pendingPlaceId, setPendingPlaceId] = useState<string | null>(null);
  const [mapTypeId, setMapTypeId] = useState<CafeMapTypeMode>("hybrid");

  function handleMapClick(evt: MapMouseEvent) {
    // Clicking any built-in Google Maps POI icon opens our on-demand cafe inspector
    if (!isAdding && evt.detail.placeId) {
      evt.stop();
      setPendingPlaceId(evt.detail.placeId);
      return;
    }

    if (!isAdding) return;
    const latLng = evt.detail.latLng;
    if (!latLng) return;
    onPickCoords({
      lat: Number(latLng.lat.toFixed(5)),
      lng: Number(latLng.lng.toFixed(5)),
    });
  }

  function handleIdle(evt: MapEvent) {
    const map = evt.map;
    const b = map.getBounds();
    const zoom = map.getZoom() ?? 2;
    if (!b) return;
    const sw = b.getSouthWest();
    const ne = b.getNorthEast();
    onViewportIdle({
      south: sw.lat(),
      west: sw.lng(),
      north: ne.lat(),
      east: ne.lng(),
      zoom,
    });
  }

  const clearPendingPlaceId = useCallback(() => setPendingPlaceId(null), []);

  return (
    <div className="relative h-[460px] lg:h-[580px] w-full">
      <APIProvider apiKey={apiKey} libraries={GOOGLE_MAPS_LIBRARIES}>
        <GooglePlacesBridge
          isAdding={isAdding}
          isLoadingLive={isLoadingLive}
          mapTypeId={mapTypeId}
          pendingPlaceId={pendingPlaceId}
          onClearPendingPlaceId={clearPendingPlaceId}
          onChangeMapType={setMapTypeId}
          onSelectPlace={onSelectPlace}
          onManualFetchBounds={onManualFetchBounds}
        />
        <GoogleMap
          mapId={process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID"}
          defaultCenter={defaultCenter}
          defaultZoom={defaultZoom}
          mapTypeId={mapTypeId}
          gestureHandling="greedy"
          disableDefaultUI={false}
          streetViewControl={false}
          mapTypeControl={false}
          onClick={handleMapClick}
          onIdle={handleIdle}
          className="h-full w-full"
        >
          <CameraController cameraTarget={cameraTarget} />
          <ClusteredGoogleMarkers
            cafes={cafes}
            selectedCafeId={selectedCafeId}
            onSelectCafe={onSelectCafe}
          />

          {isAdding && (
            <AdvancedMarker
              position={{ lat: pickedCoords.lat, lng: pickedCoords.lng }}
              title="새 카페 위치"
              zIndex={200}
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-amber-500 text-sm font-bold text-white shadow-md">
                +
              </div>
            </AdvancedMarker>
          )}
        </GoogleMap>
      </APIProvider>
    </div>
  );
}
