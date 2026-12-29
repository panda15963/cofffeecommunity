import { useEffect, useRef, useState } from "react";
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

interface MobileOrigin {
  id: string;
  country_name_ko: string;
  region_name_ko: string;
  latitude: number;
  longitude: number;
  altitude_range: string | null;
  characteristic_notes: string[];
}

interface MobileFarm {
  id: string;
  name_ko: string;
  country_name_ko: string;
  region_name_ko: string;
  latitude: number;
  longitude: number;
  elevation: string;
  varieties: string[];
}

const ICONIC_FARMS: MobileFarm[] = [
  {
    id: "farm-pa-esmeralda",
    name_ko: "아시엔다 라 에스메랄다",
    country_name_ko: "파나마",
    region_name_ko: "보케테",
    latitude: 8.804,
    longitude: -82.404,
    elevation: "1,600 - 1,850m",
    varieties: ["Geisha", "Catuai"],
  },
  {
    id: "farm-co-el-paraiso",
    name_ko: "핀카 엘 파라이소",
    country_name_ko: "콜롬비아",
    region_name_ko: "카우카",
    latitude: 2.664,
    longitude: -76.554,
    elevation: "1,930m",
    varieties: ["Pink Bourbon", "Geisha"],
  },
  {
    id: "farm-et-gesha-village",
    name_ko: "게샤 빌리지 에스테이트",
    country_name_ko: "에티오피아",
    region_name_ko: "벤치 마지",
    latitude: 6.535,
    longitude: 35.421,
    elevation: "1,909 - 2,069m",
    varieties: ["Gori Gesha", "Gesha 1931"],
  },
  {
    id: "farm-us-greenwell",
    name_ko: "그린웰 팜스 (코나)",
    country_name_ko: "미국(하와이)",
    region_name_ko: "코나",
    latitude: 19.524,
    longitude: -155.922,
    elevation: "460 - 610m",
    varieties: ["Kona Typica"],
  },
];

const FALLBACK_ORIGINS: MobileOrigin[] = [
  {
    id: "et-yirgacheffe",
    country_name_ko: "에티오피아",
    region_name_ko: "예가체프",
    latitude: 6.162,
    longitude: 38.2058,
    altitude_range: "1,800 - 2,200m",
    characteristic_notes: ["자스민", "베르가못", "복숭아"],
  },
  {
    id: "co-huila",
    country_name_ko: "콜롬비아",
    region_name_ko: "우일라",
    latitude: 2.5359,
    longitude: -75.5277,
    altitude_range: "1,500 - 2,000m",
    characteristic_notes: ["카라멜", "빨간사과", "베리"],
  },
  {
    id: "pa-boquete",
    country_name_ko: "파나마",
    region_name_ko: "보케테",
    latitude: 8.7802,
    longitude: -82.4414,
    altitude_range: "1,500 - 2,000m",
    characteristic_notes: ["자스민", "베르가못", "꿀"],
  },
];

