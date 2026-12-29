import { useRef, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import MapView, { Marker, type MapType } from "react-native-maps";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/lib/theme";

interface MobileCafe {
  id: string;
  name: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  is_roastery: boolean;
  avg_rating: number;
}

const COUNTRY_CITIES: Record<
  string,
  { label: string; lat: number; lng: number; delta: number }[]
> = {
  대한민국: [
    { label: "서울", lat: 37.548, lng: 126.988, delta: 0.09 },
    { label: "부산", lat: 35.163, lng: 129.063, delta: 0.1 },
    { label: "제주", lat: 33.499, lng: 126.531, delta: 0.16 },
    { label: "강릉", lat: 37.752, lng: 128.876, delta: 0.12 },
  ],
  일본: [
    { label: "도쿄", lat: 35.676, lng: 139.73, delta: 0.09 },
    { label: "오사카", lat: 34.678, lng: 135.5, delta: 0.09 },
    { label: "교토", lat: 35.011, lng: 135.768, delta: 0.09 },
  ],
  유럽: [
    { label: "파리", lat: 48.862, lng: 2.348, delta: 0.08 },
    { label: "런던", lat: 51.512, lng: -0.105, delta: 0.09 },
    { label: "로마", lat: 41.902, lng: 12.485, delta: 0.08 },
    { label: "코펜하겐", lat: 55.68, lng: 12.57, delta: 0.08 },
  ],
  미국·호주: [
    { label: "뉴욕", lat: 40.722, lng: -73.98, delta: 0.09 },
    { label: "멜버른", lat: -37.81, lng: 144.97, delta: 0.09 },
    { label: "샌프란시스코", lat: 37.772, lng: -122.42, delta: 0.08 },
  ],
};

const FALLBACK_CAFES: MobileCafe[] = [
  {
    id: "seoul-fritz",
    name: "프릳츠 도화점 (Fritz Coffee)",
    city: "Seoul",
    address: "서울 마포구 새창로2길 17",
    latitude: 37.5413,
    longitude: 126.9497,
    is_roastery: true,
    avg_rating: 4.8,
  },
  {
    id: "tokyo-mameya",
    name: "KOFFEE MAMEYA",
    city: "Tokyo",
    address: "4-15-3 Jingumae, Shibuya-ku, Tokyo",
    latitude: 35.6673,
    longitude: 139.7107,
    is_roastery: false,
    avg_rating: 4.9,
  },
];

export default function CafeMapScreen() {
  const mapRef = useRef<MapView | null>(null);
  const [mapType, setMapType] = useState<MapType>("hybrid");
  const [selectedGroup, setSelectedGroup] = useState<string>("대한민국");
  const [selectedCityLabel, setSelectedCityLabel] = useState<string | null>(
    null
  );
  const [cafes, setCafes] = useState<MobileCafe[]>(FALLBACK_CAFES);
  const [selected, setSelected] = useState<MobileCafe | null>(
    FALLBACK_CAFES[0]
  );

  async function selectCity(city: {
    label: string;
    lat: number;
    lng: number;
    delta: number;
  }) {
    setSelectedCityLabel(city.label);
    mapRef.current?.animateToRegion(
      {
        latitude: city.lat,
        longitude: city.lng,
        latitudeDelta: city.delta,
        longitudeDelta: city.delta,
      },
      650
    );

    if (!supabase) return;
    const half = city.delta / 2;
    const { data } = await supabase.rpc("get_cafes_in_bounds", {
      min_lng: city.lng - half,
      min_lat: city.lat - half,
      max_lng: city.lng + half,
      max_lat: city.lat + half,
      only_roastery: false,
      filter_tag: null,
    });

    if (data && Array.isArray(data) && data.length > 0) {
      const rows = (data as Record<string, unknown>[]).map((r) => ({
        id: String(r.id),
        name: String(r.name),
        city: String(r.city ?? city.label),
        address: String(r.address ?? ""),
        latitude: Number(r.latitude),
        longitude: Number(r.longitude),
        is_roastery: Boolean(r.is_roastery),
        avg_rating: Number(r.avg_rating ?? 0),
      }));
      setCafes(rows);
      setSelected(rows[0]);
    }
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        mapType={mapType}
        initialRegion={{
          latitude: 37.548,
          longitude: 126.988,
          latitudeDelta: 0.12,
          longitudeDelta: 0.12,
        }}
      >
        {cafes.map((cafe) => (
          <Marker
            key={cafe.id}
            coordinate={{ latitude: cafe.latitude, longitude: cafe.longitude }}
            pinColor={cafe.is_roastery ? COLORS.espresso : COLORS.caramel}
            title={cafe.name}
            description={cafe.address}
            onPress={() => setSelected(cafe)}
          />
        ))}
      </MapView>

      {/* Country -> City 2-Row Floating Picker + Satellite Toggle */}
      <View style={styles.topOverlay}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.stripContent}
        >
          <TouchableOpacity
            style={styles.modePill}
            onPress={() =>
              setMapType((t) => (t === "hybrid" ? "standard" : "hybrid"))
            }
          >
            <Text style={styles.modePillText}>
              {mapType === "hybrid" ? "위성 ON" : "기본 지도"}
            </Text>
          </TouchableOpacity>
          {Object.keys(COUNTRY_CITIES).map((group) => (
            <TouchableOpacity
              key={group}
              style={[
                styles.groupPill,
                selectedGroup === group && styles.groupPillActive,
              ]}
              onPress={() => setSelectedGroup(group)}
            >
              <Text
                style={[
                  styles.groupText,
                  selectedGroup === group && styles.groupTextActive,
                ]}
              >
                {group}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.stripContent}
        >
          {(COUNTRY_CITIES[selectedGroup] ?? []).map((city) => {
            const active = selectedCityLabel === city.label;
            return (
              <TouchableOpacity
                key={city.label}
                style={[styles.cityPill, active && styles.cityPillActive]}
                onPress={() => void selectCity(city)}
              >
                <Text
                  style={[styles.cityText, active && styles.cityTextActive]}
                >
                  {city.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {selected && (
        <View style={styles.sheet}>
          <Text style={styles.badge}>
            {selected.city}
            {selected.is_roastery ? " · 로스터리" : " · 스페셜티 카페"} ·{" "}
            {cafes.length}곳 로드됨
          </Text>
          <Text style={styles.title}>{selected.name}</Text>
          <Text style={styles.sub}>{selected.address}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  map: { flex: 1 },
  topOverlay: {
    position: "absolute",
    top: 12,
    left: 0,
    right: 0,
    gap: 8,
  },
  stripContent: {
    paddingHorizontal: 14,
    gap: 8,
  },
  modePill: {
    backgroundColor: COLORS.espresso,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  modePillText: { fontSize: 11, fontWeight: "700", color: "#fffbeb" },
  groupPill: {
    backgroundColor: COLORS.surface,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  groupPillActive: {
    backgroundColor: COLORS.espresso,
    borderColor: COLORS.espresso,
  },
  groupText: { fontSize: 12, fontWeight: "700", color: COLORS.espresso },
  groupTextActive: { color: "#fffbeb" },
  cityPill: {
    backgroundColor: COLORS.surface,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cityPillActive: {
    backgroundColor: COLORS.caramel,
    borderColor: COLORS.caramel,
  },
  cityText: { fontSize: 12, fontWeight: "700", color: COLORS.espresso },
  cityTextActive: { color: "#ffffff" },
  sheet: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 16,
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 5,
    gap: 4,
  },
  badge: { fontSize: 11, fontWeight: "700", color: COLORS.caramel },
  title: { fontSize: 17, fontWeight: "800", color: COLORS.espresso },
  sub: { fontSize: 12, color: COLORS.muted },
});
