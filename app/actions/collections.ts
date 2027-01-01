"use server";

import { revalidatePath } from "next/cache";
import type { CafeCollection } from "@/lib/domain/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "./cafes";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function makeSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 24);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${base || "cafe-tour"}-${rand}`;
}

export async function createCafeCollectionAction(input: {
  title: string;
  description?: string;
  city_tag?: string;
}): Promise<ActionResult<CafeCollection>> {
  const title = input.title.trim();
  const description = (input.description ?? "").trim().slice(0, 300);
  const cityTag = (input.city_tag ?? "").trim().slice(0, 40);
  if (title.length < 2 || title.length > 80) {
    return { ok: false, error: "투어 제목을 2~80자로 입력해 주세요." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    const slug = makeSlug(title);
    return {
      ok: true,
      demoOnly: true,
      data: {
        id: `demo-col-${slug}`,
        user_id: "demo-user",
        title,
        description,
        city_tag: cityTag,
        share_slug: slug,
        is_public: true,
        created_at: new Date().toISOString(),
        items: [],
      },
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      ok: false,
      requiresAuth: true,
      error: "카페 투어 컬렉션을 만들려면 로그인해 주세요.",
    };
  }

  const shareSlug = makeSlug(title);
  const { data, error } = await supabase
    .from("cafe_collections")
    .insert({
      user_id: user.id,
      title,
      description,
      city_tag: cityTag,
      share_slug: shareSlug,
      is_public: true,
    })
    .select("id, user_id, title, description, city_tag, share_slug, is_public, created_at")
    .single();

  if (error || !data) {
    return {
      ok: false,
      error:
        error?.message ??
        "투어 컬렉션 생성에 실패했습니다. 최신 DB 마이그레이션을 확인해 주세요.",
    };
  }

  revalidatePath("/profile");
  revalidatePath("/cafe-map");

  return {
    ok: true,
    data: {
      id: data.id,
      user_id: data.user_id,
      title: data.title,
      description: data.description ?? "",
      city_tag: data.city_tag ?? "",
      share_slug: data.share_slug,
      is_public: data.is_public,
      created_at: data.created_at,
      items: [],
    },
  };
}

export async function addCafeToCollectionAction(
  collectionId: string,
  cafeId: string,
  note = ""
): Promise<ActionResult<null>> {
  if (!UUID_REGEX.test(collectionId) || !UUID_REGEX.test(cafeId)) {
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

  const { data: ownedCol } = await supabase
    .from("cafe_collections")
    .select("id")
    .eq("id", collectionId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!ownedCol) {
    return { ok: false, error: "본인의 투어 컬렉션에만 카페를 추가할 수 있습니다." };
  }

  const { error } = await supabase.from("cafe_collection_items").insert({
    collection_id: collectionId,
    cafe_id: cafeId,
    note: note.trim().slice(0, 240),
  });

  if (error && !error.message.includes("duplicate")) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/profile");
  revalidatePath("/cafe-map");
  return { ok: true, data: null };
}

export async function removeCafeFromCollectionAction(
  collectionId: string,
  cafeId: string
): Promise<ActionResult<null>> {
  if (!UUID_REGEX.test(collectionId) || !UUID_REGEX.test(cafeId)) {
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

  const { data: ownedCol } = await supabase
    .from("cafe_collections")
    .select("id")
    .eq("id", collectionId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!ownedCol) {
    return { ok: false, error: "본인의 투어 컬렉션에서만 카페를 삭제할 수 있습니다." };
  }

  const { error } = await supabase
    .from("cafe_collection_items")
    .delete()
    .eq("collection_id", collectionId)
    .eq("cafe_id", cafeId);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/profile");
  return { ok: true, data: null };
}

export async function deleteCafeCollectionAction(
  collectionId: string
): Promise<ActionResult<null>> {
  if (!UUID_REGEX.test(collectionId)) {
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
    .from("cafe_collections")
    .delete()
    .eq("id", collectionId)
    .eq("user_id", user.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/profile");
  return { ok: true, data: null };
}
