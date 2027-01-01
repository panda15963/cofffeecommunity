import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  buildSampleBeanMapStats,
  SAMPLE_BEAN_LOGS,
  SAMPLE_CAFES,
  SAMPLE_HOMECAFE_POSTS,
  SAMPLE_ORIGINS,
} from "./sample-data";
import type {
  BeanInventoryStatus,
  BeanLog,
  BeanMapOriginStat,
  BrewMethod,
  BrewRecipe,
  Cafe,
  CafeCollection,
  CoffeeOrigin,
  HomeCafePost,
  ProcessMethod,
  RoastLevel,
} from "./types";

export interface DataResult<T> {
  data: T;
  source: "supabase" | "demo";
}

export interface UserInteractions {
  likedPostIds: string[];
  savedPostIds: string[];
  savedCafeIds: string[];
  followingUserIds: string[];
}

export async function getCafeCount(): Promise<number> {
  if (!isSupabaseConfigured()) {
    return SAMPLE_CAFES.length;
  }

  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return SAMPLE_CAFES.length;

    const { count, error } = await supabase
      .from("cafes")
      .select("id", { count: "exact", head: true });

    if (error || !count || count === 0) {
      return SAMPLE_CAFES.length;
    }

    return count;
  } catch {
    return SAMPLE_CAFES.length;
  }
}

export async function getUserInteractions(): Promise<UserInteractions> {
  const empty: UserInteractions = {
    likedPostIds: [],
    savedPostIds: [],
    savedCafeIds: [],
    followingUserIds: [],
  };

  if (!isSupabaseConfigured()) return empty;

  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return empty;

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return empty;

    const [likesRes, bookmarksRes, followsRes] = await Promise.all([
      supabase
        .from("post_likes")
        .select("post_id")
        .eq("user_id", user.id),
      supabase
        .from("bookmarks")
        .select("target_type, target_id")
        .eq("user_id", user.id),
      supabase
        .from("user_follows")
        .select("following_id")
        .eq("follower_id", user.id),
    ]);

    const likedPostIds = (likesRes.data ?? []).map((r) => String(r.post_id));
    const savedPostIds: string[] = [];
    const savedCafeIds: string[] = [];

    for (const row of bookmarksRes.data ?? []) {
      if (row.target_type === "homecafe_post") {
        savedPostIds.push(String(row.target_id));
      } else if (row.target_type === "cafe") {
        savedCafeIds.push(String(row.target_id));
      }
    }

    const followingUserIds = followsRes.error
      ? []
      : (followsRes.data ?? []).map((r) => String(r.following_id));

    return { likedPostIds, savedPostIds, savedCafeIds, followingUserIds };
  } catch {
    return empty;
  }
}

export async function getCoffeeOrigins(): Promise<DataResult<CoffeeOrigin[]>> {
  if (!isSupabaseConfigured()) {
    return { data: SAMPLE_ORIGINS, source: "demo" };
  }

  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return { data: SAMPLE_ORIGINS, source: "demo" };

    const { data, error } = await supabase
      .from("coffee_origins")
      .select("*")
      .order("country_name_ko", { ascending: true });

    if (error || !data || data.length === 0) {
      return { data: SAMPLE_ORIGINS, source: "demo" };
    }

    const dbOrigins = data as CoffeeOrigin[];
    const seen = new Set(
      dbOrigins.map(
        (o) => `${o.country_code.toUpperCase()}:${o.region_name.toLowerCase()}`
      )
    );
    const merged = [
      ...dbOrigins,
      ...SAMPLE_ORIGINS.filter(
        (o) =>
          !seen.has(
            `${o.country_code.toUpperCase()}:${o.region_name.toLowerCase()}`
          )
      ),
    ];

    return { data: merged, source: "supabase" };
  } catch {
    return { data: SAMPLE_ORIGINS, source: "demo" };
  }
}

