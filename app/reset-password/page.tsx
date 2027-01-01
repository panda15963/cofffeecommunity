import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { detectVisitorRegion, resolveInitialLocale } from "@/lib/geo/region";
import { LocaleProvider } from "@/lib/i18n/LocaleContext";
import { LOCALE_COOKIE_NAME } from "@/lib/i18n/translations";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "비밀번호 재설정 | Reset Password",
  robots: { index: false, follow: false },
};

async function ResetPasswordInner() {
  const [cookieStore, headerStore, supabase] = await Promise.all([
    cookies(),
    headers(),
    createSupabaseServerClient(),
  ]);

  const visitorRegion = detectVisitorRegion(headerStore);
  const initialLocale = resolveInitialLocale(
    cookieStore.get(LOCALE_COOKIE_NAME)?.value,
    visitorRegion
  );

  const authRes = supabase ? await supabase.auth.getUser() : null;
  const user = authRes?.data.user ?? null;

  return (
    <LocaleProvider initialLocale={initialLocale}>
      <ResetPasswordForm
        initialHasSession={Boolean(user)}
        initialEmail={user?.email ?? null}
      />
    </LocaleProvider>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background px-4 text-xs text-[#7c6d63]">
          비밀번호 재설정 페이지를 준비 중입니다...
        </div>
      }
    >
      <ResetPasswordInner />
    </Suspense>
  );
}
