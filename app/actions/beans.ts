"use server";

import { revalidatePath } from "next/cache";
import { createBeanLogSchema, type CreateBeanLogInput } from "@/lib/domain/schemas";
import type {
  BeanInventoryStatus,
  BeanLog,
  BrewMethod,
  ProcessMethod,
  RoastLevel,
} from "@/lib/domain/types";
import { sanitizeHttpUrl } from "@/lib/security/url";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "./cafes";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function createBeanLogAction(
  input: CreateBeanLogInput & {
    origin_country_code?: string;
    origin_region_name?: string;
  }
): Promise<ActionResult<BeanLog>> {
  const parsed = createBeanLogSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "원두 입력값을 확인해 주세요.",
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
      error: "원두 기록을 저장하려면 먼저 로그인해 주세요.",
    };
  }

  // Resolve real origin UUID in Supabase if the UI passed a fallback slug id
  let resolvedOriginId = parsed.data.origin_id;
  if (!UUID_REGEX.test(resolvedOriginId)) {
    const query = supabase.from("coffee_origins").select("id").limit(1);
    if (input.origin_country_code && input.origin_region_name) {
      const { data: matched } = await query
        .eq("country_code", input.origin_country_code.toUpperCase())
        .eq("region_name", input.origin_region_name)
        .maybeSingle();
      if (matched?.id) {
        resolvedOriginId = matched.id;
      }
    }
    if (!UUID_REGEX.test(resolvedOriginId)) {
      const { data: fallbackOrigin } = await supabase
        .from("coffee_origins")
        .select("id")
        .limit(1)
        .maybeSingle();
      if (!fallbackOrigin?.id) {
        return {
          ok: false,
          error:
            "DB에 원두 산지 데이터가 없습니다. 먼저 `npm run seed:origins`를 실행해 주세요.",
        };
      }
      resolvedOriginId = fallbackOrigin.id;
    }
  }

  const corePayload = {
    user_id: user.id,
    origin_id: resolvedOriginId,
    roastery_cafe_id:
      parsed.data.roastery_cafe_id &&
      UUID_REGEX.test(parsed.data.roastery_cafe_id)
        ? parsed.data.roastery_cafe_id
        : null,
    bean_name: parsed.data.bean_name,
    roaster_name: parsed.data.roaster_name,
    process: parsed.data.process,
    roast_level: parsed.data.roast_level,
    variety: parsed.data.variety ?? null,
    flavor_notes: parsed.data.flavor_notes,
    acidity: parsed.data.acidity,
    sweetness: parsed.data.sweetness,
    body: parsed.data.body,
    balance: parsed.data.balance,
    rating: parsed.data.rating,
    brew_method: parsed.data.brew_method,
    memo: parsed.data.memo,
    photo_url: sanitizeHttpUrl(parsed.data.photo_url),
    is_public: parsed.data.is_public,
    tasted_at: parsed.data.tasted_at,
  };

  let { data, error } = await supabase
    .from("bean_logs")
    .insert({
      ...corePayload,
      roasted_at: parsed.data.roasted_at || null,
      inventory_status: parsed.data.inventory_status ?? "peak",
      remaining_grams: parsed.data.remaining_grams ?? null,
    })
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
    .single();

  // Graceful fallback if v2 inventory columns are not yet pushed to remote DB
  if (error && /roasted_at|inventory_status|remaining_grams/i.test(error.message)) {
    const fallback = await supabase
      .from("bean_logs")
      .insert(corePayload)
      .select(
        `
        id, user_id, origin_id, roastery_cafe_id, bean_name, roaster_name,
        process, roast_level, variety, flavor_notes, acidity, sweetness, body,
        balance, rating, brew_method, memo, photo_url, is_public, tasted_at,
        profiles:user_id (display_name, avatar_url),
        coffee_origins:origin_id (country_code, country_name_ko, region_name_ko)
      `
      )
      .single();
    data = fallback.data
      ? {
          ...fallback.data,
          roasted_at: parsed.data.roasted_at || null,
          inventory_status: parsed.data.inventory_status ?? "peak",
          remaining_grams: parsed.data.remaining_grams ?? null,
        }
      : null;
    error = fallback.error;
  }

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? "원두 기록 저장에 실패했습니다.",
    };
  }

  const profile = Array.isArray(data.profiles)
    ? data.profiles[0]
    : data.profiles;
  const origin = Array.isArray(data.coffee_origins)
    ? data.coffee_origins[0]
    : data.coffee_origins;

  revalidatePath("/beans");
  revalidatePath("/bean-map");
  revalidatePath("/profile");
  revalidatePath("/");

  return {
    ok: true,
    data: {
      id: data.id,
      user_id: data.user_id,
      author_name:
        profile?.display_name ??
        (user.user_metadata?.full_name as string | undefined) ??
        user.email?.split("@")[0] ??
        "내 기록",
      author_avatar_url:
        profile?.avatar_url ??
        (user.user_metadata?.avatar_url as string | undefined) ??
        null,
      origin_id: data.origin_id,
      origin_country_code: origin?.country_code ?? "ET",
      origin_country_ko: origin?.country_name_ko ?? "미지정",
      origin_region_ko: origin?.region_name_ko ?? "",
      roastery_cafe_id: data.roastery_cafe_id,
      bean_name: data.bean_name,
      roaster_name: data.roaster_name,
      process: data.process as ProcessMethod,
      roast_level: data.roast_level as RoastLevel,
      variety: data.variety,
      flavor_notes: data.flavor_notes ?? [],
      acidity: data.acidity,
      sweetness: data.sweetness,
      body: data.body,
      balance: data.balance,
      rating: Number(data.rating),
      brew_method: data.brew_method as BrewMethod,
      memo: data.memo ?? "",
      photo_url: data.photo_url,
      is_public: data.is_public,
      tasted_at: data.tasted_at,
      roasted_at: (data.roasted_at as string | null | undefined) ?? null,
      inventory_status:
        (data.inventory_status as BeanInventoryStatus | undefined) ?? "peak",
      remaining_grams:
        (data.remaining_grams as number | null | undefined) ?? null,
    },
  };
}

