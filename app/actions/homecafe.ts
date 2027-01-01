"use server";

import { revalidatePath } from "next/cache";
import { createHomeCafePostSchema } from "@/lib/domain/schemas";
import type { BrewMethod, BrewRecipe, HomeCafePost } from "@/lib/domain/types";
import { sanitizeHttpUrlList } from "@/lib/security/url";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "./cafes";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface PostCommentItem {
  id: string;
  post_id: string;
  user_id: string;
  author_name: string;
  author_avatar_url?: string | null;
  content: string;
  created_at: string;
}

export async function createHomeCafePostAction(input: {
  title: string;
  content: string;
  brew_method: BrewMethod;
  bean_log_id?: string | null;
  gear_tags: string[];
  photos?: string[];
  recipe: BrewRecipe;
}): Promise<ActionResult<HomeCafePost>> {
  const parsed = createHomeCafePostSchema.safeParse({
    title: input.title,
    content: input.content,
    brew_method: input.brew_method,
    bean_log_id: input.bean_log_id ?? null,
    gear_tags: input.gear_tags,
    recipe: {
      category: input.recipe.category,
      dose_g: input.recipe.dose_g,
      water_ml: input.recipe.water_ml,
      water_temp_c: input.recipe.water_temp_c,
      grind_size: input.recipe.grind_size,
      total_time_sec: input.recipe.total_time_sec,
    },
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "레시피 입력값을 확인해 주세요.",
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
      error: "홈카페 레시피를 등록하려면 먼저 로그인해 주세요.",
    };
  }

  const safeBeanLogId =
    parsed.data.bean_log_id && UUID_REGEX.test(parsed.data.bean_log_id)
      ? parsed.data.bean_log_id
      : null;

  const safeRecipe: BrewRecipe = {
    category: parsed.data.recipe.category,
    dose_g: parsed.data.recipe.dose_g,
    water_ml: parsed.data.recipe.water_ml,
    water_temp_c: parsed.data.recipe.water_temp_c,
    grind_size: parsed.data.recipe.grind_size,
    total_time_sec: parsed.data.recipe.total_time_sec,
    steps: Array.isArray(input.recipe.steps) ? input.recipe.steps : undefined,
  };

  const { data, error } = await supabase
    .from("homecafe_posts")
    .insert({
      user_id: user.id,
      bean_log_id: safeBeanLogId,
      title: parsed.data.title,
      content: parsed.data.content,
      brew_method: parsed.data.brew_method,
      recipe: safeRecipe,
      gear_tags: parsed.data.gear_tags,
      photos: sanitizeHttpUrlList(input.photos, 3),
    })
    .select(
      `
      id, user_id, bean_log_id, title, content, brew_method, recipe,
      gear_tags, photos, like_count, comment_count, created_at,
      profiles:user_id (display_name, username, avatar_url),
      bean_logs:bean_log_id (bean_name, roaster_name)
    `
    )
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? "레시피 저장에 실패했습니다.",
    };
  }

  const profile = Array.isArray(data.profiles)
    ? data.profiles[0]
    : data.profiles;
  const bean = Array.isArray(data.bean_logs)
    ? data.bean_logs[0]
    : data.bean_logs;

  revalidatePath("/");
  revalidatePath("/profile");
  revalidatePath(`/users/${user.id}`);

  return {
    ok: true,
    data: {
      id: data.id,
      user_id: data.user_id,
      author_name:
        profile?.display_name ??
        (user.user_metadata?.full_name as string | undefined) ??
        user.email?.split("@")[0] ??
        "브루어",
      author_username:
        profile?.username ?? user.email?.split("@")[0] ?? "brewer",
      author_avatar_url:
        profile?.avatar_url ??
        (user.user_metadata?.avatar_url as string | undefined) ??
        null,
      bean_log_id: data.bean_log_id,
      bean_summary: bean ? `${bean.bean_name} · ${bean.roaster_name}` : undefined,
      title: data.title,
      content: data.content,
      brew_method: data.brew_method as BrewMethod,
      recipe: (data.recipe ?? {}) as BrewRecipe,
      gear_tags: data.gear_tags ?? [],
      photos: data.photos ?? [],
      like_count: data.like_count ?? 0,
      comment_count: data.comment_count ?? 0,
      created_at: data.created_at,
    },
  };
}

