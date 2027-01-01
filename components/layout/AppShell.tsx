"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Coffee,
  Database,
  Globe2,
  LogOut,
  MapPin,
  Moon,
  ShieldCheck,
  Sun,
  User,
} from "lucide-react";
import {
  LoginModalProvider,
  useLoginModal,
} from "@/components/auth/LoginModalContext";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { InstallAppButton } from "@/components/pwa/InstallAppButton";
import { CafeRadioDock } from "@/components/radio/CafeRadioWidget";
import { UserAvatar } from "@/components/ui/UserAvatar";
import type { RegionSource } from "@/lib/geo/region";
import { LocaleProvider, useLocale } from "@/lib/i18n/LocaleContext";
import type { Locale } from "@/lib/i18n/translations";
import {
  ThemeProvider,
  useTheme,
  type ThemeMode,
} from "@/lib/theme/ThemeContext";

const NAV_ITEMS = [
  { href: "/", labelKo: "커뮤니티", labelEn: "Community", icon: Coffee, requiresAuth: false },
  { href: "/beans", labelKo: "원두 기록", labelEn: "Beans", icon: BookOpen, requiresAuth: true },
  { href: "/bean-map", labelKo: "원두 지도", labelEn: "Bean Map", icon: Globe2, requiresAuth: false },
  { href: "/cafe-map", labelKo: "카페 지도", labelEn: "Cafe Map", icon: MapPin, requiresAuth: false },
  { href: "/profile", labelKo: "마이", labelEn: "Profile", icon: User, requiresAuth: true },
] as const;

interface AppShellProps {
  children: React.ReactNode;
  isDemoMode: boolean;
  initialLocale?: Locale;
  initialTheme?: ThemeMode;
  initialIsSignedIn?: boolean;
  isDomesticUser?: boolean;
  regionSource?: RegionSource;
  isAdmin?: boolean;
  profileDisplayName?: string | null;
  profileAvatarUrl?: string | null;
  equippedBadgeEmoji?: string | null;
}

