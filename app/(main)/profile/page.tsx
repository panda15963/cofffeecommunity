import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BookOpen, Coffee, Globe2, MapPin } from "lucide-react";
import { BeanEconomyPanel } from "@/components/economy/BeanEconomyPanel";
import { AccountDeletionCard } from "@/components/profile/AccountDeletionCard";
import { CafeCollectionsPanel } from "@/components/profile/CafeCollectionsPanel";
import { LinkedAccountsCard } from "@/components/profile/LinkedAccountsCard";
import { PasswordSecurityCard } from "@/components/profile/PasswordSecurityCard";
import { ProfileEditor } from "@/components/profile/ProfileEditor";
import { TasteAnalyticsCard } from "@/components/profile/TasteAnalyticsCard";
import { CountryFlag } from "@/components/ui/CountryFlag";
import { getUserBeanEconomySnapshot } from "@/lib/economy/server";
import { detectVisitorRegion, resolveInitialLocale } from "@/lib/geo/region";
import { LOCALE_COOKIE_NAME } from "@/lib/i18n/translations";
import {
  getBeanLogs,
  getBeanMapStats,
  getCafeCount,
  getHomeCafePosts,
  getUserCafeCollections,
} from "@/lib/domain/queries";
import { getAppMeta } from "@/lib/supabase/appMetadata";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "마이 커피 여권",
};

