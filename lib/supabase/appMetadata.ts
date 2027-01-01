import type { User } from "@supabase/supabase-js";
import { createSupabaseServiceClient } from "@/lib/supabase/admin";

/**
 * Reads security-sensitive fields exclusively from `user.app_metadata`, which is
 * strictly server-controlled and read-only for browser clients in Supabase Auth.
 * Never trust `user.user_metadata` for onboarding enforcement or point balances!
 */
export function getAppMeta(user: User | null | undefined): Record<string, unknown> {
  if (!user || !user.app_metadata || typeof user.app_metadata !== "object") {
    return {};
  }
  return user.app_metadata as Record<string, unknown>;
}

export function isUserOnboardingPending(user: User | null | undefined): boolean {
  return getAppMeta(user).onboarding_pending === true;
}

export function isUserOnboardingCompleted(user: User | null | undefined): boolean {
  return getAppMeta(user).onboarding_completed === true;
}

/**
 * Updates `auth.users.app_metadata` exclusively via the server-only
 * `SUPABASE_SERVICE_ROLE_KEY`. Fails closed if the service role key is missing.
 */
export async function updateUserAppMetadata(
  user: User,
  patch: Record<string, unknown>
): Promise<{ ok: boolean; error?: string }> {
  const serviceClient = createSupabaseServiceClient();
  if (!serviceClient) {
    return {
      ok: false,
      error:
        "보안 저장소 설정(SUPABASE_SERVICE_ROLE_KEY)이 필요합니다. 관리자에게 문의하거나 환경변수를 설정해 주세요.",
    };
  }

  const nextAppMeta = {
    ...getAppMeta(user),
    ...patch,
  };

  const { error } = await serviceClient.auth.admin.updateUserById(user.id, {
    app_metadata: nextAppMeta,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}