export async function getBeanLogs(): Promise<DataResult<BeanLog[]>> {
  if (!isSupabaseConfigured()) {
    return { data: SAMPLE_BEAN_LOGS, source: "demo" };
  }

  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return { data: SAMPLE_BEAN_LOGS, source: "demo" };

    let { data, error } = await supabase
      .from("bean_logs")
      .select(
        `
        id, user_id, origin_id, roastery_cafe_id, bean_name, roaster_name,
        process, roast_level, variety, flavor_notes, acidity, sweetness, body,
        balance, rating, brew_method, memo, photo_url, is_public, tasted_at,
        roasted_at, inventory_status, remaining_grams,
        profiles:user_id (display_name, avatar_url),
        coffee_origins:origin_id (country_code, country_name_ko, region_name_ko)
      `
      )
      .order("tasted_at", { ascending: false })
      .limit(100);

    if (error && /roasted_at|inventory_status|remaining_grams/i.test(error.message)) {
      const fallback = await supabase
        .from("bean_logs")
        .select(
          `
          id, user_id, origin_id, roastery_cafe_id, bean_name, roaster_name,
          process, roast_level, variety, flavor_notes, acidity, sweetness, body,
          balance, rating, brew_method, memo, photo_url, is_public, tasted_at,
          profiles:user_id (display_name, avatar_url),
          coffee_origins:origin_id (country_code, country_name_ko, region_name_ko)
        `
        )
        .order("tasted_at", { ascending: false })
        .limit(100);
      data = (fallback.data ?? []).map((r) => ({
        ...r,
        roasted_at: null,
        inventory_status: "peak",
        remaining_grams: null,
      }));
      error = fallback.error;
    }

    if (error || !data) {
      return { data: [], source: "supabase" };
    }

    if (data.length === 0) {
      return { data: [], source: "supabase" };
    }

    const mapped: BeanLog[] = data.map((row) => {
      const profile = Array.isArray(row.profiles)
        ? row.profiles[0]
        : row.profiles;
      const origin = Array.isArray(row.coffee_origins)
        ? row.coffee_origins[0]
        : row.coffee_origins;

      return {
        id: row.id,
        user_id: row.user_id,
        author_name: profile?.display_name ?? "Coffee Brewer",
        author_avatar_url: profile?.avatar_url ?? null,
        origin_id: row.origin_id,
        origin_country_code: origin?.country_code ?? "ET",
        origin_country_ko: origin?.country_name_ko ?? "미지정",
        origin_region_ko: origin?.region_name_ko ?? "",
        roastery_cafe_id: row.roastery_cafe_id,
        bean_name: row.bean_name,
        roaster_name: row.roaster_name,
        process: row.process as ProcessMethod,
        roast_level: row.roast_level as RoastLevel,
        variety: row.variety,
        flavor_notes: row.flavor_notes ?? [],
        acidity: row.acidity,
        sweetness: row.sweetness,
        body: row.body,
        balance: row.balance,
        rating: Number(row.rating),
        brew_method: row.brew_method as BrewMethod,
        memo: row.memo ?? "",
        photo_url: row.photo_url,
        is_public: row.is_public,
        tasted_at: row.tasted_at,
        roasted_at: (row.roasted_at as string | null | undefined) ?? null,
        inventory_status:
          (row.inventory_status as BeanInventoryStatus | undefined) ?? "peak",
        remaining_grams:
          (row.remaining_grams as number | null | undefined) ?? null,
      };
    });

    return { data: mapped, source: "supabase" };
  } catch {
    return { data: [], source: "supabase" };
  }
}