export async function updateHomeCafePostAction(
  postId: string,
  input: {
    title: string;
    content: string;
    brew_method: BrewMethod;
    bean_log_id?: string | null;
    gear_tags: string[];
    photos?: string[];
    recipe: BrewRecipe;
  }
): Promise<ActionResult<HomeCafePost>> {
  const parsed = createHomeCafePostSchema.safeParse({
    title: input.title,
    content: input.content,
    brew_method: input.brew_method,
    bean_log_id: input.bean_log_id ?? null,
    gear_tags: input.gear_tags,
    recipe: {
      category: input.recipe.category,
      dose_g: input.recipe.dose_g,
      water_ml: input.recipe.water_ml,
      water_temp_c: input.recipe.water_temp_c,
      grind_size: input.recipe.grind_size,
      total_time_sec: input.recipe.total_time_sec,
    },
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "레시피 입력값을 확인해 주세요.",
    };
  }

  if (!UUID_REGEX.test(postId)) {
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
      error: "게시글을 수정하려면 먼저 로그인해 주세요.",
    };
  }

  const safeBeanLogId =
    parsed.data.bean_log_id && UUID_REGEX.test(parsed.data.bean_log_id)
      ? parsed.data.bean_log_id
      : null;

  // Preserve server-controlled economy fields (tip_beans, accepted_comment_id) when editing
  const { data: existingPost } = await supabase
    .from("homecafe_posts")
    .select("recipe")
    .eq("id", postId)
    .eq("user_id", user.id)
    .maybeSingle();

  const existingRecipe = (existingPost?.recipe ?? {}) as BrewRecipe;
  const mergedRecipe: BrewRecipe = {
    category: parsed.data.recipe.category,
    dose_g: parsed.data.recipe.dose_g,
    water_ml: parsed.data.recipe.water_ml,
    water_temp_c: parsed.data.recipe.water_temp_c,
    grind_size: parsed.data.recipe.grind_size,
    total_time_sec: parsed.data.recipe.total_time_sec,
    steps: Array.isArray(input.recipe.steps) ? input.recipe.steps : undefined,
    ...(typeof existingRecipe.tip_beans === "number"
      ? { tip_beans: existingRecipe.tip_beans }
      : {}),
    ...(existingRecipe.accepted_comment_id
      ? { accepted_comment_id: existingRecipe.accepted_comment_id }
      : {}),
  };

  const { data, error } = await supabase
    .from("homecafe_posts")
    .update({
      bean_log_id: safeBeanLogId,
      title: parsed.data.title,
      content: parsed.data.content,
      brew_method: parsed.data.brew_method,
      recipe: mergedRecipe,
      gear_tags: parsed.data.gear_tags,
      photos: sanitizeHttpUrlList(input.photos, 3),
    })
    .eq("id", postId)
    .eq("user_id", user.id)
    .select(
      `
      id, user_id, bean_log_id, title, content, brew_method, recipe,
      gear_tags, photos, like_count, comment_count, created_at,
      profiles:user_id (display_name, username, avatar_url),
      bean_logs:bean_log_id (bean_name, roaster_name)
    `
    )
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? "레시피 수정에 실패했습니다.",
    };
  }

  const profile = Array.isArray(data.profiles)
    ? data.profiles[0]
    : data.profiles;
  const bean = Array.isArray(data.bean_logs)
    ? data.bean_logs[0]
    : data.bean_logs;

  revalidatePath("/");
  revalidatePath("/profile");
  revalidatePath(`/users/${user.id}`);

  return {
    ok: true,
    data: {
      id: data.id,
      user_id: data.user_id,
      author_name:
        profile?.display_name ??
        (user.user_metadata?.full_name as string | undefined) ??
        user.email?.split("@")[0] ??
        "브루어",
      author_username:
        profile?.username ?? user.email?.split("@")[0] ?? "brewer",
      author_avatar_url:
        profile?.avatar_url ??
        (user.user_metadata?.avatar_url as string | undefined) ??
        null,
      bean_log_id: data.bean_log_id,
      bean_summary: bean ? `${bean.bean_name} · ${bean.roaster_name}` : undefined,
      title: data.title,
      content: data.content,
      brew_method: data.brew_method as BrewMethod,
      recipe: (data.recipe ?? {}) as BrewRecipe,
      gear_tags: data.gear_tags ?? [],
      photos: data.photos ?? [],
      like_count: data.like_count ?? 0,
      comment_count: data.comment_count ?? 0,
      created_at: data.created_at,
    },
  };
}

