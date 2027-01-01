import type { SupabaseClient, User } from "@supabase/supabase-js";
import {
  BEAN_REWARD_RULES,
  buildBeanEconomySnapshot,
  parseStoredBeanEconomy,
  resolveBrewerTier,
  type ActivityCounts,
  type BeanEconomySnapshot,
  type LeaderboardBrewer,
} from "./beansEconomy";

export async function fetchUserActivityCounts(
  supabase: SupabaseClient,
  userId: string
): Promise<ActivityCounts> {
  const [postsRes, commentsRes, beansRes, reviewsRes] = await Promise.all([
    supabase
      .from("homecafe_posts")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId),
    supabase
      .from("post_comments")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId),
    supabase
      .from("bean_logs")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId),
    supabase
      .from("cafe_reviews")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId),
  ]);

  return {
    posts: postsRes.count ?? 0,
    comments: commentsRes.count ?? 0,
    beanLogs: beansRes.count ?? 0,
    cafeReviews: reviewsRes.count ?? 0,
  };
}

export async function getUserBeanEconomySnapshot(
  supabase: SupabaseClient | null,
  user: User | null
): Promise<BeanEconomySnapshot | null> {
  if (!supabase || !user) return null;

  // Read strictly from server-controlled app_metadata (never client-writable user_metadata)
  const stored = parseStoredBeanEconomy(
    (user.app_metadata as Record<string, unknown> | undefined)?.bean_economy
  );
  const counts = await fetchUserActivityCounts(supabase, user.id);

  return buildBeanEconomySnapshot(stored, counts);
}

/**
 * Aggregates real community contributions across posts, bean logs, reviews, and comments
 * to surface the top active brewers without exposing private user data.
 */
export async function getCommunityLeaderboard(
  supabase: SupabaseClient | null,
  limit = 5
): Promise<LeaderboardBrewer[]> {
  if (!supabase) return [];

  const [postsRes, beansRes, reviewsRes, commentsRes] = await Promise.all([
    supabase.from("homecafe_posts").select("user_id").limit(500),
    supabase.from("bean_logs").select("user_id").eq("is_public", true).limit(500),
    supabase.from("cafe_reviews").select("user_id").limit(500),
    supabase.from("post_comments").select("user_id").limit(500),
  ]);

  const bucket = new Map<
    string,
    { posts: number; beanLogs: number; reviews: number; comments: number }
  >();

  const bump = (
    userId: string | null | undefined,
    field: "posts" | "beanLogs" | "reviews" | "comments"
  ) => {
    if (!userId) return;
    const entry = bucket.get(userId) ?? {
      posts: 0,
      beanLogs: 0,
      reviews: 0,
      comments: 0,
    };
    entry[field] += 1;
    bucket.set(userId, entry);
  };

  for (const row of postsRes.data ?? []) bump(row.user_id, "posts");
  for (const row of beansRes.data ?? []) bump(row.user_id, "beanLogs");
  for (const row of reviewsRes.data ?? []) bump(row.user_id, "reviews");
  for (const row of commentsRes.data ?? []) bump(row.user_id, "comments");

  const ranked = Array.from(bucket.entries())
    .map(([userId, counts]) => {
      const points =
        counts.posts * BEAN_REWARD_RULES.post +
        counts.beanLogs * BEAN_REWARD_RULES.beanLog +
        counts.reviews * BEAN_REWARD_RULES.cafeReview +
        counts.comments * BEAN_REWARD_RULES.comment;
      return { userId, counts, points };
    })
    .filter((row) => row.points > 0)
    .sort((a, b) => b.points - a.points)
    .slice(0, limit);

  if (ranked.length === 0) return [];

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name, username, avatar_url")
    .in(
      "id",
      ranked.map((r) => r.userId)
    );

  const profileMap = new Map(
    (profiles ?? []).map((p) => [p.id as string, p])
  );

  return ranked.map((r) => {
    const p = profileMap.get(r.userId);
    const { tier } = resolveBrewerTier(r.points);
    return {
      userId: r.userId,
      displayName: (p?.display_name as string | undefined) ?? "브루어",
      username: (p?.username as string | undefined) ?? "brewer",
      avatarUrl: (p?.avatar_url as string | null | undefined) ?? null,
      points: r.points,
      postsCount: r.counts.posts,
      beanLogsCount: r.counts.beanLogs,
      commentsCount: r.counts.comments,
      tier,
    };
  });
}
