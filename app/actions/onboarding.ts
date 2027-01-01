"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServiceClient } from "@/lib/supabase/admin";
import {
  isUserOnboardingCompleted,
  isUserOnboardingPending,
  updateUserAppMetadata,
} from "@/lib/supabase/appMetadata";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "./cafes";

const onboardingSchema = z.object({
  display_name: z
    .string()
    .trim()
    .min(2, "닉네임은 2자 이상 입력해 주세요.")
    .max(24, "닉네임은 24자 이하로 입력해 주세요."),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9_]{2,30}$/,
      "아이디는 영문 소문자, 숫자, 밑줄(_) 2~30자로 입력해 주세요."
    ),
  bio: z.string().trim().max(240).optional().default(""),
  agree_terms: z.literal(true, {
    message: "이용약관 및 개인정보처리방침에 동의해 주세요.",
  }),
});

export async function completeOnboardingAction(input: {
  display_name: string;
  username: string;
  bio?: string;
  agree_terms: boolean;
}): Promise<ActionResult<null>> {
  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "입력값을 확인해 주세요.",
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase가 연결되어 있지 않습니다." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      ok: false,
      requiresAuth: true,
      error: "로그인 세션이 만료되었습니다. 다시 시도해 주세요.",
    };
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      display_name: parsed.data.display_name,
      username: parsed.data.username,
      bio: parsed.data.bio,
    })
    .eq("id", user.id);

  if (profileError) {
    if (profileError.code === "23505") {
      return {
        ok: false,
        error: "이미 사용 중인 아이디입니다. 다른 아이디를 입력해 주세요.",
      };
    }
    return {
      ok: false,
      error: profileError.message || "프로필 저장에 실패했습니다.",
    };
  }

  const appMetaRes = await updateUserAppMetadata(user, {
    onboarding_completed: true,
    onboarding_pending: false,
    terms_agreed_at: new Date().toISOString(),
  });

  if (!appMetaRes.ok) {
    return {
      ok: false,
      error: appMetaRes.error || "회원가입 완료 처리에 실패했습니다.",
    };
  }

  // Also sync display_name to user_metadata for UI convenience
  await supabase.auth
    .updateUser({
      data: {
        full_name: parsed.data.display_name,
        name: parsed.data.display_name,
      },
    })
    .catch(() => {});

  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/profile");
  return { ok: true, data: null };
}

export async function cancelOnboardingAction(): Promise<ActionResult<null>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: true, data: null };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    // Safety guard: only delete if server-controlled app_metadata marks account as pending onboarding
    if (isUserOnboardingPending(user) && !isUserOnboardingCompleted(user)) {
      const serviceClient = createSupabaseServiceClient();
      if (serviceClient) {
        await serviceClient.auth.admin.deleteUser(user.id).catch(() => {});
      }
    }
    await supabase.auth.signOut();
  }

  revalidatePath("/", "layout");
  revalidatePath("/");
  return { ok: true, data: null };
}