function mapCollectionRows(rows: Record<string, unknown>[]): CafeCollection[] {
  return rows.map((row) => {
    const profile = Array.isArray(row.profiles)
      ? (row.profiles[0] as { display_name?: string } | undefined)
      : (row.profiles as { display_name?: string } | null);
    const rawItems = (row.cafe_collection_items as Record<string, unknown>[] | null) ?? [];
    const items = rawItems
      .map((item) => {
        const rawCafe = Array.isArray(item.cafes)
          ? (item.cafes[0] as Record<string, unknown> | undefined)
          : (item.cafes as Record<string, unknown> | null);
        if (!rawCafe) return null;
        const cafe: Cafe = {
          id: String(rawCafe.id),
          name: String(rawCafe.name),
          country_code: String(rawCafe.country_code ?? "KR"),
          city: String(rawCafe.city ?? ""),
          address: String(rawCafe.address ?? ""),
          latitude: Number(rawCafe.latitude ?? 0),
          longitude: Number(rawCafe.longitude ?? 0),
          is_roastery: Boolean(rawCafe.is_roastery),
          tags: (rawCafe.tags as string[] | null) ?? [],
          description: String(rawCafe.description ?? ""),
          website_url: (rawCafe.website_url as string | null) ?? null,
          instagram_handle: (rawCafe.instagram_handle as string | null) ?? null,
          cover_photo_url: (rawCafe.cover_photo_url as string | null) ?? null,
          avg_rating: Number(rawCafe.avg_rating ?? 0),
          review_count: Number(rawCafe.review_count ?? 0),
        };
        return {
          id: String(item.id),
          cafe_id: String(item.cafe_id),
          note: String(item.note ?? ""),
          sort_order: Number(item.sort_order ?? 0),
          cafe,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    return {
      id: String(row.id),
      user_id: String(row.user_id),
      author_name: profile?.display_name ?? "Coffee Brewer",
      title: String(row.title),
      description: String(row.description ?? ""),
      city_tag: String(row.city_tag ?? ""),
      share_slug: String(row.share_slug),
      is_public: Boolean(row.is_public),
      created_at: String(row.created_at),
      items,
    };
  });
}

export async function getUserCafeCollections(): Promise<CafeCollection[]> {
  if (!isSupabaseConfigured()) return [];

  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return [];

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from("cafe_collections")
      .select(
        `
        id, user_id, title, description, city_tag, share_slug, is_public, created_at,
        profiles:user_id (display_name),
        cafe_collection_items (
          id, cafe_id, note, sort_order,
          cafes (
            id, name, country_code, city, address, latitude, longitude,
            is_roastery, tags, description, website_url, instagram_handle,
            cover_photo_url, avg_rating, review_count
          )
        )
      `
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20);

    if (error || !data) return [];
    return mapCollectionRows(data as unknown as Record<string, unknown>[]);
  } catch {
    return [];
  }
}

export async function getCafeCollectionBySlug(
  slug: string
): Promise<CafeCollection | null> {
  if (!isSupabaseConfigured()) return null;

  let decodedSlug = slug;
  try {
    decodedSlug = decodeURIComponent(slug);
  } catch {
    decodedSlug = slug;
  }

  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from("cafe_collections")
      .select(
        `
        id, user_id, title, description, city_tag, share_slug, is_public, created_at,
        profiles:user_id (display_name),
        cafe_collection_items (
          id, cafe_id, note, sort_order,
          cafes (
            id, name, country_code, city, address, latitude, longitude,
            is_roastery, tags, description, website_url, instagram_handle,
            cover_photo_url, avg_rating, review_count
          )
        )
      `
      )
      .eq("share_slug", decodedSlug)
      .maybeSingle();

    if (error || !data) return null;
    return mapCollectionRows([data as unknown as Record<string, unknown>])[0] ?? null;
  } catch {
    return null;
  }
}

export async function getBeanMapStats(
  userId?: string | null
): Promise<DataResult<BeanMapOriginStat[]>> {
  const isUuid =
    typeof userId === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      userId
    );

  if (!isSupabaseConfigured() || (userId && !isUuid)) {
    return { data: buildSampleBeanMapStats(Boolean(userId)), source: "demo" };
  }

  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return { data: buildSampleBeanMapStats(Boolean(userId)), source: "demo" };
    }

    const { data, error } = await supabase.rpc("get_bean_map_stats", {
      filter_user_id: isUuid ? userId : null,
    });

    if (error || !data || data.length === 0) {
      const zeroedAtlas: BeanMapOriginStat[] = SAMPLE_ORIGINS.map((origin) => ({
        origin_id: origin.id,
        country_code: origin.country_code,
        country_name: origin.country_name,
        country_name_ko: origin.country_name_ko,
        region_name: origin.region_name,
        region_name_ko: origin.region_name_ko,
        latitude: origin.latitude,
        longitude: origin.longitude,
        altitude_range: origin.altitude_range,
        log_count: 0,
        avg_rating: 0,
        top_flavors: origin.characteristic_notes,
      }));
      return { data: zeroedAtlas, source: "supabase" };
    }

    const mappedStats: BeanMapOriginStat[] = data.map(
      (row: Record<string, unknown>) => ({
        origin_id: String(row.origin_id),
        country_code: String(row.country_code),
        country_name: String(row.country_name),
        country_name_ko: String(row.country_name_ko),
        region_name: String(row.region_name),
        region_name_ko: String(row.region_name_ko),
        latitude: Number(row.latitude),
        longitude: Number(row.longitude),
        altitude_range: (row.altitude_range as string | null) ?? null,
        log_count: Number(row.log_count ?? 0),
        avg_rating: Number(row.avg_rating ?? 0),
        top_flavors: (row.top_flavors as string[] | null) ?? [],
      })
    );

    const seen = new Set(
      mappedStats.map(
        (o) => `${o.country_code.toUpperCase()}:${o.region_name.toLowerCase()}`
      )
    );
    const extraGlobalStats: BeanMapOriginStat[] = SAMPLE_ORIGINS.filter(
      (o) =>
        !seen.has(
          `${o.country_code.toUpperCase()}:${o.region_name.toLowerCase()}`
        )
    ).map((origin) => ({
      origin_id: origin.id,
      country_code: origin.country_code,
      country_name: origin.country_name,
      country_name_ko: origin.country_name_ko,
      region_name: origin.region_name,
      region_name_ko: origin.region_name_ko,
      latitude: origin.latitude,
      longitude: origin.longitude,
      altitude_range: origin.altitude_range,
      log_count: 0,
      avg_rating: 0,
      top_flavors: origin.characteristic_notes,
    }));

    return {
      data: [...mappedStats, ...extraGlobalStats],
      source: "supabase",
    };
  } catch {
    return { data: buildSampleBeanMapStats(Boolean(userId)), source: "demo" };
  }
}

