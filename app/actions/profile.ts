"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "./cafes";

const updateProfileSchema = z.object({
  display_name: z.string().trim().min(1, "닉네임을 입력해 주세요.").max(50),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9_]{2,30}$/,
      "아이디는 영문 소문자, 숫자, 밑줄(_) 2~30자로 입력해 주세요."
    ),
  bio: z.string().trim().max(240).default(""),
  avatar_url: z
    .string()
    .url()
    .refine((v) => /^https?:\/\//i.test(v), "올바른 이미지 URL을 입력해 주세요.")
    .optional()
    .nullable(),
  gear_list: z.array(z.string().trim().min(1).max(60)).max(20).default([]),
});

export interface ProfileEditableData {
  display_name: string;
  username: string;
  bio: string;
  avatar_url: string | null;
  gear_list: string[];
}

export async function updateProfileAction(
  input: ProfileEditableData
): Promise<ActionResult<ProfileEditableData>> {
  const parsed = updateProfileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "프로필 입력값을 확인해 주세요.",
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: true, demoOnly: true, data: parsed.data as ProfileEditableData };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      ok: false,
      requiresAuth: true,
      error: "프로필을 수정하려면 먼저 로그인해 주세요.",
    };
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({
      display_name: parsed.data.display_name,
      username: parsed.data.username,
      bio: parsed.data.bio,
      avatar_url: parsed.data.avatar_url ?? null,
      gear_list: parsed.data.gear_list,
    })
    .eq("id", user.id)
    .select("display_name, username, bio, avatar_url, gear_list")
    .single();

  if (error || !data) {
    if (error?.code === "23505") {
      return {
        ok: false,
        error: "이미 사용 중인 아이디입니다. 다른 아이디를 입력해 주세요.",
      };
    }
    return {
      ok: false,
      error: error?.message ?? "프로필 저장에 실패했습니다.",
    };
  }

  revalidatePath("/", "layout");
  revalidatePath("/profile");
  revalidatePath("/");
  revalidatePath("/beans");
  revalidatePath(`/users/${user.id}`);

  return {
    ok: true,
    data: {
      display_name: data.display_name,
      username: data.username,
      bio: data.bio ?? "",
      avatar_url: data.avatar_url ?? null,
      gear_list: data.gear_list ?? [],
    },
  };
}
