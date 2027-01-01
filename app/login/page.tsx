import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";
import { detectVisitorRegion, resolveInitialLocale } from "@/lib/geo/region";
import { LocaleProvider } from "@/lib/i18n/LocaleContext";
import { LOCALE_COOKIE_NAME } from "@/lib/i18n/translations";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "로그인 | Sign In",
};

interface LoginPageProps {
  searchParams: Promise<{
    next?: string | string[];
    error?: string | string[];
    mode?: string | string[];
  }>;
}

async function LoginPageInner({ searchParams }: LoginPageProps) {
  const [cookieStore, headerStore, resolvedParams, supabase] =
    await Promise.all([
      cookies(),
      headers(),
      searchParams,
      createSupabaseServerClient(),
    ]);
  const visitorRegion = detectVisitorRegion(headerStore);
  const rawLocale = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
  const initialLocale = resolveInitialLocale(rawLocale, visitorRegion);
  const rawNext = Array.isArray(resolvedParams.next)
    ? resolvedParams.next[0]
    : resolvedParams.next;
  const nextPath =
    rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/";
  const rawError = Array.isArray(resolvedParams.error)
    ? resolvedParams.error[0]
    : resolvedParams.error;
  const rawMode = Array.isArray(resolvedParams.mode)
    ? resolvedParams.mode[0]
    : resolvedParams.mode;
  const initialMode = rawMode === "signup" ? "signup" : "signin";

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const appMeta = (user.app_metadata ?? {}) as Record<string, unknown>;
      if (appMeta.onboarding_pending === true) {
        redirect(
          nextPath !== "/"
            ? `/onboarding?next=${encodeURIComponent(nextPath)}`
            : "/onboarding"
        );
      }
      redirect(nextPath);
    }
  }

  return (
    <LocaleProvider initialLocale={initialLocale}>
      <LoginForm
        isConfigured={isSupabaseConfigured()}
        isDomesticUser={visitorRegion.isDomestic}
        regionSource={visitorRegion.source}
        nextPath={nextPath}
        initialMode={initialMode}
        initialErrorCode={rawError ?? null}
      />
    </LocaleProvider>
  );
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <LoginPageInner searchParams={searchParams} />
    </Suspense>
  );
}