export async function getHomeCafePosts(): Promise<DataResult<HomeCafePost[]>> {
  if (!isSupabaseConfigured()) {
    return { data: SAMPLE_HOMECAFE_POSTS, source: "demo" };
  }

  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return { data: SAMPLE_HOMECAFE_POSTS, source: "demo" };

    const { data, error } = await supabase
      .from("homecafe_posts")
      .select(
        `
        id, user_id, bean_log_id, title, content, brew_method, recipe,
        gear_tags, photos, like_count, comment_count, created_at,
        profiles:user_id (display_name, username, avatar_url),
        bean_logs:bean_log_id (bean_name, roaster_name)
      `
      )
      .order("created_at", { ascending: false })
      .limit(50);

    if (error || !data || data.length === 0) {
      return { data: [], source: "supabase" };
    }

    const mapped: HomeCafePost[] = data.map((row) => {
      const profile = Array.isArray(row.profiles)
        ? row.profiles[0]
        : row.profiles;
      const bean = Array.isArray(row.bean_logs)
        ? row.bean_logs[0]
        : row.bean_logs;

      return {
        id: row.id,
        user_id: row.user_id,
        author_name: profile?.display_name ?? "Coffee Brewer",
        author_username: profile?.username ?? "brewer",
        author_avatar_url: profile?.avatar_url ?? null,
        bean_log_id: row.bean_log_id,
        bean_summary: bean
          ? `${bean.bean_name} · ${bean.roaster_name}`
          : undefined,
        title: row.title,
        content: row.content,
        brew_method: row.brew_method as BrewMethod,
        recipe: (row.recipe ?? {}) as BrewRecipe,
        gear_tags: row.gear_tags ?? [],
        photos: row.photos ?? [],
        like_count: row.like_count ?? 0,
        comment_count: row.comment_count ?? 0,
        created_at: row.created_at,
      };
    });

    return { data: mapped, source: "supabase" };
  } catch {
    return { data: [], source: "supabase" };
  }
}

export interface PublicUserProfileData {
  id: string;
  display_name: string;
  username: string;
  bio: string;
  avatar_url: string | null;
  favorite_brew_method: BrewMethod | null;
  created_at: string | null;
  followerCount: number;
  followingCount: number;
  isFollowing: boolean;
  isSelf: boolean;
  posts: HomeCafePost[];
  beanLogs: BeanLog[];
  collections: CafeCollection[];
  originStats: BeanMapOriginStat[];
}