export default function BeanMapScreen() {
  const mapRef = useRef<MapView | null>(null);
  const [mapType, setMapType] = useState<MapType>("hybrid");
  const [origins, setOrigins] = useState<MobileOrigin[]>(FALLBACK_ORIGINS);
  const [selectedOrigin, setSelectedOrigin] = useState<MobileOrigin | null>(
    FALLBACK_ORIGINS[0]
  );
  const [selectedFarm, setSelectedFarm] = useState<MobileFarm | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase
      .from("coffee_origins")
      .select(
        "id, country_name_ko, region_name_ko, latitude, longitude, altitude_range, characteristic_notes"
      )
      .limit(200)
      .then(({ data }) => {
        if (data && data.length > 0) {
          const rows = data as MobileOrigin[];
          setOrigins(rows);
          setSelectedOrigin(rows[0]);
        }
      });
  }, []);

  function focusFarm(farm: MobileFarm) {
    setSelectedFarm(farm);
    setMapType("hybrid");
    mapRef.current?.animateToRegion(
      {
        latitude: farm.latitude,
        longitude: farm.longitude,
        latitudeDelta: 0.02,
        longitudeDelta: 0.02,
      },
      700
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        mapType={mapType}
        initialRegion={{
          latitude: 6,
          longitude: 20,
          latitudeDelta: 65,
          longitudeDelta: 90,
        }}
      >
        {origins.map((origin) => (
          <Marker
            key={origin.id}
            coordinate={{
              latitude: origin.latitude,
              longitude: origin.longitude,
            }}
            pinColor={COLORS.origin}
            title={`${origin.country_name_ko} · ${origin.region_name_ko}`}
            description={origin.characteristic_notes.join(", ")}
            onPress={() => {
              setSelectedFarm(null);
              setSelectedOrigin(origin);
            }}
          />
        ))}

        {ICONIC_FARMS.map((farm) => (
          <Marker
            key={farm.id}
            coordinate={{
              latitude: farm.latitude,
              longitude: farm.longitude,
            }}
            pinColor="#d97706"
            title={farm.name_ko}
            description={`${farm.country_name_ko} · ${farm.elevation}`}
            onPress={() => focusFarm(farm)}
          />
        ))}
      </MapView>

      {/* Top Farm Quick Jumps + Satellite Toggle */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.topStrip}
        contentContainerStyle={styles.topStripContent}
      >
        <TouchableOpacity
          style={styles.modePill}
          onPress={() =>
            setMapType((t) => (t === "hybrid" ? "standard" : "hybrid"))
          }
        >
          <Text style={styles.modeText}>
            {mapType === "hybrid" ? "위성 ON" : "기본 지도"}
          </Text>
        </TouchableOpacity>
        {ICONIC_FARMS.map((farm) => (
          <TouchableOpacity
            key={farm.id}
            style={styles.farmPill}
            onPress={() => focusFarm(farm)}
          >
            <Text style={styles.farmText}>{farm.name_ko}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {selectedFarm ? (
        <View style={styles.sheet}>
          <Text style={styles.farmBadge}>
            실제 재배 농장 · {selectedFarm.country_name_ko} ·{" "}
            {selectedFarm.region_name_ko}
          </Text>
          <Text style={styles.title}>{selectedFarm.name_ko}</Text>
          <Text style={styles.sub}>해발 {selectedFarm.elevation}</Text>
          <View style={styles.tagRow}>
            {selectedFarm.varieties.map((v) => (
              <Text key={v} style={styles.tag}>
                {v}
              </Text>
            ))}
          </View>
        </View>
      ) : (
        selectedOrigin && (
          <View style={styles.sheet}>
            <Text style={styles.badge}>
              전 세계 원두 산지 · {origins.length}곳
            </Text>
            <Text style={styles.title}>
              {selectedOrigin.country_name_ko} · {selectedOrigin.region_name_ko}
            </Text>
            {selectedOrigin.altitude_range ? (
              <Text style={styles.sub}>
                고도 {selectedOrigin.altitude_range}
              </Text>
            ) : null}
            <View style={styles.tagRow}>
              {selectedOrigin.characteristic_notes.map((note) => (
                <Text key={note} style={styles.tag}>
                  #{note}
                </Text>
              ))}
            </View>
          </View>
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  map: { flex: 1 },
  topStrip: {
    position: "absolute",
    top: 12,
    left: 0,
    right: 0,
  },
  topStripContent: {
    paddingHorizontal: 14,
    gap: 8,
  },
  modePill: {
    backgroundColor: COLORS.origin,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  modeText: { fontSize: 11, fontWeight: "700", color: "#ffffff" },
  farmPill: {
    backgroundColor: COLORS.surface,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: "#f59e0b",
  },
  farmText: { fontSize: 12, fontWeight: "700", color: COLORS.espresso },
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
  badge: { fontSize: 11, fontWeight: "700", color: COLORS.origin },
  farmBadge: { fontSize: 11, fontWeight: "700", color: "#b45309" },
  title: { fontSize: 17, fontWeight: "800", color: COLORS.espresso },
  sub: { fontSize: 12, color: COLORS.muted },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 6 },
  tag: {
    backgroundColor: COLORS.emeraldSoft,
    color: COLORS.origin,
    fontSize: 11,
    fontWeight: "600",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: "hidden",
  },
});
