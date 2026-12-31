import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";
import { LocaleProvider } from "@/lib/i18n/LocaleContext";
import { LOCALE_COOKIE_NAME, type Locale } from "@/lib/i18n/translations";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "로그인 | Sign In",
};

interface LoginPageProps {
  searchParams: Promise<{ next?: string | string[] }>;
}

async function LoginPageInner({ searchParams }: LoginPageProps) {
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

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      redirect(nextPath);
    }
  }

  return (
    <LocaleProvider initialLocale={initialLocale}>
      <LoginForm isConfigured={isSupabaseConfigured()} nextPath={nextPath} />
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
