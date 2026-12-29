import { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { supabase } from "@/lib/supabase";
import { BREW_LABELS, COLORS } from "@/lib/theme";

interface MobilePost {
  id: string;
  title: string;
  content: string;
  brew_method: string;
  gear_tags: string[];
  like_count: number;
  recipe?: {
    dose_g?: number;
    water_ml?: number;
    water_temp_c?: number;
  };
}

const FALLBACK_POSTS: MobilePost[] = [
  {
    id: "m-post-1",
    title: "에티오피아 게뎁 워시드 V60 3단 추출 레시피",
    content:
      "92도 V60 1:16 비율로 추출하면 복숭아와 자스민 향미가 깔끔하게 살아납니다.",
    brew_method: "pour_over",
    gear_tags: ["Hario V60", "Comandante C40"],
    like_count: 34,
    recipe: { dose_g: 15, water_ml: 240, water_temp_c: 92 },
  },
  {
    id: "m-post-2",
    title: "브라질 옐로우 버번 홈 에스프레소 플랫화이트",
    content: "18g 인 / 34g 아웃 29초 추출에 60도 이하 마이크로폼 스팀 조합.",
    brew_method: "espresso",
    gear_tags: ["Flair 58", "Niche Zero"],
    like_count: 27,
    recipe: { dose_g: 18, water_ml: 34, water_temp_c: 93 },
  },
];

export default function HomeCafeScreen() {
  const [posts, setPosts] = useState<MobilePost[]>(FALLBACK_POSTS);
  const [refreshing, setRefreshing] = useState(false);

  const loadPosts = useCallback(async () => {
    if (!supabase) return;
    setRefreshing(true);
    const { data } = await supabase
      .from("homecafe_posts")
      .select("id, title, content, brew_method, gear_tags, like_count, recipe")
      .order("created_at", { ascending: false })
      .limit(30);

    if (data && data.length > 0) {
      setPosts(data as MobilePost[]);
    }
    setRefreshing(false);
  }, []);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.listContent}
      data={posts}
      keyExtractor={(item) => item.id}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={loadPosts} />
      }
      ListHeaderComponent={
        <View style={styles.hero}>
          <Text style={styles.heroBadge}>BrewAtlas Mobile</Text>
          <Text style={styles.heroTitle}>
            오늘 내린 홈카페 레시피부터{"\n"}전 세계 원두·카페 지도까지
          </Text>
          <Text style={styles.heroSub}>
            웹과 동일한 Supabase 계정에 실시간 동기화됩니다.
          </Text>
        </View>
      }
      renderItem={({ item }) => (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.methodBadge}>
              {BREW_LABELS[item.brew_method] ?? item.brew_method}
            </Text>
            <Text style={styles.likes}>♥ {item.like_count}</Text>
          </View>
          <Text style={styles.cardTitle}>{item.title}</Text>
          <Text style={styles.cardBody} numberOfLines={3}>
            {item.content}
          </Text>
          {item.recipe && (
            <View style={styles.metricsRow}>
              <Text style={styles.metricText}>
                원두 {item.recipe.dose_g ?? "-"}g
              </Text>
              <Text style={styles.metricText}>
                물 {item.recipe.water_ml ?? "-"}ml
              </Text>
              <Text style={styles.metricText}>
                온도 {item.recipe.water_temp_c ?? "-"}°C
              </Text>
            </View>
          )}
          {item.gear_tags?.length > 0 && (
            <View style={styles.tagRow}>
              {item.gear_tags.map((g) => (
                <Text key={g} style={styles.tag}>
                  {g}
                </Text>
              ))}
            </View>
          )}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  listContent: { padding: 16, gap: 14 },
  hero: {
    backgroundColor: COLORS.espresso,
    borderRadius: 22,
    padding: 20,
    marginBottom: 4,
  },
  heroBadge: {
    color: "#fde68a",
    fontSize: 11,
    fontWeight: "700",
    marginBottom: 6,
  },
  heroTitle: {
    color: "#fffbeb",
    fontSize: 20,
    fontWeight: "800",
    lineHeight: 28,
  },
  heroSub: {
    color: "#e7d8c9",
    fontSize: 12,
    marginTop: 6,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  methodBadge: {
    backgroundColor: "#fdf2e9",
    color: COLORS.caramel,
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: "hidden",
  },
  likes: { fontSize: 12, fontWeight: "700", color: COLORS.muted },
  cardTitle: { fontSize: 16, fontWeight: "700", color: COLORS.espresso },
  cardBody: { fontSize: 13, color: "#5f5248", lineHeight: 19 },
  metricsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: COLORS.background,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  metricText: { fontSize: 12, fontWeight: "700", color: COLORS.espresso },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tag: {
    backgroundColor: COLORS.surfaceMuted,
    color: "#5f5248",
    fontSize: 11,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    overflow: "hidden",
  },
});