async function ProfileContent() {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const visitorRegion = detectVisitorRegion(headerStore);
  const locale = resolveInitialLocale(
    cookieStore.get(LOCALE_COOKIE_NAME)?.value,
    visitorRegion
  );
  const isEn = locale === "en";
  const supabase = await createSupabaseServerClient();
  const authRes = supabase ? await supabase.auth.getUser() : null;
  const user = authRes?.data.user ?? null;

  if (!supabase || !user) {
    redirect("/login?next=/profile");
  }

  const profileRes = await supabase
    .from("profiles")
    .select("display_name, username, bio, avatar_url, gear_list")
    .eq("id", user.id)
    .maybeSingle();

  const targetUserId = user.id;

  const [
    logsRes,
    personalMapRes,
    cafeCount,
    postsRes,
    userCollections,
    economySnapshot,
  ] = await Promise.all([
    getBeanLogs(),
    getBeanMapStats(targetUserId),
    getCafeCount(),
    getHomeCafePosts(),
    getUserCafeCollections(),
    getUserBeanEconomySnapshot(supabase, user),
  ]);

  const myLogs = logsRes.data.filter((l) => l.user_id === targetUserId);
  const conqueredOrigins = personalMapRes.data.filter((s) => s.log_count > 0);
  const conqueredCountries = Array.from(
    new Map(
      conqueredOrigins.map((o) => [
        o.country_code,
        {
          code: o.country_code,
          name: isEn ? o.country_name : o.country_name_ko,
        },
      ])
    ).values()
  );

  const displayName =
    profileRes.data?.display_name ??
    (user.user_metadata?.full_name as string | undefined) ??
    user.email?.split("@")[0] ??
    (isEn ? "Brewer" : "브루어");

  const username =
    profileRes.data?.username ?? user.email?.split("@")[0] ?? "brewer";

  const bio =
    profileRes.data?.bio ||
    (isEn
      ? "Exploring global specialty coffee origins, cafes, and home-brewing recipes."
      : "전 세계 원두와 카페, 나만의 홈카페 레시피를 기록하고 있습니다.");

  const avatarUrl =
    profileRes.data?.avatar_url ??
    (user.user_metadata?.avatar_url as string | undefined) ??
    null;

  const gearList =
    profileRes.data?.gear_list && profileRes.data.gear_list.length > 0
      ? profileRes.data.gear_list
      : [];

  const recoveryMeta = getAppMeta(user).recovery_security as
    | { hash?: string; issuedAt?: string }
    | undefined;
  const hasRecoveryCode = Boolean(recoveryMeta?.hash);
  const recoveryIssuedAt =
    typeof recoveryMeta?.issuedAt === "string" ? recoveryMeta.issuedAt : null;

  const statsSlot = (
    <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
      <Link
        href="/beans"
        className="rounded-2xl bg-background p-4 transition hover:bg-surface-muted"
      >
        <BookOpen className="h-4 w-4 text-caramel" />
        <div className="mt-2 text-2xl font-bold text-espresso">
          {myLogs.length}
        </div>
        <div className="text-xs text-[#7c6d63]">
          {isEn ? "My Bean Logs" : "내 원두 기록"}
        </div>
      </Link>

      <Link
        href="/bean-map"
        className="rounded-2xl bg-background p-4 transition hover:bg-surface-muted"
      >
        <Globe2 className="h-4 w-4 text-origin" />
        <div className="mt-2 text-2xl font-bold text-espresso">
          {conqueredCountries.length}
          {isEn ? "" : "개국"}
        </div>
        <div className="text-xs text-[#7c6d63]">
          {isEn ? "Origins Conquered" : "정복한 원두 산지"}
        </div>
      </Link>

      <Link
        href="/cafe-map"
        className="rounded-2xl bg-background p-4 transition hover:bg-surface-muted"
      >
        <MapPin className="h-4 w-4 text-caramel" />
        <div className="mt-2 text-2xl font-bold text-espresso">
          {cafeCount.toLocaleString()}
        </div>
        <div className="text-xs text-[#7c6d63]">
          {isEn ? "Global Cafe Pins" : "전 세계 카페 핀"}
        </div>
      </Link>

      <Link
        href="/"
        className="rounded-2xl bg-background p-4 transition hover:bg-surface-muted"
      >
        <Coffee className="h-4 w-4 text-espresso" />
        <div className="mt-2 text-2xl font-bold text-espresso">
          {postsRes.data.length}
        </div>
        <div className="text-xs text-[#7c6d63]">
          {isEn ? "Home Cafe Recipes" : "홈카페 레시피"}
        </div>
      </Link>
    </div>
  );

  const stampsSlot = (
    <section className="rounded-3xl border border-border-subtle bg-surface p-6 shadow-xs space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-espresso">
          {isEn ? "Coffee Origin Passport Stamps" : "원두 여권 스탬프"}
        </h2>
        <Link
          href="/bean-map"
          className="text-xs font-semibold text-origin hover:underline"
        >
          {isEn ? "Open Bean Map →" : "원두 지도 열기 →"}
        </Link>
      </div>
      {conqueredCountries.length === 0 ? (
        <p className="rounded-xl bg-background p-3 text-xs text-[#7c6d63]">
          {isEn
            ? "No origin stamps yet. Log your first coffee bean to earn your first stamp!"
            : "아직 찍힌 스탬프가 없습니다. 원두 기록을 남기면 첫 번째 산지 스탬프가 찍힙니다!"}
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {conqueredCountries.map((c) => (
            <span
              key={c.code}
              className="inline-flex items-center gap-2 rounded-full border border-origin/30 bg-origin/10 px-3 py-1.5 text-xs font-semibold text-origin"
            >
              <CountryFlag code={c.code} name={c.name} size="sm" />
              <span>{c.name}</span>
            </span>
          ))}
        </div>
      )}
    </section>
  );

  return (
    <div className="w-full px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <ProfileEditor
        initialProfile={{
          display_name: displayName,
          username,
          bio,
          avatar_url: avatarUrl,
          gear_list: gearList,
        }}
        statsSlot={statsSlot}
        stampsSlot={stampsSlot}
      />

      {economySnapshot && (
        <BeanEconomyPanel initialSnapshot={economySnapshot} />
      )}

      <TasteAnalyticsCard
        logs={myLogs}
        personalOrigins={personalMapRes.data}
        locale={locale}
      />

      <CafeCollectionsPanel initialCollections={userCollections} />

      <LinkedAccountsCard
        userEmail={user.email ?? null}
        isDomesticUser={visitorRegion.isDomestic}
        regionSource={visitorRegion.source}
      />

      <PasswordSecurityCard
        hasRecoveryCode={hasRecoveryCode}
        recoveryIssuedAt={recoveryIssuedAt}
      />

      <AccountDeletionCard />
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="w-full px-4 py-12 text-center text-sm text-[#7c6d63]">
          프로필을 불러오는 중...
        </div>
      }
    >
      <ProfileContent />
    </Suspense>
  );
}
