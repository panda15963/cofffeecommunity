import { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { supabase } from "@/lib/supabase";
import { COLORS, PROCESS_LABELS } from "@/lib/theme";

interface MobileBeanLog {
  id: string;
  bean_name: string;
  roaster_name: string;
  process: string;
  flavor_notes: string[];
  rating: number;
  memo: string;
  tasted_at: string;
}

const FALLBACK_BEANS: MobileBeanLog[] = [
  {
    id: "m-bean-1",
    bean_name: "Gedeb Worka Sakaro Washed",
    roaster_name: "La Cabra",
    process: "washed",
    flavor_notes: ["자스민", "베르가못", "복숭아"],
    rating: 4.8,
    memo: "식으면서 백도 단맛이 또렷하게 살아나는 화사한 에티오피아.",
    tasted_at: "2026-12-22",
  },
  {
    id: "m-bean-2",
    bean_name: "Finca Hartmann Geisha Natural",
    roaster_name: "KOFFEE MAMEYA",
    process: "natural",
    flavor_notes: ["자스민", "열대과일", "꿀"],
    rating: 5.0,
    memo: "향수 같은 플로럴 아로마와 긴 여운.",
    tasted_at: "2026-12-18",
  },
];

export default function BeansScreen() {
  const [beans, setBeans] = useState<MobileBeanLog[]>(FALLBACK_BEANS);
  const [refreshing, setRefreshing] = useState(false);

  const loadBeans = useCallback(async () => {
    if (!supabase) return;
    setRefreshing(true);
    const { data } = await supabase
      .from("bean_logs")
      .select(
        "id, bean_name, roaster_name, process, flavor_notes, rating, memo, tasted_at"
      )
      .order("tasted_at", { ascending: false })
      .limit(40);

    if (data && data.length > 0) {
      setBeans(
        data.map((row) => ({
          ...row,
          rating: Number(row.rating ?? 0),
          flavor_notes: row.flavor_notes ?? [],
          memo: row.memo ?? "",
        }))
      );
    }
    setRefreshing(false);
  }, []);

  useEffect(() => {
    loadBeans();
  }, [loadBeans]);

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.listContent}
      data={beans}
      keyExtractor={(item) => item.id}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={loadBeans} />
      }
      renderItem={({ item }) => (
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.processBadge}>
              {PROCESS_LABELS[item.process] ?? item.process}
            </Text>
            <Text style={styles.rating}>★ {item.rating.toFixed(1)}</Text>
          </View>
          <Text style={styles.title}>{item.bean_name}</Text>
          <Text style={styles.roaster}>
            {item.roaster_name} · {item.tasted_at}
          </Text>
          <View style={styles.tagRow}>
            {item.flavor_notes.map((f) => (
              <Text key={f} style={styles.flavorTag}>
                #{f}
              </Text>
            ))}
          </View>
          {item.memo ? <Text style={styles.memo}>{item.memo}</Text> : null}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  listContent: { padding: 16, gap: 12 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  processBadge: {
    backgroundColor: COLORS.emeraldSoft,
    color: COLORS.origin,
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: "hidden",
  },
  rating: { fontSize: 13, fontWeight: "800", color: COLORS.caramel },
  title: { fontSize: 16, fontWeight: "700", color: COLORS.espresso },
  roaster: { fontSize: 12, color: COLORS.muted },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 2 },
  flavorTag: {
    backgroundColor: COLORS.surfaceMuted,
    color: COLORS.espresso,
    fontSize: 11,
    fontWeight: "600",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: "hidden",
  },
  memo: { fontSize: 12, color: "#5f5248", lineHeight: 18, marginTop: 2 },
});
