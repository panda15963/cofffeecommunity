import { cookies } from "next/headers";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { LOCALE_COOKIE_NAME, type Locale } from "@/lib/i18n/translations";
import { getAdminAccess } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { THEME_COOKIE_NAME, type ThemeMode } from "@/lib/theme/ThemeContext";

async function MainLayoutInner({ children }: { children: React.ReactNode }) {
  const [cookieStore, adminAccess] = await Promise.all([
    cookies(),
    getAdminAccess(),
  ]);
  const rawLocale = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
  const initialLocale: Locale = rawLocale === "en" ? "en" : "ko";
  const rawTheme = cookieStore.get(THEME_COOKIE_NAME)?.value;
  const initialTheme: ThemeMode = rawTheme === "dark" ? "dark" : "light";
  const isDemoMode = !isSupabaseConfigured();

  return (
    <AppShell
      isDemoMode={isDemoMode}
      initialLocale={initialLocale}
      initialTheme={initialTheme}
      initialIsSignedIn={adminAccess.isSignedIn}
      isAdmin={adminAccess.isAdmin}
      profileDisplayName={adminAccess.displayName}
      profileAvatarUrl={adminAccess.avatarUrl}
    >
      {children}
    </AppShell>
  );
}

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <MainLayoutInner>{children}</MainLayoutInner>
    </Suspense>
  );
}