export async function updateBeanLogAction(
  beanLogId: string,
  input: CreateBeanLogInput & {
    origin_country_code?: string;
    origin_region_name?: string;
  }
): Promise<ActionResult<BeanLog>> {
  const parsed = createBeanLogSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "원두 입력값을 확인해 주세요.",
    };
  }

  if (!UUID_REGEX.test(beanLogId)) {
    return { ok: true, demoOnly: true };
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
      error: "원두 기록을 수정하려면 먼저 로그인해 주세요.",
    };
  }

  let resolvedOriginId = parsed.data.origin_id;
  if (!UUID_REGEX.test(resolvedOriginId)) {
    if (input.origin_country_code && input.origin_region_name) {
      const { data: matched } = await supabase
        .from("coffee_origins")
        .select("id")
        .eq("country_code", input.origin_country_code.toUpperCase())
        .eq("region_name", input.origin_region_name)
        .limit(1)
        .maybeSingle();
      if (matched?.id) resolvedOriginId = matched.id;
    }
  }

  const corePayload = {
    ...(UUID_REGEX.test(resolvedOriginId) ? { origin_id: resolvedOriginId } : {}),
    bean_name: parsed.data.bean_name,
    roaster_name: parsed.data.roaster_name,
    process: parsed.data.process,
    roast_level: parsed.data.roast_level,
    variety: parsed.data.variety ?? null,
    flavor_notes: parsed.data.flavor_notes,
    acidity: parsed.data.acidity,
    sweetness: parsed.data.sweetness,
    body: parsed.data.body,
    balance: parsed.data.balance,
    rating: parsed.data.rating,
    brew_method: parsed.data.brew_method,
    memo: parsed.data.memo,
    photo_url: sanitizeHttpUrl(parsed.data.photo_url),
    is_public: parsed.data.is_public,
    tasted_at: parsed.data.tasted_at,
  };

  let { data, error } = await supabase
    .from("bean_logs")
    .update({
      ...corePayload,
      roasted_at: parsed.data.roasted_at || null,
      inventory_status: parsed.data.inventory_status ?? "peak",
      remaining_grams: parsed.data.remaining_grams ?? null,
    })
    .eq("id", beanLogId)
    .eq("user_id", user.id)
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
    .single();

  if (error && /roasted_at|inventory_status|remaining_grams/i.test(error.message)) {
    const fallback = await supabase
      .from("bean_logs")
      .update(corePayload)
      .eq("id", beanLogId)
      .eq("user_id", user.id)
      .select(
        `
        id, user_id, origin_id, roastery_cafe_id, bean_name, roaster_name,
        process, roast_level, variety, flavor_notes, acidity, sweetness, body,
        balance, rating, brew_method, memo, photo_url, is_public, tasted_at,
        profiles:user_id (display_name, avatar_url),
        coffee_origins:origin_id (country_code, country_name_ko, region_name_ko)
      `
      )
      .single();
    data = fallback.data
      ? {
          ...fallback.data,
          roasted_at: parsed.data.roasted_at || null,
          inventory_status: parsed.data.inventory_status ?? "peak",
          remaining_grams: parsed.data.remaining_grams ?? null,
        }
      : null;
    error = fallback.error;
  }

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? "원두 기록 수정에 실패했습니다.",
    };
  }

  const profile = Array.isArray(data.profiles)
    ? data.profiles[0]
    : data.profiles;
  const origin = Array.isArray(data.coffee_origins)
    ? data.coffee_origins[0]
    : data.coffee_origins;

  revalidatePath("/beans");
  revalidatePath("/bean-map");
  revalidatePath("/profile");
  revalidatePath(`/users/${user.id}`);
  revalidatePath("/");

  return {
    ok: true,
    data: {
      id: data.id,
      user_id: data.user_id,
      author_name:
        profile?.display_name ??
        (user.user_metadata?.full_name as string | undefined) ??
        user.email?.split("@")[0] ??
        "내 기록",
      author_avatar_url:
        profile?.avatar_url ??
        (user.user_metadata?.avatar_url as string | undefined) ??
        null,
      origin_id: data.origin_id,
      origin_country_code: origin?.country_code ?? "ET",
      origin_country_ko: origin?.country_name_ko ?? "미지정",
      origin_region_ko: origin?.region_name_ko ?? "",
      roastery_cafe_id: data.roastery_cafe_id,
      bean_name: data.bean_name,
      roaster_name: data.roaster_name,
      process: data.process as ProcessMethod,
      roast_level: data.roast_level as RoastLevel,
      variety: data.variety,
      flavor_notes: data.flavor_notes ?? [],
      acidity: data.acidity,
      sweetness: data.sweetness,
      body: data.body,
      balance: data.balance,
      rating: Number(data.rating),
      brew_method: data.brew_method as BrewMethod,
      memo: data.memo ?? "",
      photo_url: data.photo_url,
      is_public: data.is_public,
      tasted_at: data.tasted_at,
      roasted_at: (data.roasted_at as string | null | undefined) ?? null,
      inventory_status:
        (data.inventory_status as BeanInventoryStatus | undefined) ?? "peak",
      remaining_grams:
        (data.remaining_grams as number | null | undefined) ?? null,
    },
  };
}

export async function updateBeanInventoryAction(
  beanLogId: string,
  updates: {
    inventory_status: BeanInventoryStatus;
    remaining_grams?: number | null;
  }
): Promise<ActionResult<null>> {
  if (!UUID_REGEX.test(beanLogId)) {
    return { ok: true, demoOnly: true, data: null };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: true, demoOnly: true, data: null };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, requiresAuth: true, error: "로그인이 필요합니다." };
  }

  const { error } = await supabase
    .from("bean_logs")
    .update({
      inventory_status: updates.inventory_status,
      remaining_grams: updates.remaining_grams ?? null,
    })
    .eq("id", beanLogId)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/beans");
  revalidatePath("/");
  return { ok: true, data: null };
}

export async function deleteBeanLogAction(
  beanLogId: string
): Promise<ActionResult<null>> {
  if (!UUID_REGEX.test(beanLogId)) {
    return { ok: true, demoOnly: true };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: true, demoOnly: true };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, requiresAuth: true, error: "로그인이 필요합니다." };
  }

  const { error } = await supabase
    .from("bean_logs")
    .delete()
    .eq("id", beanLogId)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/beans");
  revalidatePath("/bean-map");
  revalidatePath("/profile");

  return { ok: true, data: null };
}