export async function deleteHomeCafePostAction(
  postId: string
): Promise<ActionResult<null>> {
  if (!UUID_REGEX.test(postId)) {
    return { ok: true, demoOnly: true, data: null };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: true, demoOnly: true, data: null };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      ok: false,
      requiresAuth: true,
      error: "게시글을 삭제하려면 로그인해 주세요.",
    };
  }

  const { error } = await supabase
    .from("homecafe_posts")
    .delete()
    .eq("id", postId)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/profile");
  revalidatePath(`/users/${user.id}`);
  return { ok: true, data: null };
}

export async function togglePostLikeAction(
  postId: string,
  currentlyLiked: boolean
): Promise<ActionResult<{ liked: boolean }>> {
  if (!UUID_REGEX.test(postId)) {
    return { ok: true, demoOnly: true, data: { liked: !currentlyLiked } };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: true, demoOnly: true, data: { liked: !currentlyLiked } };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      ok: false,
      requiresAuth: true,
      error: "좋아요를 누르려면 로그인해 주세요.",
    };
  }

  if (currentlyLiked) {
    const { error } = await supabase
      .from("post_likes")
      .delete()
      .eq("post_id", postId)
      .eq("user_id", user.id);
    if (error) return { ok: false, error: error.message };
  } else {
    const { error } = await supabase
      .from("post_likes")
      .insert({ post_id: postId, user_id: user.id });
    if (error && !error.message.includes("duplicate")) {
      return { ok: false, error: error.message };
    }

    // Best-effort like notification
    try {
      const { data: targetPost } = await supabase
        .from("homecafe_posts")
        .select("user_id, title")
        .eq("id", postId)
        .maybeSingle();
      if (targetPost && targetPost.user_id !== user.id) {
        const actorName =
          (user.user_metadata?.full_name as string | undefined) ||
          user.email?.split("@")[0] ||
          "브루어";
        await supabase.from("notifications").insert({
          user_id: targetPost.user_id,
          actor_id: user.id,
          type: "like",
          post_id: postId,
          message: `${actorName}님이 "${String(targetPost.title ?? "").slice(0, 80)}" 게시글을 좋아합니다.`.slice(
            0,
            195
          ),
        });
      }
    } catch {
      // ignore if notifications table not migrated yet
    }
  }

  revalidatePath("/");
  return { ok: true, data: { liked: !currentlyLiked } };
}

export async function toggleBookmarkAction(
  targetType: "cafe" | "bean_log" | "homecafe_post",
  targetId: string,
  currentlySaved: boolean
): Promise<ActionResult<{ saved: boolean }>> {
  if (
    targetType !== "cafe" &&
    targetType !== "bean_log" &&
    targetType !== "homecafe_post"
  ) {
    return { ok: false, error: "올바르지 않은 북마크 대상입니다." };
  }
  if (!UUID_REGEX.test(targetId)) {
    return { ok: true, demoOnly: true, data: { saved: !currentlySaved } };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: true, demoOnly: true, data: { saved: !currentlySaved } };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      ok: false,
      requiresAuth: true,
      error: "북마크를 저장하려면 로그인해 주세요.",
    };
  }

  if (currentlySaved) {
    const { error } = await supabase
      .from("bookmarks")
      .delete()
      .eq("user_id", user.id)
      .eq("target_type", targetType)
      .eq("target_id", targetId);
    if (error) return { ok: false, error: error.message };
  } else {
    const { error } = await supabase.from("bookmarks").insert({
      user_id: user.id,
      target_type: targetType,
      target_id: targetId,
    });
    if (error && !error.message.includes("duplicate")) {
      return { ok: false, error: error.message };
    }
  }

  revalidatePath("/");
  revalidatePath("/profile");
  return { ok: true, data: { saved: !currentlySaved } };
}