function AppShellInner({
  children,
  isDemoMode,
  isAdmin,
  profileDisplayName,
  profileAvatarUrl,
  equippedBadgeEmoji,
}: AppShellProps) {
  const pathname = usePathname();
  const { user, isSignedIn, openLoginModal, signOut } = useLoginModal();
  const { locale, setLocale, pick } = useLocale();
  const { isDark, toggleTheme } = useTheme();

  const visibleNavItems = NAV_ITEMS.filter(
    (item) => !item.requiresAuth || isSignedIn
  );

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const userLabel =
    profileDisplayName ||
    (user?.user_metadata?.full_name as string | undefined) ||
    (user?.user_metadata?.name as string | undefined) ||
    user?.email?.split("@")[0] ||
    pick("브루어", "Brewer");

  const userAvatarUrl =
    profileAvatarUrl ||
    (user?.user_metadata?.avatar_url as string | undefined) ||
    null;

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-border-subtle bg-background/90 backdrop-blur-md">
        <div className="flex h-16 w-full items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-1.5 sm:gap-2 group shrink-0">
            <span className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-espresso text-amber-50 shadow-sm transition-transform group-hover:scale-105">
              <Coffee className="h-4 w-4 sm:h-5 sm:w-5" />
            </span>
            <div className="flex flex-col leading-tight">
              <span className="whitespace-nowrap text-sm sm:text-base font-bold tracking-tight text-espresso">
                BrewAtlas
              </span>
              <span className="hidden 2xl:block whitespace-nowrap text-[11px] font-medium text-[#7c6d63]">
                Global Coffee Community
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label={pick("주요 메뉴", "Main Navigation")}
            className="hidden lg:flex shrink-0 items-center gap-1 rounded-full border border-border-subtle bg-surface p-1 shadow-xs"
          >
            {visibleNavItems.map(({ href, labelKo, labelEn, icon: Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 xl:px-3.5 py-1.5 text-xs xl:text-sm font-medium transition-colors ${
                    active
                      ? "bg-espresso text-amber-50 shadow-xs"
                      : "text-[#5f5248] hover:bg-surface-muted hover:text-espresso"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{pick(labelKo, labelEn)}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Actions: Install + Theme + KR/EN Switcher + Auth */}
          <div className="flex min-w-0 shrink-0 items-center gap-1 sm:gap-1.5">
            <InstallAppButton />

            {/* Light / Dark Mode Switcher */}
            <button
              type="button"
              onClick={toggleTheme}
              title={
                isDark
                  ? pick("화이트(라이트) 모드로 전환", "Switch to Light Mode")
                  : pick("다크 모드로 전환", "Switch to Dark Mode")
              }
              aria-label={
                isDark
                  ? pick("라이트 모드로 전환", "Switch to Light Mode")
                  : pick("다크 모드로 전환", "Switch to Dark Mode")
              }
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-surface text-espresso shadow-xs transition hover:bg-surface-muted"
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-[#5f5248]" />
              )}
            </button>

            {/* KR / EN Language Switcher */}
            <div
              role="group"
              aria-label={pick("언어 선택", "Language switcher")}
              className="inline-flex shrink-0 items-center rounded-full border border-border-subtle bg-surface p-0.5 text-[11px] font-bold shadow-xs"
            >
              <button
                type="button"
                onClick={() => setLocale("ko")}
                aria-label="KR"
                className={`whitespace-nowrap rounded-full px-2 py-1 transition ${
                  locale === "ko"
                    ? "bg-espresso text-amber-50"
                    : "text-[#6e6056] hover:text-espresso"
                }`}
              >
                KR
              </button>
              <button
                type="button"
                onClick={() => setLocale("en")}
                aria-label="EN"
                className={`whitespace-nowrap rounded-full px-2 py-1 transition ${
                  locale === "en"
                    ? "bg-espresso text-amber-50"
                    : "text-[#6e6056] hover:text-espresso"
                }`}
              >
                EN
              </button>
            </div>

            {isSignedIn ? (
              <div className="flex shrink-0 items-center gap-1.5">
                {isAdmin && (
                  <Link
                    href="/admin"
                    title={pick("관리자 콘솔", "Admin Console")}
                    aria-label={pick("관리자 콘솔", "Admin Console")}
                    className="inline-flex h-8 w-8 2xl:w-auto 2xl:px-2.5 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-full border border-amber-500/40 bg-amber-500/15 text-[11px] font-bold text-amber-800 transition hover:bg-amber-500/25"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                    <span className="hidden 2xl:inline">
                      {pick("관리자", "Admin")}
                    </span>
                  </Link>
                )}
                <NotificationBell />
                <Link
                  href="/profile"
                  title={userLabel}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-1.5 sm:px-2.5 text-xs font-semibold text-espresso hover:bg-surface-muted"
                >
                  <UserAvatar
                    src={userAvatarUrl}
                    name={userLabel}
                    size="xs"
                    tone="espresso"
                    chars={1}
                  />
                  {equippedBadgeEmoji && (
                    <span className="text-xs leading-none" aria-hidden="true">
                      {equippedBadgeEmoji}
                    </span>
                  )}
                  <span className="hidden sm:inline-block max-w-[72px] xl:max-w-[90px] truncate align-middle">
                    {userLabel}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={signOut}
                  title={pick("로그아웃", "Sign Out")}
                  aria-label={pick("로그아웃", "Sign Out")}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-surface text-[#6e6056] transition hover:bg-surface-muted hover:text-espresso"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={openLoginModal}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-border-subtle bg-surface px-3.5 text-xs font-semibold text-espresso transition hover:bg-surface-muted"
              >
                {pick("로그인", "Sign In")}
              </button>
            )}
          </div>
        </div>

        {/* Subtle Demo Banner when Supabase env vars are not yet connected */}
        {isDemoMode && (
          <div className="border-t border-amber-200/80 bg-amber-50/90 px-4 py-1.5 text-center text-xs text-amber-900">
            <span className="inline-flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5 shrink-0" />
              <span>
                {pick(
                  "현재 샘플 프리뷰 모드입니다. .env.local에 Supabase 키를 연결하면 실데이터·소셜 로그인이 활성화됩니다.",
                  "Sample Preview Mode. Connect Supabase keys in .env.local to enable live database and authentication."
                )}
              </span>
            </span>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-6 lg:pb-8">{children}</main>

      {/* Footer (Terms, Privacy, Contact) */}
      <footer className="border-t border-border-subtle bg-surface/60 pb-20 lg:pb-0">
        <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:gap-3 px-4 sm:px-6 lg:px-8 py-4 text-xs text-[#7c6d63]">
          <div className="flex items-center gap-2">
            <span className="font-bold text-espresso">BrewAtlas</span>
            <span>·</span>
            <span>
              {pick(
                "전 세계 카페·원두·농장 지도 & 홈카페 커뮤니티",
                "Global Coffee Community, Farms & Specialty Cafe Atlas"
              )}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/terms" className="hover:text-espresso hover:underline">
              {pick("이용약관", "Terms")}
            </Link>
            <Link
              href="/privacy"
              className="hover:text-espresso hover:underline"
            >
              {pick("개인정보처리방침", "Privacy")}
            </Link>
            <a
              href="mailto:seok7521@gmail.com"
              className="hover:text-espresso hover:underline"
            >
              {pick("문의", "Contact")}
            </a>
          </div>
        </div>
      </footer>

      {/* Persistent Bottom Cafe Radio Dock */}
      <CafeRadioDock />

      {/* Mobile / Tablet Bottom Tab Bar (App-like UX) */}
      <nav
        aria-label={pick("모바일 하단 메뉴", "Mobile Bottom Navigation")}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border-subtle bg-surface/95 backdrop-blur-md lg:hidden"
      >
        <div
          className={`grid ${
            visibleNavItems.length === 5
              ? "grid-cols-5"
              : visibleNavItems.length === 4
                ? "grid-cols-4"
                : "grid-cols-3"
          }`}
        >
          {visibleNavItems.map(({ href, labelKo, labelEn, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
                  active ? "text-caramel" : "text-[#786a60]"
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? "stroke-[2.3]" : ""}`} />
                <span>{pick(labelKo, labelEn)}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export function AppShell({
  children,
  isDemoMode,
  initialLocale = "ko",
  initialTheme = "light",
  initialIsSignedIn = false,
  isDomesticUser = true,
  regionSource = "accept_language",
  isAdmin = false,
  profileDisplayName = null,
  profileAvatarUrl = null,
  equippedBadgeEmoji = null,
}: AppShellProps) {
  return (
    <ThemeProvider initialTheme={initialTheme}>
      <LocaleProvider initialLocale={initialLocale}>
        <LoginModalProvider
          isConfigured={!isDemoMode}
          initialIsSignedIn={initialIsSignedIn}
          isDomesticUser={isDomesticUser}
          regionSource={regionSource}
        >
          <AppShellInner
            isDemoMode={isDemoMode}
            isAdmin={isAdmin}
            profileDisplayName={profileDisplayName}
            profileAvatarUrl={profileAvatarUrl}
            equippedBadgeEmoji={equippedBadgeEmoji}
          >
            {children}
          </AppShellInner>
        </LoginModalProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}
