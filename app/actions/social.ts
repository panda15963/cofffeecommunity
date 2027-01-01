"use server";

import { revalidatePath } from "next/cache";
import type { AppNotification } from "@/lib/domain/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "./cafes";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function toggleFollowUserAction(
  targetUserId: string,
  currentlyFollowing: boolean
): Promise<ActionResult<{ following: boolean }>> {
  if (!UUID_REGEX.test(targetUserId)) {
    return { ok: true, demoOnly: true, data: { following: !currentlyFollowing } };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: true, demoOnly: true, data: { following: !currentlyFollowing } };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      ok: false,
      requiresAuth: true,
      error: "브루어를 팔로우하려면 로그인해 주세요.",
    };
  }

  if (user.id === targetUserId) {
    return { ok: false, error: "본인은 팔로우할 수 없습니다." };
  }

  if (currentlyFollowing) {
    const { error } = await supabase
      .from("user_follows")
      .delete()
      .eq("follower_id", user.id)
      .eq("following_id", targetUserId);
    if (error) return { ok: false, error: error.message };
  } else {
    const { error } = await supabase.from("user_follows").insert({
      follower_id: user.id,
      following_id: targetUserId,
    });
    if (error && !error.message.includes("duplicate")) {
      return { ok: false, error: error.message };
    }

    // Best-effort notification
    try {
      const actorName =
        (user.user_metadata?.full_name as string | undefined) ||
        user.email?.split("@")[0] ||
        "브루어";
      await supabase.from("notifications").insert({
        user_id: targetUserId,
        actor_id: user.id,
        type: "follow",
        message: `${actorName}님이 회원님을 팔로우하기 시작했습니다.`.slice(
          0,
          195
        ),
      });
    } catch {
      // ignore if notifications table not migrated yet
    }
  }

  revalidatePath("/");
  revalidatePath("/profile");
  return { ok: true, data: { following: !currentlyFollowing } };
}

export async function getNotificationsAction(): Promise<
  ActionResult<AppNotification[]>
> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: true, demoOnly: true, data: [] };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: true, data: [] };
  }

  const { data, error } = await supabase
    .from("notifications")
    .select(
      `
      id, type, post_id, message, is_read, created_at,
      actor:actor_id (display_name)
    `
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error || !data) {
    return { ok: true, data: [] };
  }

  return {
    ok: true,
    data: data.map((row) => {
      const actor = Array.isArray(row.actor) ? row.actor[0] : row.actor;
      return {
        id: row.id,
        type: row.type as AppNotification["type"],
        actor_name: actor?.display_name ?? "Coffee Brewer",
        post_id: row.post_id,
        message: row.message,
        is_read: Boolean(row.is_read),
        created_at: row.created_at,
      };
    }),
  };
}

export async function markNotificationsReadAction(): Promise<
  ActionResult<null>
> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: true, data: null };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: true, data: null };

  await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", user.id)
    .eq("is_read", false);

  return { ok: true, data: null };
}
