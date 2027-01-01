"use server";

import { revalidatePath } from "next/cache";
import {
  createSupabaseServiceClient,
  getAdminAccess,
} from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "./cafes";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUuid(id: string): boolean {
  return UUID_REGEX.test(id);
}

async function getAuthorizedAdminClient() {
  const access = await getAdminAccess();
  if (!access.isAdmin) {
    return { access, client: null, error: "관리자 권한이 필요합니다." };
  }
  const client =
    createSupabaseServiceClient() ?? (await createSupabaseServerClient());
  if (!client) {
    return { access, client: null, error: "Supabase 연결을 확인해 주세요." };
  }
  return { access, client, error: null };
}

export async function adminDeletePostAction(
  postId: string
): Promise<ActionResult<null>> {
  if (!isValidUuid(postId)) return { ok: false, error: "잘못된 게시글 ID입니다." };
  const { client, error } = await getAuthorizedAdminClient();
  if (!client) return { ok: false, error: error ?? "권한 없음" };

  const { error: delErr } = await client
    .from("homecafe_posts")
    .delete()
    .eq("id", postId);
  if (delErr) return { ok: false, error: delErr.message };

  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true, data: null };
}

export async function adminDeleteCommentAction(
  commentId: string
): Promise<ActionResult<null>> {
  if (!isValidUuid(commentId)) return { ok: false, error: "잘못된 댓글 ID입니다." };
  const { client, error } = await getAuthorizedAdminClient();
  if (!client) return { ok: false, error: error ?? "권한 없음" };

  const { error: delErr } = await client
    .from("post_comments")
    .delete()
    .eq("id", commentId);
  if (delErr) return { ok: false, error: delErr.message };

  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true, data: null };
}

export async function adminDeleteBeanLogAction(
  beanLogId: string
): Promise<ActionResult<null>> {
  if (!isValidUuid(beanLogId)) return { ok: false, error: "잘못된 원두 기록 ID입니다." };
  const { client, error } = await getAuthorizedAdminClient();
  if (!client) return { ok: false, error: error ?? "권한 없음" };

  const { error: delErr } = await client
    .from("bean_logs")
    .delete()
    .eq("id", beanLogId);
  if (delErr) return { ok: false, error: delErr.message };

  revalidatePath("/beans");
  revalidatePath("/bean-map");
  revalidatePath("/admin");
  return { ok: true, data: null };
}

export async function adminDeleteCafeAction(
  cafeId: string
): Promise<ActionResult<null>> {
  if (!isValidUuid(cafeId)) return { ok: false, error: "잘못된 카페 ID입니다." };
  const { client, error } = await getAuthorizedAdminClient();
  if (!client) return { ok: false, error: error ?? "권한 없음" };

  const { error: delErr } = await client
    .from("cafes")
    .delete()
    .eq("id", cafeId);
  if (delErr) return { ok: false, error: delErr.message };

  revalidatePath("/cafe-map");
  revalidatePath("/admin");
  return { ok: true, data: null };
}

export async function adminToggleCafeRoasteryAction(
  cafeId: string,
  nextValue: boolean
): Promise<ActionResult<null>> {
  if (!isValidUuid(cafeId)) return { ok: false, error: "잘못된 카페 ID입니다." };
  const { client, error } = await getAuthorizedAdminClient();
  if (!client) return { ok: false, error: error ?? "권한 없음" };

  const { error: updErr } = await client
    .from("cafes")
    .update({ is_roastery: nextValue })
    .eq("id", cafeId);
  if (updErr) return { ok: false, error: updErr.message };

  revalidatePath("/cafe-map");
  revalidatePath("/admin");
  return { ok: true, data: null };
}

export async function adminDeleteCafeReviewAction(
  reviewId: string
): Promise<ActionResult<null>> {
  if (!isValidUuid(reviewId)) return { ok: false, error: "잘못된 리뷰 ID입니다." };
  const { client, error } = await getAuthorizedAdminClient();
  if (!client) return { ok: false, error: error ?? "권한 없음" };

  const { error: delErr } = await client
    .from("cafe_reviews")
    .delete()
    .eq("id", reviewId);
  if (delErr) return { ok: false, error: delErr.message };

  revalidatePath("/cafe-map");
  revalidatePath("/admin");
  return { ok: true, data: null };
}

export async function adminUpdateUserRoleAction(
  targetUserId: string,
  nextRole: "user" | "admin"
): Promise<ActionResult<null>> {
  if (!isValidUuid(targetUserId)) return { ok: false, error: "잘못된 사용자 ID입니다." };
  if (nextRole !== "user" && nextRole !== "admin") {
    return { ok: false, error: "잘못된 권한 값입니다." };
  }
  const { access, client, error } = await getAuthorizedAdminClient();
  if (!client) return { ok: false, error: error ?? "권한 없음" };

  if (access.userId === targetUserId && nextRole !== "admin") {
    return {
      ok: false,
      error: "현재 로그인한 본인 관리자 계정은 일반 회원으로 강등할 수 없습니다.",
    };
  }

  const { error: updErr } = await client
    .from("profiles")
    .update({ role: nextRole })
    .eq("id", targetUserId);

  if (updErr) {
    return {
      ok: false,
      error:
        updErr.message.includes("role")
          ? "DB에 role 컬럼이 아직 없습니다. `npx supabase db push --remote`를 먼저 실행해 주세요."
          : updErr.message,
    };
  }

  revalidatePath("/admin");
  return { ok: true, data: null };
}
