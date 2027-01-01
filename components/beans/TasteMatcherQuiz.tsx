"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Compass,
  Coffee,
  RotateCcw,
  Sparkles,
  Sprout,
  Wand2,
} from "lucide-react";
import { CountryFlag } from "@/components/ui/CountryFlag";
import { GLOBAL_COFFEE_FARMS } from "@/lib/domain/global-coffee-farms";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { translateFlavorNote } from "@/lib/i18n/translations";

export interface TasteOriginCandidate {
  id: string;
  country_code: string;
  country_name: string;
  country_name_ko: string;
  region_name: string;
  region_name_ko: string;
  notes: string[];
}

type AcidityPref = "bright" | "balanced" | "rich";
type FlavorPref = "floral" | "berry" | "choco";
type StylePref = "filter" | "iced" | "espresso";

interface TasteArchetype {
  emoji: string;
  titleKo: string;
  titleEn: string;
  summaryKo: string;
  summaryEn: string;
  processKo: string;
  processEn: string;
  roastKo: string;
  roastEn: string;
  ratioHintKo: string;
  ratioHintEn: string;
  targetCountries: string[];
  keywords: string[];
}

function resolveArchetype(
  acidity: AcidityPref,
  flavor: FlavorPref,
  style: StylePref
): TasteArchetype {
  if (flavor === "floral" || (acidity === "bright" && style === "filter")) {
    return {
      emoji: "🌸",
      titleKo: "플로럴 필터 탐험가",
      titleEn: "Floral Filter Explorer",
      summaryKo:
        "자스민·베르가못·복숭아처럼 화사하고 깔끔한 클린컵을 즐기는 스페셜티 취향입니다.",
      summaryEn:
        "You love crisp, tea-like clean cups bursting with jasmine, bergamot, and stone fruit.",
      processKo: "워시드 (Washed)",
      processEn: "Washed",
      roastKo: "약배전 (Light)",
      roastEn: "Light Roast",
      ratioHintKo: "핸드드립 1:16 · 92°C",
      ratioHintEn: "Pour-over 1:16 · 92°C",
      targetCountries: ["ET", "PA", "KE", "CO"],
      keywords: ["자스민", "복숭아", "베르가못", "오렌지", "꽃", "시트러스", "레몬"],
    };
  }

  if (flavor === "berry" || (acidity === "bright" && style === "iced")) {
    return {
      emoji: "🍓",
      titleKo: "내추럴 베리 헌터",
      titleEn: "Natural Berry Hunter",
      summaryKo:
        "블루베리·딸기·열대과일처럼 쥬시한 단맛과 화려한 향이 폭발하는 원두가 잘 맞습니다.",
      summaryEn:
        "You thrive on juicy berry sweetness, tropical aromas, and expressive fruit-forward cups.",
      processKo: "내추럴 · 무산소 발효",
      processEn: "Natural / Anaerobic",
      roastKo: "약중배전 (Light-Medium)",
      roastEn: "Light-Medium",
      ratioHintKo: "아이스 드립 1:15 (얼음 40%)",
      ratioHintEn: "Iced Drip 1:15 (40% ice)",
      targetCountries: ["ET", "CO", "CR", "RW", "KE"],
      keywords: ["블루베리", "딸기", "베리", "와인", "열대과일", "망고", "체리", "포도"],
    };
  }

  if (acidity === "rich" || style === "espresso") {
    return {
      emoji: "🍫",
      titleKo: "클래식 초콜릿 마스터",
      titleEn: "Classic Chocolate Master",
      summaryKo:
        "다크초콜릿·구운 헤이즐넛·카라멜의 묵직한 바디와 긴 여운을 선호하는 취향입니다.",
      summaryEn:
        "You prefer velvety body, dark chocolate, roasted nuts, and sweet caramel finishes.",
      processKo: "펄프드 내추럴 · 허니 · 워시드",
      processEn: "Pulped Natural / Honey",
      roastKo: "중강배전 (Medium-Dark)",
      roastEn: "Medium-Dark",
      ratioHintKo: "에스프레소 1:2 · 라떼 추천",
      ratioHintEn: "Espresso 1:2 · Great with milk",
      targetCountries: ["BR", "GT", "ID", "CO", "SV"],
      keywords: ["초콜릿", "다크초콜릿", "견과", "헤이즐넛", "카라멜", "아몬드", "코코아", "스모키"],
    };
  }

  return {
    emoji: "🍯",
    titleKo: "스위트 밸런스 애호가",
    titleEn: "Sweet Balance Lover",
    summaryKo:
      "부드러운 산미와 꿀·카라멜 같은 단맛이 조화롭게 어우러지는 데일리 스페셜티 취향입니다.",
    summaryEn:
      "You love harmonious everyday cups balancing gentle fruit acidity with honeyed sweetness.",
    processKo: "허니 · 워시드",
    processEn: "Honey / Washed",
    roastKo: "중배전 (Medium)",
    roastEn: "Medium Roast",
    ratioHintKo: "핸드드립 1:15.5 · 91°C",
    ratioHintEn: "Pour-over 1:15.5 · 91°C",
    targetCountries: ["CO", "CR", "GT", "BR", "PE"],
    keywords: ["카라멜", "꿀", "사과", "밀크초콜릿", "견과", "오렌지", "설탕"],
  };
}

