"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServiceClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "./cafes";

export async function deleteMyAccountAction(): Promise<ActionResult<null>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase가 연결되어 있지 않습니다." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, requiresAuth: true, error: "로그인이 필요합니다." };
  }

  const serviceClient = createSupabaseServiceClient();
  if (!serviceClient) {
    return {
      ok: false,
      error:
        "서버에 SUPABASE_SERVICE_ROLE_KEY가 설정되어 있지 않아 계정을 즉시 삭제할 수 없습니다.",
    };
  }

  const { error } = await serviceClient.auth.admin.deleteUser(user.id);
  if (error) {
    return { ok: false, error: error.message };
  }

  await supabase.auth.signOut();
  revalidatePath("/");
  revalidatePath("/profile");
  return { ok: true, data: null };
}
