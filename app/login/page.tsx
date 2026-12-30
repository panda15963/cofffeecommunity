import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";
import { LocaleProvider } from "@/lib/i18n/LocaleContext";
import { LOCALE_COOKIE_NAME, type Locale } from "@/lib/i18n/translations";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "로그인 | Sign In",
};

async function LoginPageInner() {
  const cookieStore = await cookies();
  const rawLocale = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
  const initialLocale: Locale = rawLocale === "en" ? "en" : "ko";

  return (
    <LocaleProvider initialLocale={initialLocale}>
      <LoginForm isConfigured={isSupabaseConfigured()} />
    </LocaleProvider>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <LoginPageInner />
    </Suspense>
  );
}