export async function getPublicUserProfile(
  userId: string
): Promise<PublicUserProfileData | null> {
  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      userId
    );

  // Fallback for sample/demo user profiles so clicking sample cards works cleanly
  if (!isSupabaseConfigured() || !isUuid) {
    const samplePosts = SAMPLE_HOMECAFE_POSTS.filter((p) => p.user_id === userId);
    const sampleLogs = SAMPLE_BEAN_LOGS.filter((l) => l.user_id === userId);
    if (samplePosts.length === 0 && sampleLogs.length === 0) return null;

    const firstPost = samplePosts[0];
    const firstLog = sampleLogs[0];
    const displayName =
      firstPost?.author_name ?? firstLog?.author_name ?? "Coffee Brewer";
    const username =
      firstPost?.author_username ??
      (displayName.toLowerCase().replace(/[^a-z0-9_]/g, "") || "brewer");

    return {
      id: userId,
      display_name: displayName,
      username,
      bio: "스페셜티 커피와 홈카페 추출을 기록하는 브루어입니다.",
      avatar_url: null,
      favorite_brew_method: firstPost?.brew_method ?? firstLog?.brew_method ?? "pour_over",
      created_at: firstPost?.created_at ?? null,
      followerCount: 12,
      followingCount: 8,
      isFollowing: false,
      isSelf: false,
      posts: samplePosts,
      beanLogs: sampleLogs,
      collections: [],
      originStats: buildSampleBeanMapStats(true),
    };
  }

  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return null;

    const [
      {
        data: { user: viewer },
      },
      profileRes,
    ] = await Promise.all([
      supabase.auth.getUser(),
      supabase
        .from("profiles")
        .select("id, display_name, username, bio, avatar_url, created_at")
        .eq("id", userId)
        .maybeSingle(),
    ]);

    if (profileRes.error || !profileRes.data) return null;
    const p = profileRes.data;

    const [
      postsRes,
      logsRes,
      collectionsRes,
      followersRes,
      followingRes,
      viewerFollowRes,
      originStatsRes,
    ] = await Promise.all([
      supabase
        .from("homecafe_posts")
        .select(
          `
          id, user_id, bean_log_id, title, content, brew_method, recipe,
          gear_tags, photos, like_count, comment_count, created_at,
          bean_logs:bean_log_id (bean_name, roaster_name)
        `
        )
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(30),
      supabase
        .from("bean_logs")
        .select(
          `
          id, user_id, origin_id, roastery_cafe_id, bean_name, roaster_name,
          process, roast_level, variety, flavor_notes, acidity, sweetness, body,
          balance, rating, brew_method, memo, photo_url, is_public, tasted_at,
          coffee_origins:origin_id (country_code, country_name_ko, region_name_ko)
        `
        )
        .eq("user_id", userId)
        .eq("is_public", true)
        .order("tasted_at", { ascending: false })
        .limit(50),
      supabase
        .from("cafe_collections")
        .select(
          `
          id, user_id, title, description, city_tag, share_slug, is_public, created_at,
          profiles:user_id (display_name),
          cafe_collection_items (
            id, cafe_id, note, sort_order,
            cafes (
              id, name, country_code, city, address, latitude, longitude,
              is_roastery, tags, description, website_url, instagram_handle,
              cover_photo_url, avg_rating, review_count
            )
          )
        `
        )
        .eq("user_id", userId)
        .eq("is_public", true)
        .order("created_at", { ascending: false })
        .limit(12),
      supabase
        .from("user_follows")
        .select("follower_id", { count: "exact", head: true })
        .eq("following_id", userId),
      supabase
        .from("user_follows")
        .select("following_id", { count: "exact", head: true })
        .eq("follower_id", userId),
      viewer && viewer.id !== userId
        ? supabase
            .from("user_follows")
            .select("follower_id")
            .eq("follower_id", viewer.id)
            .eq("following_id", userId)
            .maybeSingle()
        : Promise.resolve({ data: null, error: null }),
      getBeanMapStats(userId),
    ]);

    const displayName = p.display_name || p.username || "Coffee Brewer";
    const username = p.username || "brewer";

    const posts: HomeCafePost[] = (postsRes.data ?? []).map((row) => {
      const bean = Array.isArray(row.bean_logs)
        ? row.bean_logs[0]
        : row.bean_logs;
      return {
        id: row.id,
        user_id: row.user_id,
        author_name: displayName,
        author_username: username,
        bean_log_id: row.bean_log_id,
        bean_summary: bean
          ? `${bean.bean_name} · ${bean.roaster_name}`
          : undefined,
        title: row.title,
        content: row.content,
        brew_method: row.brew_method as BrewMethod,
        recipe: (row.recipe ?? {}) as BrewRecipe,
        gear_tags: row.gear_tags ?? [],
        photos: row.photos ?? [],
        like_count: row.like_count ?? 0,
        comment_count: row.comment_count ?? 0,
        created_at: row.created_at,
      };
    });

    const beanLogs: BeanLog[] = (logsRes.data ?? []).map((row) => {
      const origin = Array.isArray(row.coffee_origins)
        ? row.coffee_origins[0]
        : row.coffee_origins;
      return {
        id: row.id,
        user_id: row.user_id,
        author_name: displayName,
        origin_id: row.origin_id,
        origin_country_code: origin?.country_code ?? "ET",
        origin_country_ko: origin?.country_name_ko ?? "미지정",
        origin_region_ko: origin?.region_name_ko ?? "",
        roastery_cafe_id: row.roastery_cafe_id,
        bean_name: row.bean_name,
        roaster_name: row.roaster_name,
        process: row.process as ProcessMethod,
        roast_level: row.roast_level as RoastLevel,
        variety: row.variety,
        flavor_notes: row.flavor_notes ?? [],
        acidity: row.acidity,
        sweetness: row.sweetness,
        body: row.body,
        balance: row.balance,
        rating: Number(row.rating),
        brew_method: row.brew_method as BrewMethod,
        memo: row.memo ?? "",
        photo_url: row.photo_url,
        is_public: row.is_public,
        tasted_at: row.tasted_at,
      };
    });

    const collections = collectionsRes.error
      ? []
      : mapCollectionRows(
          (collectionsRes.data ?? []) as unknown as Record<string, unknown>[]
        );

    // Derive favorite brew method from the user's posts and bean logs
    const methodFreq = new Map<BrewMethod, number>();
    for (const post of posts) {
      methodFreq.set(
        post.brew_method,
        (methodFreq.get(post.brew_method) ?? 0) + 1
      );
    }
    for (const log of beanLogs) {
      methodFreq.set(
        log.brew_method,
        (methodFreq.get(log.brew_method) ?? 0) + 1
      );
    }
    const favoriteBrewMethod =
      Array.from(methodFreq.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ??
      null;

    return {
      id: p.id,
      display_name: displayName,
      username,
      bio: p.bio ?? "",
      avatar_url: p.avatar_url ?? null,
      favorite_brew_method: favoriteBrewMethod,
      created_at: p.created_at ?? null,
      followerCount: followersRes.error ? 0 : (followersRes.count ?? 0),
      followingCount: followingRes.error ? 0 : (followingRes.count ?? 0),
      isFollowing: Boolean(viewerFollowRes.data),
      isSelf: Boolean(viewer && viewer.id === userId),
      posts,
      beanLogs,
      collections,
      originStats: originStatsRes.data,
    };
  } catch {
    return null;
  }
}

export async function getPublicTourSlugs(): Promise<
  Array<{ share_slug: string; updated_at: string }>
> {
  if (!isSupabaseConfigured()) return [];
  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return [];
    const { data, error } = await supabase
      .from("cafe_collections")
      .select("share_slug, created_at")
      .eq("is_public", true)
      .order("created_at", { ascending: false })
      .limit(200);
    if (error || !data) return [];
    return data.map((row) => ({
      share_slug: String(row.share_slug),
      updated_at: String(row.created_at),
    }));
  } catch {
    return [];
  }
}
