import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { BookOpen, Coffee, Globe2, MapPin } from "lucide-react";
import { CafeCollectionsPanel } from "@/components/profile/CafeCollectionsPanel";
import { LinkedAccountsCard } from "@/components/profile/LinkedAccountsCard";
import { ProfileEditor } from "@/components/profile/ProfileEditor";
import { TasteAnalyticsCard } from "@/components/profile/TasteAnalyticsCard";
import { CountryFlag } from "@/components/ui/CountryFlag";
import { LOCALE_COOKIE_NAME, type Locale } from "@/lib/i18n/translations";
import {
  getBeanLogs,
  getBeanMapStats,
  getCafeCount,
  getHomeCafePosts,
  getUserCafeCollections,
} from "@/lib/domain/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "마이 커피 여권",
};

const DEMO_GEAR = [
  "Hario V60 02 Ceramic",
  "Comandante C40 MK4",
  "Fellow Stagg EKG",
  "Flair 58",
  "Acaia Lunar",
];

async function ProfileContent() {
  const cookieStore = await cookies();
  const locale: Locale =
    cookieStore.get(LOCALE_COOKIE_NAME)?.value === "en" ? "en" : "ko";
  const isEn = locale === "en";
  const supabase = await createSupabaseServerClient();
  const authRes = supabase ? await supabase.auth.getUser() : null;
  const user = authRes?.data.user ?? null;

  const profileRes =
    supabase && user
      ? await supabase
          .from("profiles")
          .select("display_name, username, bio, avatar_url, gear_list")
          .eq("id", user.id)
          .maybeSingle()
      : null;

  const targetUserId = user?.id ?? "demo-user";

  const [logsRes, personalMapRes, cafeCount, postsRes, userCollections] =
    await Promise.all([
      getBeanLogs(),
      getBeanMapStats(targetUserId),
      getCafeCount(),
      getHomeCafePosts(),
      getUserCafeCollections(),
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
    profileRes?.data?.display_name ??
    (user?.user_metadata?.full_name as string | undefined) ??
    user?.email?.split("@")[0] ??
    (isEn ? "Minsu Brewer (Preview)" : "민수 브루어 (프리뷰)");

  const username =
    profileRes?.data?.username ?? user?.email?.split("@")[0] ?? "minsu_brew";

  const bio =
    profileRes?.data?.bio ||
    (user
      ? isEn
        ? "Exploring global specialty coffee origins, cafes, and home-brewing recipes."
        : "전 세계 원두와 카페, 나만의 홈카페 레시피를 기록하고 있습니다."
      : isEn
        ? "Sign in to save your coffee origin passport and home cafe gear."
        : "로그인하면 나만의 원두 여권과 홈카페 장비가 Supabase 계정에 저장됩니다.");

  const avatarUrl =
    profileRes?.data?.avatar_url ??
    (user?.user_metadata?.avatar_url as string | undefined) ??
    null;

  const gearList =
    profileRes?.data?.gear_list && profileRes.data.gear_list.length > 0
      ? profileRes.data.gear_list
      : user
        ? []
        : DEMO_GEAR;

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
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-6">
      <ProfileEditor
        initialProfile={{
          display_name: displayName,
          username,
          bio,
          avatar_url: avatarUrl,
          gear_list: gearList,
        }}
        isSignedIn={Boolean(user)}
        statsSlot={statsSlot}
        stampsSlot={stampsSlot}
      />

      <TasteAnalyticsCard
        logs={myLogs}
        personalOrigins={personalMapRes.data}
        locale={locale}
      />

      <CafeCollectionsPanel initialCollections={userCollections} />

      <LinkedAccountsCard
        isSignedIn={Boolean(user)}
        userEmail={user?.email ?? null}
      />
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-[#7c6d63]">
          프로필을 불러오는 중...
        </div>
      }
    >
      <ProfileContent />
    </Suspense>
  );
}
