import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { resolveCanonicalAuthOrigin } from "@/lib/security/url";
import { createSupabaseServiceClient } from "@/lib/supabase/admin";
import {
  isUserOnboardingCompleted,
  isUserOnboardingPending,
  updateUserAppMetadata,
} from "@/lib/supabase/appMetadata";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const FRESH_OAUTH_WINDOW_MS = 2 * 60 * 1000;

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const { searchParams } = requestUrl;
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
  const detectedOrigin = forwardedHost
    ? `${forwardedProto}://${forwardedHost}`
    : requestUrl.origin;
  const origin = resolveCanonicalAuthOrigin(detectedOrigin);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const intent = searchParams.get("intent");
  const next = searchParams.get("next") ?? "/";
  const safeNext =
    next.startsWith("/") && !next.startsWith("//") ? next : "/";

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
  }

  let exchanged = false;
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    exchanged = !error;
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    exchanged = !error;
  }

  if (!exchanged) {
    return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
  }

  // Only inspect OAuth signup/signin separation when `code` exchange occurred
  if (code) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const isCompleted = isUserOnboardingCompleted(user);
      const isPending = isUserOnboardingPending(user);
      const hasEmailIdentity = (user.identities ?? []).some(
        (id) => id.provider === "email"
      );

      const createdAtMs = user.created_at
        ? new Date(user.created_at).getTime()
        : 0;
      const ageMs = createdAtMs > 0 ? Date.now() - createdAtMs : Infinity;
      const isFreshOAuthUser =
        !isCompleted &&
        !hasEmailIdentity &&
        ageMs >= 0 &&
        ageMs < FRESH_OAUTH_WINDOW_MS;

      const isUnregisteredOrIncomplete = isFreshOAuthUser || isPending;

      // Case 1: User clicked Sign In tab with an unregistered/incomplete social account -> Block!
      if (intent === "signin" && isUnregisteredOrIncomplete) {
        const serviceClient = createSupabaseServiceClient();
        if (serviceClient) {
          await serviceClient.auth.admin.deleteUser(user.id).catch(() => {});
        }
        await supabase.auth.signOut();

        const loginUrl = new URL("/login", origin);
        loginUrl.searchParams.set("error", "not_registered");
        loginUrl.searchParams.set("mode", "signup");
        if (safeNext !== "/") {
          loginUrl.searchParams.set("next", safeNext);
        }
        return NextResponse.redirect(loginUrl);
      }

      // Case 2: Brand-new / pending social sign-up -> mark server-only app_metadata & route to /onboarding
      if (isUnregisteredOrIncomplete) {
        if (!isPending) {
          await updateUserAppMetadata(user, {
            onboarding_pending: true,
            onboarding_completed: false,
          });
        }

        const onboardingUrl = new URL("/onboarding", origin);
        if (safeNext !== "/") {
          onboardingUrl.searchParams.set("next", safeNext);
        }
        return NextResponse.redirect(onboardingUrl);
      }

      // Case 3: Existing member (legacy account without app_metadata flag) -> Backfill server-only flag
      if (!isCompleted) {
        await updateUserAppMetadata(user, {
          onboarding_completed: true,
          onboarding_pending: false,
        });
      }
    }
  }

  return NextResponse.redirect(`${origin}${safeNext}`);
}