export async function getPostCommentsAction(
  postId: string
): Promise<ActionResult<PostCommentItem[]>> {
  if (!UUID_REGEX.test(postId)) {
    return { ok: true, data: [] };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: true, data: [], demoOnly: true };
  }

  const { data, error } = await supabase
    .from("post_comments")
    .select(
      `
      id, post_id, user_id, content, created_at,
      profiles:user_id (display_name, avatar_url)
    `
    )
    .eq("post_id", postId)
    .order("created_at", { ascending: true })
    .limit(50);

  if (error || !data) {
    return { ok: false, error: error?.message ?? "댓글을 불러오지 못했습니다." };
  }

  return {
    ok: true,
    data: data.map((row) => {
      const profile = Array.isArray(row.profiles)
        ? row.profiles[0]
        : row.profiles;
      return {
        id: row.id,
        post_id: row.post_id,
        user_id: row.user_id,
        author_name: profile?.display_name ?? "Coffee Brewer",
        author_avatar_url: profile?.avatar_url ?? null,
        content: row.content,
        created_at: row.created_at,
      };
    }),
  };
}

export async function addPostCommentAction(
  postId: string,
  content: string
): Promise<ActionResult<PostCommentItem>> {
  const trimmed = content.trim();
  if (trimmed.length < 1 || trimmed.length > 500) {
    return { ok: false, error: "댓글은 1~500자로 입력해 주세요." };
  }

  if (!UUID_REGEX.test(postId)) {
    return {
      ok: true,
      demoOnly: true,
      data: {
        id: `demo-comment-${trimmed.length}`,
        post_id: postId,
        user_id: "demo-user",
        author_name: "내 댓글",
        content: trimmed,
        created_at: new Date().toISOString(),
      },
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
      error: "댓글을 작성하려면 로그인해 주세요.",
    };
  }

  const { data, error } = await supabase
    .from("post_comments")
    .insert({
      post_id: postId,
      user_id: user.id,
      content: trimmed,
    })
    .select(
      `
      id, post_id, user_id, content, created_at,
      profiles:user_id (display_name, avatar_url)
    `
    )
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? "댓글 등록에 실패했습니다.",
    };
  }

  // Best-effort comment notification
  try {
    const { data: targetPost } = await supabase
      .from("homecafe_posts")
      .select("user_id, title")
      .eq("id", postId)
      .maybeSingle();
    if (targetPost && targetPost.user_id !== user.id) {
      const actorName =
        (user.user_metadata?.full_name as string | undefined) ||
        user.email?.split("@")[0] ||
        "브루어";
      await supabase.from("notifications").insert({
        user_id: targetPost.user_id,
        actor_id: user.id,
        type: "comment",
        post_id: postId,
        message: `${actorName}님이 "${String(targetPost.title ?? "").slice(0, 80)}"에 댓글을 남겼습니다.`.slice(
          0,
          195
        ),
      });
    }
  } catch {
    // ignore if notifications table not migrated yet
  }

  const profile = Array.isArray(data.profiles)
    ? data.profiles[0]
    : data.profiles;

  revalidatePath("/");

  return {
    ok: true,
    data: {
      id: data.id,
      post_id: data.post_id,
      user_id: data.user_id,
      author_name:
        profile?.display_name ??
        (user.user_metadata?.full_name as string | undefined) ??
        user.email?.split("@")[0] ??
        "내 댓글",
      author_avatar_url:
        profile?.avatar_url ??
        (user.user_metadata?.avatar_url as string | undefined) ??
        null,
      content: data.content,
      created_at: data.created_at,
    },
  };
}