interface TasteMatcherQuizProps {
  origins: TasteOriginCandidate[];
  defaultOpen?: boolean;
  compact?: boolean;
  onSelectOriginForLog?: (originId: string, countryCode: string, farmName?: string, variety?: string) => void;
}

export function TasteMatcherQuiz({
  origins,
  defaultOpen = false,
  compact = false,
  onSelectOriginForLog,
}: TasteMatcherQuizProps) {
  const { locale, isEn, pick } = useLocale();
  const [expanded, setExpanded] = useState(defaultOpen);
  const [acidity, setAcidity] = useState<AcidityPref | null>(null);
  const [flavor, setFlavor] = useState<FlavorPref | null>(null);
  const [style, setStyle] = useState<StylePref | null>(null);

  const isComplete = Boolean(acidity && flavor && style);

  const result = useMemo(() => {
    if (!acidity || !flavor || !style) return null;
    const archetype = resolveArchetype(acidity, flavor, style);

    const scored = origins
      .map((origin) => {
        const countryRank = archetype.targetCountries.indexOf(
          origin.country_code.toUpperCase()
        );
        const countryScore =
          countryRank >= 0 ? (archetype.targetCountries.length - countryRank) * 8 : 0;

        const keywordHits = origin.notes.filter((note) =>
          archetype.keywords.some((kw) => note.includes(kw))
        ).length;

        const farm = GLOBAL_COFFEE_FARMS.find(
          (f) =>
            f.origin_id === origin.id ||
            f.country_code.toUpperCase() === origin.country_code.toUpperCase()
        );

        return {
          origin,
          farm,
          score: countryScore + keywordHits * 5 + (farm ? 2 : 0),
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    return { archetype, matches: scored };
  }, [acidity, flavor, origins, style]);

  function handleReset() {
    setAcidity(null);
    setFlavor(null);
    setStyle(null);
  }

  return (
    <div
      className={`rounded-2xl border border-caramel/25 bg-gradient-to-br from-caramel/8 via-surface to-origin/6 ${
        compact ? "p-4" : "p-5"
      } space-y-4`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-caramel text-white shadow-xs">
            <Wand2 className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-espresso">
              {pick(
                "3문항 내 입맛 원두 산지 추천",
                "3-Step Coffee Taste Matcher"
              )}
            </h3>
            <p className="text-[11px] text-[#7c6d63]">
              {pick(
                "좋아하는 맛 3가지만 고르면 딱 맞는 산지·가공방식·로스팅을 찾아드려요.",
                "Answer 3 quick picks to discover your ideal origin, process, and roast."
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full border border-caramel/35 bg-surface px-3.5 py-1.5 text-xs font-bold text-caramel transition hover:bg-caramel hover:text-white"
        >
          <Sparkles className="h-3.5 w-3.5" />
          {expanded
            ? pick("퀴즈 접기", "Hide Quiz")
            : pick("취향 찾기 시작", "Find My Beans")}
        </button>
      </div>

      {expanded && (
        <div className="space-y-4 border-t border-border-subtle pt-4">
          {/* Q1: Acidity & Body */}
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-espresso">
              {pick("1. 어떤 산미와 바디감을 좋아하세요?", "1. Acidity & Body Preference")}
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {(
                [
                  {
                    id: "bright",
                    ko: "화사한 산미 · 깔끔함",
                    en: "Bright & Tea-like",
                  },
                  {
                    id: "balanced",
                    ko: "단맛·산미 균형 밸런스",
                    en: "Sweet & Balanced",
                  },
                  {
                    id: "rich",
                    ko: "산미 적고 묵직·고소함",
                    en: "Low Acid & Rich Body",
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAcidity(opt.id)}
                  className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                    acidity === opt.id
                      ? "border-espresso bg-espresso text-amber-50 shadow-xs"
                      : "border-border-subtle bg-surface text-[#5f5248] hover:border-caramel/40 hover:text-espresso"
                  }`}
                >
                  {isEn ? opt.en : opt.ko}
                </button>
              ))}
            </div>
          </div>

          {/* Q2: Flavor Family */}
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-espresso">
              {pick("2. 가장 끌리는 향미 노트는?", "2. Favorite Flavor Family")}
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {(
                [
                  {
                    id: "floral",
                    ko: "🌸 꽃·복숭아·시트러스",
                    en: "🌸 Floral, Peach & Citrus",
                  },
                  {
                    id: "berry",
                    ko: "🍓 딸기·블루베리·와이니",
                    en: "🍓 Berry & Tropical Fruit",
                  },
                  {
                    id: "choco",
                    ko: "🍫 초콜릿·카라멜·견과",
                    en: "🍫 Chocolate, Caramel & Nuts",
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFlavor(opt.id)}
                  className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                    flavor === opt.id
                      ? "border-caramel bg-caramel text-white shadow-xs"
                      : "border-border-subtle bg-surface text-[#5f5248] hover:border-caramel/40 hover:text-espresso"
                  }`}
                >
                  {isEn ? opt.en : opt.ko}
                </button>
              ))}
            </div>
          </div>

          {/* Q3: Drinking Style */}
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-espresso">
              {pick("3. 주로 어떻게 내려 드시나요?", "3. How Do You Usually Brew?")}
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {(
                [
                  {
                    id: "filter",
                    ko: "☕ 따뜻한 핸드드립·필터",
                    en: "☕ Hot Pour-Over / Filter",
                  },
                  {
                    id: "iced",
                    ko: "🧊 아이스 드립·아아",
                    en: "🧊 Iced Drip / Iced Black",
                  },
                  {
                    id: "espresso",
                    ko: "🥛 에스프레소·라떼",
                    en: "🥛 Espresso & Milk Drinks",
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStyle(opt.id)}
                  className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                    style === opt.id
                      ? "border-origin bg-origin text-white shadow-xs"
                      : "border-border-subtle bg-surface text-[#5f5248] hover:border-origin/40 hover:text-espresso"
                  }`}
                >
                  {isEn ? opt.en : opt.ko}
                </button>
              ))}
            </div>
          </div>

          {/* Recommendation Result */}
          {isComplete && result && (
            <div className="rounded-2xl border border-border-subtle bg-surface p-4 shadow-xs space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-caramel/12 px-2.5 py-0.5 text-[11px] font-bold text-caramel">
                    <span>{result.archetype.emoji}</span>
                    <span>
                      {isEn
                        ? result.archetype.titleEn
                        : result.archetype.titleKo}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#5f5248]">
                    {isEn
                      ? result.archetype.summaryEn
                      : result.archetype.summaryKo}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-background px-2.5 py-1 text-[11px] font-semibold text-[#6e6056] hover:text-espresso"
                >
                  <RotateCcw className="h-3 w-3" />
                  {pick("다시 고르기", "Reset")}
                </button>
              </div>

              {/* Recommended Spec Badges */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-[11px]">
                <div className="rounded-xl bg-background px-3 py-2">
                  <span className="text-[#8a7c71]">{pick("추천 가공방식", "Process")}</span>
                  <div className="mt-0.5 font-bold text-espresso">
                    {isEn ? result.archetype.processEn : result.archetype.processKo}
                  </div>
                </div>
                <div className="rounded-xl bg-background px-3 py-2">
                  <span className="text-[#8a7c71]">{pick("추천 로스팅", "Roast")}</span>
                  <div className="mt-0.5 font-bold text-espresso">
                    {isEn ? result.archetype.roastEn : result.archetype.roastKo}
                  </div>
                </div>
                <div className="rounded-xl bg-background px-3 py-2">
                  <span className="text-[#8a7c71]">{pick("추천 추출", "Brew Guide")}</span>
                  <div className="mt-0.5 font-bold text-caramel">
                    {isEn ? result.archetype.ratioHintEn : result.archetype.ratioHintKo}
                  </div>
                </div>
              </div>

              {/* Top 3 Matching Origins */}
              {result.matches.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-espresso">
                    <span className="inline-flex items-center gap-1.5">
                      <Compass className="h-3.5 w-3.5 text-origin" />
                      {pick("내 입맛 맞춤 산지 TOP 3", "Top 3 Matching Origins")}
                    </span>
                    <Link
                      href="/bean-map"
                      className="text-[11px] font-semibold text-origin hover:underline"
                    >
                      {pick("원두 지도에서 탐색 →", "Explore Bean Map →")}
                    </Link>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-3">
                    {result.matches.map(({ origin, farm }) => {
                      const recordHref = farm
                        ? `/beans?originId=${encodeURIComponent(origin.id)}&country=${encodeURIComponent(origin.country_code)}&farm=${encodeURIComponent(farm.name_ko)}&variety=${encodeURIComponent(farm.varieties[0] ?? "")}#new-log`
                        : `/beans?originId=${encodeURIComponent(origin.id)}&country=${encodeURIComponent(origin.country_code)}#new-log`;

                      return (
                        <div
                          key={origin.id}
                          className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-background p-3 space-y-2"
                        >
                          <div>
                            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-origin">
                              <CountryFlag
                                code={origin.country_code}
                                name={origin.country_name_ko}
                                size="xs"
                              />
                              <span className="truncate">
                                {isEn ? origin.country_name : origin.country_name_ko}
                              </span>
                            </div>
                            <div className="mt-0.5 truncate text-xs font-bold text-espresso">
                              {isEn ? origin.region_name : origin.region_name_ko}
                            </div>
                            {farm && (
                              <div className="mt-1 inline-flex items-center gap-1 truncate text-[10px] font-medium text-amber-800 dark:text-amber-300">
                                <Sprout className="h-3 w-3 shrink-0" />
                                <span className="truncate">
                                  {isEn ? farm.name : farm.name_ko}
                                </span>
                              </div>
                            )}
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {origin.notes.slice(0, 2).map((note) => (
                                <span
                                  key={note}
                                  className="rounded bg-surface px-1.5 py-0.5 text-[10px] text-[#6e6056]"
                                >
                                  {translateFlavorNote(note, locale)}
                                </span>
                              ))}
                            </div>
                          </div>

                          {onSelectOriginForLog ? (
                            <button
                              type="button"
                              onClick={() =>
                                onSelectOriginForLog(
                                  origin.id,
                                  origin.country_code,
                                  farm?.name_ko,
                                  farm?.varieties[0]
                                )
                              }
                              className="inline-flex items-center justify-center gap-1 rounded-lg bg-origin/10 px-2 py-1.5 text-[11px] font-semibold text-origin transition hover:bg-origin/20"
                            >
                              <Coffee className="h-3 w-3" />
                              {pick("이 산지로 기록", "Log This Origin")}
                            </button>
                          ) : (
                            <Link
                              href={recordHref}
                              className="inline-flex items-center justify-center gap-1 rounded-lg bg-origin/10 px-2 py-1.5 text-[11px] font-semibold text-origin transition hover:bg-origin/20"
                            >
                              <Coffee className="h-3 w-3" />
                              {pick("이 산지 기록하기", "Log This Origin")}
                            </Link>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
