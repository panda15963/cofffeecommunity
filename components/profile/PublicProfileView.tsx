"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Clock,
  Coffee,
  Compass,
  Globe2,
  Heart,
  MapPin,
  MessageCircle,
  Scale,
  Settings,
  Sparkles,
  Star,
  Thermometer,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { toggleFollowUserAction } from "@/app/actions/social";
import { useLoginModal } from "@/components/auth/LoginModalContext";
import { TasteAnalyticsCard } from "@/components/profile/TasteAnalyticsCard";
import { CountryFlag } from "@/components/ui/CountryFlag";
import { formatSeconds } from "@/lib/domain/constants";
import type { PublicUserProfileData } from "@/lib/domain/queries";
import { useLocale } from "@/lib/i18n/LocaleContext";
import {
  getBrewMethodLabel,
  getCountryNameEn,
  getProcessLabel,
  getRoastLabel,
  localizeSampleBeanLog,
  localizeSamplePost,
  translateFlavorNote,
} from "@/lib/i18n/translations";

interface PublicProfileViewProps {
  data: PublicUserProfileData;
}

export function PublicProfileView({ data }: PublicProfileViewProps) {
  const { openLoginModal } = useLoginModal();
  const { locale, pick } = useLocale();

  const [tab, setTab] = useState<"posts" | "beans" | "tours">("posts");
  const [isFollowing, setIsFollowing] = useState(data.isFollowing);
  const [followerCount, setFollowerCount] = useState(data.followerCount);
  const [busyFollow, setBusyFollow] = useState(false);

  const conqueredCountries = useMemo(() => {
    const map = new Map<
      string,
      { code: string; nameKo: string; count: number }
    >();
    for (const log of data.beanLogs) {
      const code = log.origin_country_code.toUpperCase();
      const prev = map.get(code);
      if (prev) {
        prev.count += 1;
      } else {
        map.set(code, { code, nameKo: log.origin_country_ko, count: 1 });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [data.beanLogs]);

  async function handleFollowToggle() {
    if (busyFollow) return;
    const prev = isFollowing;
    setIsFollowing(!prev);
    setFollowerCount((c) => Math.max(0, c + (prev ? -1 : 1)));
    setBusyFollow(true);

    const res = await toggleFollowUserAction(data.id, prev);
    setBusyFollow(false);

    if (res.requiresAuth || !res.ok) {
      setIsFollowing(prev);
      setFollowerCount((c) => Math.max(0, c + (prev ? 1 : -1)));
      if (res.requiresAuth) openLoginModal();
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1 text-xs font-semibold text-[#6e6056] hover:text-espresso"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {pick("홈카페 피드로 돌아가기", "Back to Home Cafe Feed")}
      </Link>

      {/* Profile Header Card */}
      <section className="rounded-3xl border border-border-subtle bg-gradient-to-br from-[#2d1c13] via-[#3f271a] to-[#24160e] p-6 sm:p-8 text-amber-50 shadow-sm">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-4">
            {data.avatar_url ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={data.avatar_url}
                alt={data.display_name}
                className="h-16 w-16 shrink-0 rounded-full border-2 border-amber-200/40 object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white/15 text-lg font-bold text-amber-100">
                {data.display_name.slice(0, 2)}
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight">
                  {data.display_name}
                </h1>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-medium text-amber-200">
                  @{data.username}
                </span>
                {data.favorite_brew_method && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-caramel/30 px-2.5 py-0.5 text-[11px] font-semibold text-amber-100">
                    <Coffee className="h-3 w-3" />
                    {getBrewMethodLabel(data.favorite_brew_method, locale)}
                  </span>
                )}
              </div>
              {data.bio && (
                <p className="max-w-xl text-xs leading-relaxed text-amber-100/85">
                  {data.bio}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-amber-100/80">
                <span>
                  <strong className="text-white">{followerCount}</strong>{" "}
                  {pick("팔로워", "Followers")}
                </span>
                <span>
                  <strong className="text-white">{data.followingCount}</strong>{" "}
                  {pick("팔로잉", "Following")}
                </span>
                <span>
                  <strong className="text-white">{data.posts.length}</strong>{" "}
                  {pick("레시피", "Recipes")}
                </span>
                <span>
                  <strong className="text-white">{data.beanLogs.length}</strong>{" "}
                  {pick("원두 노트", "Bean Logs")}
                </span>
                <span>
                  <strong className="text-white">
                    {conqueredCountries.length}
                  </strong>{" "}
                  {pick("정복 산지국", "Countries")}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {data.isSelf ? (
              <Link
                href="/profile"
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-espresso shadow-xs transition hover:bg-amber-50"
              >
                <Settings className="h-3.5 w-3.5" />
                {pick("내 프로필 관리", "Manage My Profile")}
              </Link>
            ) : (
              <button
                type="button"
                disabled={busyFollow}
                onClick={handleFollowToggle}
                className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold transition ${
                  isFollowing
                    ? "border border-white/30 bg-white/10 text-white hover:bg-white/20"
                    : "bg-caramel text-white hover:bg-[#9c4c13]"
                }`}
              >
                {isFollowing ? (
                  <>
                    <UserCheck className="h-3.5 w-3.5" />
                    {pick("팔로잉 중", "Following")}
                  </>
                ) : (
                  <>
                    <UserPlus className="h-3.5 w-3.5" />
                    {pick("팔로우", "Follow")}
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Origin Stamps + Taste Analytics */}
      {conqueredCountries.length > 0 && (
        <section className="rounded-3xl border border-border-subtle bg-surface p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-espresso">
              <Globe2 className="h-4 w-4 text-origin" />
              {pick("정복한 원두 산지 스탬프", "Conquered Coffee Origins")} (
              {conqueredCountries.length})
            </h2>
            <Link
              href="/bean-map"
              className="text-xs font-semibold text-origin hover:underline"
            >
              {pick("원두 지도 보기", "Explore Bean Map")}
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {conqueredCountries.map((c) => (
              <span
                key={c.code}
                className="inline-flex items-center gap-1.5 rounded-full border border-origin/25 bg-origin/10 px-3 py-1 text-xs font-semibold text-origin"
              >
                <CountryFlag
                  code={c.code}
                  name={locale === "en" ? getCountryNameEn(c.code, c.nameKo) : c.nameKo}
                  size="xs"
                />
                <span>
                  {locale === "en" ? getCountryNameEn(c.code, c.nameKo) : c.nameKo}
                </span>
                <span className="rounded-full bg-white/60 px-1.5 text-[10px] font-bold">
                  {c.count}
                </span>
              </span>
            ))}
          </div>
        </section>
      )}

      {data.beanLogs.length > 0 && (
        <TasteAnalyticsCard
          logs={data.beanLogs}
          personalOrigins={data.originStats}
          locale={locale}
        />
      )}

      {/* Tabs: Recipes / Bean Logs / Public Tours */}
      <div className="space-y-4">
        <div className="inline-flex rounded-full border border-border-subtle bg-surface p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab("posts")}
            className={`rounded-full px-4 py-1.5 transition ${
              tab === "posts"
                ? "bg-espresso text-amber-50"
                : "text-[#6e6056] hover:text-espresso"
            }`}
          >
            {pick("홈카페 레시피", "Recipes")} ({data.posts.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("beans")}
            className={`rounded-full px-4 py-1.5 transition ${
              tab === "beans"
                ? "bg-espresso text-amber-50"
                : "text-[#6e6056] hover:text-espresso"
            }`}
          >
            {pick("원두 노트", "Bean Logs")} ({data.beanLogs.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("tours")}
            className={`rounded-full px-4 py-1.5 transition ${
              tab === "tours"
                ? "bg-espresso text-amber-50"
                : "text-[#6e6056] hover:text-espresso"
            }`}
          >
            {pick("공개 카페 투어", "Cafe Tours")} ({data.collections.length})
          </button>
        </div>

        {/* Tab 1: Home Cafe Posts */}
        {tab === "posts" &&
          (data.posts.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border-subtle bg-surface p-10 text-center text-xs text-[#7c6d63]">
              {pick(
                "아직 공유한 홈카페 레시피가 없습니다.",
                "No shared home cafe recipes yet."
              )}
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {data.posts.map((rawPost) => {
                const post = localizeSamplePost(rawPost, locale);
                return (
                <article
                  key={post.id}
                  className="flex flex-col justify-between rounded-3xl border border-border-subtle bg-surface p-5 shadow-xs space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-caramel/10 px-2.5 py-0.5 text-[11px] font-semibold text-caramel">
                        {getBrewMethodLabel(post.brew_method, locale)}
                      </span>
                      <span className="text-[11px] text-[#8a7c71]">
                        {post.created_at.slice(0, 10)}
                      </span>
                    </div>
                    {post.photos[0] && (
                      <div className="h-36 overflow-hidden rounded-2xl border border-border-subtle bg-surface-muted">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={post.photos[0]}
                          alt={post.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    <div>
                      <h3 className="text-sm font-bold text-espresso">
                        {post.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#5f5248] line-clamp-3">
                        {post.content}
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-2 rounded-2xl bg-background p-2.5 text-center text-[11px]">
                      <div>
                        <div className="flex items-center justify-center gap-0.5 text-[10px] text-[#7c6d63]">
                          <Scale className="h-3 w-3" />
                          {pick("비율", "Ratio")}
                        </div>
                        <div className="font-bold text-espresso">
                          {post.recipe.dose_g ?? "-"}g /{" "}
                          {post.recipe.water_ml ?? "-"}ml
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center justify-center gap-0.5 text-[10px] text-[#7c6d63]">
                          <Thermometer className="h-3 w-3" />
                          {pick("온도", "Temp")}
                        </div>
                        <div className="font-bold text-espresso">
                          {post.recipe.water_temp_c
                            ? `${post.recipe.water_temp_c}°C`
                            : "-"}
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center justify-center gap-0.5 text-[10px] text-[#7c6d63]">
                          <Clock className="h-3 w-3" />
                          {pick("시간", "Time")}
                        </div>
                        <div className="font-bold text-espresso">
                          {formatSeconds(post.recipe.total_time_sec)}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 border-t border-border-subtle pt-3 text-xs text-[#6e6056]">
                    <span className="inline-flex items-center gap-1">
                      <Heart className="h-3.5 w-3.5" />
                      {post.like_count}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageCircle className="h-3.5 w-3.5" />
                      {post.comment_count}
                    </span>
                  </div>
                </article>
                );
              })}
            </div>
          ))}

        {/* Tab 2: Bean Logs */}
        {tab === "beans" &&
          (data.beanLogs.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border-subtle bg-surface p-10 text-center text-xs text-[#7c6d63]">
              {pick(
                "공개된 원두 테이스팅 노트가 없습니다.",
                "No public bean tasting notes yet."
              )}
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {data.beanLogs.map((rawLog) => {
                const log = localizeSampleBeanLog(rawLog, locale);
                return (
                <article
                  key={log.id}
                  className="rounded-3xl border border-border-subtle bg-surface p-5 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-origin/10 px-2.5 py-0.5 text-xs font-semibold text-origin">
                      <CountryFlag
                        code={log.origin_country_code}
                        name={log.origin_country_ko}
                        size="xs"
                      />
                      <span>
                        {log.origin_country_ko} · {log.origin_region_ko}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-caramel">
                      <Star className="h-3.5 w-3.5 fill-caramel" />
                      {log.rating.toFixed(1)}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-espresso">
                      {log.bean_name}
                    </h3>
                    <p className="text-xs text-[#7c6d63]">
                      {log.roaster_name} · {getProcessLabel(log.process, locale)}{" "}
                      · {getRoastLabel(log.roast_level, locale)}
                    </p>
                  </div>
                  {log.flavor_notes.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {log.flavor_notes.map((note) => (
                        <span
                          key={note}
                          className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-espresso"
                        >
                          <Sparkles className="h-2.5 w-2.5 text-caramel" />
                          {translateFlavorNote(note, locale)}
                        </span>
                      ))}
                    </div>
                  )}
                  {log.memo && (
                    <p className="text-xs leading-relaxed text-[#5f5248]">
                      {log.memo}
                    </p>
                  )}
                  <div className="text-[11px] text-[#8a7c71]">
                    {log.tasted_at}
                  </div>
                </article>
                );
              })}
            </div>
          ))}

        {/* Tab 3: Public Cafe Tours */}
        {tab === "tours" &&
          (data.collections.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border-subtle bg-surface p-10 text-center text-xs text-[#7c6d63]">
              {pick(
                "공개된 카페 투어 컬렉션이 없습니다.",
                "No public cafe tour collections yet."
              )}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {data.collections.map((col) => (
                <Link
                  key={col.id}
                  href={`/tours/${encodeURIComponent(col.share_slug)}`}
                  className="rounded-3xl border border-border-subtle bg-surface p-5 shadow-xs transition hover:border-caramel/50 hover:shadow-md space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-caramel">
                      <Compass className="h-3.5 w-3.5" />
                      {col.city_tag || pick("카페 투어", "Cafe Tour")}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#7c6d63]">
                      <MapPin className="h-3 w-3" />
                      {col.items.length}
                      {pick("곳", " cafes")}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-espresso">
                    {col.title}
                  </h3>
                  {col.description && (
                    <p className="text-xs text-[#5f5248] line-clamp-2">
                      {col.description}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          ))}
      </div>
    </div>
  );
}
