import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { OnboardingForm } from "@/components/auth/OnboardingForm";
import { LocaleProvider } from "@/lib/i18n/LocaleContext";
import { LOCALE_COOKIE_NAME, type Locale } from "@/lib/i18n/translations";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "회원가입 마무리 | Complete Sign-Up",
};

interface OnboardingPageProps {
  searchParams: Promise<{ next?: string | string[] }>;
}

function sanitizeUsername(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 24);
  return cleaned.length >= 2 ? cleaned : "coffee_brewer";
}

async function OnboardingPageInner({ searchParams }: OnboardingPageProps) {
  const [cookieStore, resolvedParams, supabase] = await Promise.all([
    cookies(),
    searchParams,
    createSupabaseServerClient(),
  ]);

  const rawLocale = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
  const initialLocale: Locale = rawLocale === "en" ? "en" : "ko";
  const rawNext = Array.isArray(resolvedParams.next)
    ? resolvedParams.next[0]
    : resolvedParams.next;
  const nextPath =
    rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/";

  if (!supabase) {
    redirect("/");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?mode=signup");
  }

  const appMeta = (user.app_metadata ?? {}) as Record<string, unknown>;
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  if (appMeta.onboarding_pending !== true) {
    redirect(nextPath);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, username")
    .eq("id", user.id)
    .maybeSingle();

  const initialDisplayName =
    profile?.display_name ||
    (meta.full_name as string | undefined) ||
    (meta.name as string | undefined) ||
    user.email?.split("@")[0] ||
    "";

  const initialUsername = sanitizeUsername(
    profile?.username || user.email?.split("@")[0] || `brewer_${user.id.slice(0, 6)}`
  );

  const provider =
    (user.app_metadata?.provider as string | undefined)?.toLowerCase() ?? "";
  const providerLabel =
    provider === "google"
      ? "Google"
      : provider === "kakao"
        ? initialLocale === "en"
          ? "Kakao"
          : "카카오"
        : initialLocale === "en"
          ? "Social"
          : "소셜";

  return (
    <LocaleProvider initialLocale={initialLocale}>
      <OnboardingForm
        initialDisplayName={initialDisplayName}
        initialUsername={initialUsername}
        email={user.email ?? null}
        providerLabel={providerLabel}
        nextPath={nextPath}
      />
    </LocaleProvider>
  );
}

export default function OnboardingPage({ searchParams }: OnboardingPageProps) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <OnboardingPageInner searchParams={searchParams} />
    </Suspense>
  );
}
