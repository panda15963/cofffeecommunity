"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createCafeSchema } from "@/lib/domain/schemas";
import type { Cafe, CafeReview } from "@/lib/domain/types";
import {
  sanitizeHttpUrl,
  sanitizeHttpUrlList,
  sanitizeInstagramHandle,
} from "@/lib/security/url";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface ActionResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
  requiresAuth?: boolean;
  demoOnly?: boolean;
}

const createReviewSchema = z.object({
  cafe_id: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  content: z.string().min(2, "후기를 2자 이상 입력해 주세요.").max(1000),
  ordered_menus: z.array(z.string()).max(6).default([]),
  tags: z.array(z.string()).max(6).default([]),
  photos: z.array(z.string()).max(3).default([]),
  visited_at: z.string().optional(),
});

export async function saveCafeToCommunityAction(input: {
  name: string;
  country_code: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  is_roastery: boolean;
  tags: string[];
  description?: string;
  website_url?: string | null;
  instagram_handle?: string | null;
  external_source?: string | null;
  external_id?: string | null;
}): Promise<ActionResult<Cafe>> {
  const normalizedCountry =
    input.country_code && /^[A-Za-z]{2}$/.test(input.country_code)
      ? input.country_code.toUpperCase()
      : "KR";

  const parsed = createCafeSchema.safeParse({
    name: input.name,
    country_code: normalizedCountry,
    city: input.city || "Global",
    address: input.address || `${input.latitude}, ${input.longitude}`,
    latitude: input.latitude,
    longitude: input.longitude,
    is_roastery: input.is_roastery,
    tags: input.tags.filter((t) => t !== "실시간탐색").slice(0, 8),
    description: input.description ?? "",
    website_url: sanitizeHttpUrl(input.website_url),
    instagram_handle: sanitizeInstagramHandle(input.instagram_handle),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "카페 입력값을 확인해 주세요.",
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: true, demoOnly: true };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      ok: false,
      requiresAuth: true,
      error: "카페를 저장하려면 먼저 로그인해 주세요.",
    };
  }

  const payload = {
    name: parsed.data.name,
    country_code: parsed.data.country_code,
    city: parsed.data.city,
    address: parsed.data.address,
    latitude: parsed.data.latitude,
    longitude: parsed.data.longitude,
    is_roastery: parsed.data.is_roastery,
    tags:
      parsed.data.tags.length > 0
        ? parsed.data.tags
        : parsed.data.is_roastery
          ? ["스페셜티", "로스터리"]
          : ["스페셜티"],
    description: parsed.data.description,
    website_url: sanitizeHttpUrl(parsed.data.website_url),
    instagram_handle: sanitizeInstagramHandle(parsed.data.instagram_handle),
    created_by: user.id,
    external_source: input.external_source ?? null,
    external_id: input.external_id ?? null,
  };

  const query =
    payload.external_source && payload.external_id
      ? supabase
          .from("cafes")
          .upsert(payload, { onConflict: "external_source,external_id" })
          .select(
            "id, name, country_code, city, address, latitude, longitude, is_roastery, tags, description, website_url, instagram_handle, cover_photo_url, avg_rating, review_count"
          )
          .single()
      : supabase
          .from("cafes")
          .insert(payload)
          .select(
            "id, name, country_code, city, address, latitude, longitude, is_roastery, tags, description, website_url, instagram_handle, cover_photo_url, avg_rating, review_count"
          )
          .single();

  const { data, error } = await query;

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? "카페 저장에 실패했습니다.",
    };
  }

  revalidatePath("/cafe-map");
  revalidatePath("/");
  revalidatePath("/profile");

  return {
    ok: true,
    data: {
      ...data,
      avg_rating: Number(data.avg_rating ?? 0),
    } as Cafe,
  };
}

export async function getCafeReviewsAction(
  cafeId: string
): Promise<ActionResult<CafeReview[]>> {
  if (!UUID_REGEX.test(cafeId)) {
    return { ok: true, data: [] };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: true, data: [], demoOnly: true };
  }

  const { data, error } = await supabase
    .from("cafe_reviews")
    .select(
      `
      id, cafe_id, user_id, rating, content, ordered_menus, tags, photos, visited_at,
      profiles:user_id (display_name)
    `
    )
    .eq("cafe_id", cafeId)
    .order("created_at", { ascending: false })
    .limit(30);

  if (error || !data) {
    return { ok: false, error: error?.message ?? "리뷰를 불러오지 못했습니다." };
  }

  const mapped: CafeReview[] = data.map((row) => {
    const profile = Array.isArray(row.profiles)
      ? row.profiles[0]
      : row.profiles;
    return {
      id: row.id,
      cafe_id: row.cafe_id,
      user_id: row.user_id,
      author_name: profile?.display_name ?? "Coffee Brewer",
      rating: Number(row.rating),
      content: row.content,
      ordered_menus: row.ordered_menus ?? [],
      tags: row.tags ?? [],
      photos: row.photos ?? [],
      visited_at: row.visited_at,
    };
  });

  return { ok: true, data: mapped };
}

export async function createCafeReviewAction(input: {
  cafe_id: string;
  rating: number;
  content: string;
  ordered_menus?: string[];
  tags?: string[];
  photos?: string[];
  visited_at?: string;
}): Promise<ActionResult<CafeReview>> {
  const parsed = createReviewSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "리뷰 내용을 확인해 주세요.",
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: true, demoOnly: true };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      ok: false,
      requiresAuth: true,
      error: "방문 리뷰를 남기려면 먼저 로그인해 주세요.",
    };
  }

  if (!UUID_REGEX.test(parsed.data.cafe_id)) {
    return {
      ok: false,
      error: "먼저 이 카페를 커뮤니티 DB에 저장해 주세요.",
    };
  }

  const visitedDate =
    parsed.data.visited_at || new Date().toISOString().slice(0, 10);

  const { data, error } = await supabase
    .from("cafe_reviews")
    .insert({
      cafe_id: parsed.data.cafe_id,
      user_id: user.id,
      rating: parsed.data.rating,
      content: parsed.data.content,
      ordered_menus: parsed.data.ordered_menus,
      tags: parsed.data.tags,
      photos: sanitizeHttpUrlList(parsed.data.photos, 3),
      visited_at: visitedDate,
    })
    .select(
      `
      id, cafe_id, user_id, rating, content, ordered_menus, tags, photos, visited_at,
      profiles:user_id (display_name)
    `
    )
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? "리뷰 저장에 실패했습니다.",
    };
  }

  const profile = Array.isArray(data.profiles)
    ? data.profiles[0]
    : data.profiles;

  revalidatePath("/cafe-map");

  return {
    ok: true,
    data: {
      id: data.id,
      cafe_id: data.cafe_id,
      user_id: data.user_id,
      author_name:
        profile?.display_name ??
        (user.user_metadata?.full_name as string | undefined) ??
        user.email?.split("@")[0] ??
        "내 리뷰",
      rating: Number(data.rating),
      content: data.content,
      ordered_menus: data.ordered_menus ?? [],
      tags: data.tags ?? [],
      photos: data.photos ?? [],
      visited_at: data.visited_at,
    },
  };
}
