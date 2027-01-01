import { cookies, headers } from "next/headers";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { detectVisitorRegion, resolveInitialLocale } from "@/lib/geo/region";
import { LOCALE_COOKIE_NAME } from "@/lib/i18n/translations";
import { getAdminAccess } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { THEME_COOKIE_NAME, type ThemeMode } from "@/lib/theme/ThemeContext";

async function MainLayoutInner({ children }: { children: React.ReactNode }) {
  const [cookieStore, headerStore, adminAccess] = await Promise.all([
    cookies(),
    headers(),
    getAdminAccess(),
  ]);
  const visitorRegion = detectVisitorRegion(headerStore);
  const rawLocale = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
  const initialLocale = resolveInitialLocale(rawLocale, visitorRegion);
  const rawTheme = cookieStore.get(THEME_COOKIE_NAME)?.value;
  const initialTheme: ThemeMode = rawTheme === "dark" ? "dark" : "light";
  const isDemoMode = !isSupabaseConfigured();

  return (
    <AppShell
      isDemoMode={isDemoMode}
      initialLocale={initialLocale}
      initialTheme={initialTheme}
      initialIsSignedIn={adminAccess.isSignedIn}
      isDomesticUser={visitorRegion.isDomestic}
      regionSource={visitorRegion.source}
      isAdmin={adminAccess.isAdmin}
      profileDisplayName={adminAccess.displayName}
      profileAvatarUrl={adminAccess.avatarUrl}
      equippedBadgeEmoji={adminAccess.equippedBadgeEmoji}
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
