"use server";

import { revalidatePath } from "next/cache";
import {
  createSupabaseServiceClient,
  getAdminAccess,
} from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "./cafes";

export type ReportTargetType =
  | "post"
  | "comment"
  | "bean_log"
  | "cafe_review"
  | "cafe";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function submitReportAction(input: {
  target_type: ReportTargetType;
  target_id: string;
  reason: string;
  details?: string;
}): Promise<ActionResult<null>> {
  const reason = input.reason.trim();
  if (!reason) {
    return { ok: false, error: "신고 사유를 선택해 주세요." };
  }

  if (!UUID_REGEX.test(input.target_id)) {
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
      error: "신고를 접수하려면 먼저 로그인해 주세요.",
    };
  }

  const { error } = await supabase.from("content_reports").insert({
    reporter_id: user.id,
    target_type: input.target_type,
    target_id: input.target_id,
    reason,
    details: (input.details ?? "").trim().slice(0, 500),
  });

  if (error) {
    return {
      ok: false,
      error: error.message.includes("content_reports")
        ? "신고 테이블이 아직 생성되지 않았습니다. DB 마이그레이션을 실행해 주세요."
        : error.message,
    };
  }

  revalidatePath("/admin");
  return { ok: true, data: null };
}

export async function adminUpdateReportStatusAction(
  reportId: string,
  status: "resolved" | "dismissed"
): Promise<ActionResult<null>> {
  const access = await getAdminAccess();
  if (!access.isAdmin) {
    return { ok: false, error: "관리자 권한이 필요합니다." };
  }
  const client =
    createSupabaseServiceClient() ?? (await createSupabaseServerClient());
  if (!client) return { ok: false, error: "Supabase 연결을 확인해 주세요." };

  const { error } = await client
    .from("content_reports")
    .update({ status })
    .eq("id", reportId);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin");
  return { ok: true, data: null };
}

export async function adminDeleteReportedContentAction(
  reportId: string,
  targetType: ReportTargetType,
  targetId: string
): Promise<ActionResult<null>> {
  const access = await getAdminAccess();
  if (!access.isAdmin) {
    return { ok: false, error: "관리자 권한이 필요합니다." };
  }
  const client =
    createSupabaseServiceClient() ?? (await createSupabaseServerClient());
  if (!client) return { ok: false, error: "Supabase 연결을 확인해 주세요." };

  const tableMap: Record<ReportTargetType, string> = {
    post: "homecafe_posts",
    comment: "post_comments",
    bean_log: "bean_logs",
    cafe_review: "cafe_reviews",
    cafe: "cafes",
  };

  const { error: delErr } = await client
    .from(tableMap[targetType])
    .delete()
    .eq("id", targetId);
  if (delErr) return { ok: false, error: delErr.message };

  await client
    .from("content_reports")
    .update({ status: "resolved" })
    .eq("id", reportId);

  revalidatePath("/");
  revalidatePath("/beans");
  revalidatePath("/cafe-map");
  revalidatePath("/admin");
  return { ok: true, data: null };
}
