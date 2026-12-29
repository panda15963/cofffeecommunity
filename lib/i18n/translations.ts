import type {
  BeanInventoryStatus,
  BrewMethod,
  ProcessMethod,
  RoastLevel,
} from "@/lib/domain/types";
import type { ContinentName } from "@/lib/domain/world-locations";

export type Locale = "ko" | "en";

export const LOCALE_COOKIE_NAME = "brew_locale";

export const BREW_METHOD_I18N: Record<BrewMethod, { ko: string; en: string }> = {
  pour_over: { ko: "핸드드립", en: "Pour Over" },
  espresso: { ko: "에스프레소", en: "Espresso" },
  aeropress: { ko: "에어로프레스", en: "AeroPress" },
  french_press: { ko: "프렌치프레스", en: "French Press" },
  cold_brew: { ko: "콜드브루", en: "Cold Brew" },
  moka_pot: { ko: "모카포트", en: "Moka Pot" },
  syphon: { ko: "사이폰", en: "Syphon" },
};

export const PROCESS_METHOD_I18N: Record<
  ProcessMethod,
  { ko: string; en: string }
> = {
  washed: { ko: "워시드", en: "Washed" },
  natural: { ko: "내추럴", en: "Natural" },
  honey: { ko: "허니", en: "Honey" },
  anaerobic: { ko: "무산소 발효", en: "Anaerobic" },
  wet_hulled: { ko: "웻헐링", en: "Wet-Hulled" },
  experimental: { ko: "익스페리멘탈", en: "Experimental" },
};

export const ROAST_LEVEL_I18N: Record<RoastLevel, { ko: string; en: string }> = {
  light: { ko: "라이트", en: "Light" },
  light_medium: { ko: "라이트 미디엄", en: "Light-Medium" },
  medium: { ko: "미디엄", en: "Medium" },
  medium_dark: { ko: "미디엄 다크", en: "Medium-Dark" },
  dark: { ko: "다크", en: "Dark" },
};

export const INVENTORY_STATUS_I18N: Record<
  BeanInventoryStatus,
  { ko: string; en: string }
> = {
  degassing: { ko: "디개싱 중", en: "Degassing" },
  peak: { ko: "피크 타임", en: "Peak" },
  finished: { ko: "소진 완료", en: "Finished" },
};

export const CONTINENT_I18N: Record<
  ContinentName,
  { ko: string; en: string; subtitleKo: string; subtitleEn: string }
> = {
  아시아: {
    ko: "아시아",
    en: "Asia",
    subtitleKo: "동아시아·동남아·남아시아·중앙아",
    subtitleEn: "East, SE, South & Central Asia",
  },
  유럽: {
    ko: "유럽",
    en: "Europe",
    subtitleKo: "서유럽·북유럽·남유럽·동유럽",
    subtitleEn: "West, North, South & East Europe",
  },
  "북미·중미": {
    ko: "북미·중미",
    en: "N. & C. America",
    subtitleKo: "북미·중앙아메리카·카리브해",
    subtitleEn: "North, Central America & Caribbean",
  },
  오세아니아: {
    ko: "오세아니아",
    en: "Oceania",
    subtitleKo: "호주·뉴질랜드·태평양 도서",
    subtitleEn: "Australia, NZ & Pacific Islands",
  },
  남미: {
    ko: "남미",
    en: "South America",
    subtitleKo: "남아메리카 전 국가",
    subtitleEn: "All South American nations",
  },
  "중동·아프리카": {
    ko: "중동·아프리카",
    en: "Middle East & Africa",
    subtitleKo: "서아시아(중동)·아프리카 전 국가",
    subtitleEn: "Middle East & All Africa",
  },
};

export const COFFEE_REGION_I18N: Record<
  string,
  { ko: string; en: string; subtitleKo: string; subtitleEn: string }
> = {
  전체: {
    ko: "전체",
    en: "All Belt",
    subtitleKo: "커피 벨트 전체",
    subtitleEn: "Entire Coffee Belt",
  },
  "아프리카·중동": {
    ko: "아프리카·중동",
    en: "Africa & ME",
    subtitleKo: "에티오피아·케냐·예멘·사우디 등",
    subtitleEn: "Ethiopia, Kenya, Yemen, Saudi...",
  },
  "중미·카리브": {
    ko: "중미·카리브",
    en: "Central America",
    subtitleKo: "파나마·코스타리카·과테말라·자메이카 등",
    subtitleEn: "Panama, Costa Rica, Guatemala...",
  },
  남미: {
    ko: "남미",
    en: "South America",
    subtitleKo: "콜롬비아·브라질·페루·볼리비아 등",
    subtitleEn: "Colombia, Brazil, Peru, Bolivia...",
  },
  "아시아·태평양": {
    ko: "아시아·태평양",
    en: "Asia-Pacific",
    subtitleKo: "인도네시아·베트남·대만·하와이 등",
    subtitleEn: "Indonesia, Vietnam, Taiwan, Hawaii...",
  },
};

export function getBrewMethodLabel(method: BrewMethod, locale: Locale): string {
  return BREW_METHOD_I18N[method]?.[locale] ?? method;
}

export function getProcessLabel(process: ProcessMethod, locale: Locale): string {
  return PROCESS_METHOD_I18N[process]?.[locale] ?? process;
}

export function getRoastLabel(roast: RoastLevel, locale: Locale): string {
  return ROAST_LEVEL_I18N[roast]?.[locale] ?? roast;
}

export function getInventoryLabel(
  status: BeanInventoryStatus,
  locale: Locale
): string {
  return INVENTORY_STATUS_I18N[status]?.[locale] ?? status;
}

export function getDegassingBadgeText(
  roastedAt: string | null | undefined,
  status: BeanInventoryStatus | undefined,
  referenceDateIso: string,
  locale: Locale
): { text: string; tone: "amber" | "emerald" | "muted" } {
  if (status === "finished") {
    return {
      text: locale === "en" ? "Finished" : "소진 완료",
      tone: "muted",
    };
  }
  if (!roastedAt) {
    if (status === "degassing") {
      return {
        text: locale === "en" ? "Degassing" : "디개싱 중",
        tone: "amber",
      };
    }
    return {
      text: locale === "en" ? "Peak Window" : "피크 타임",
      tone: "emerald",
    };
  }
  const roastedMs = Date.parse(roastedAt);
  if (!Number.isFinite(roastedMs)) {
    return {
      text: locale === "en" ? "Peak Window" : "피크 타임",
      tone: "emerald",
    };
  }
  const todayMs = Date.parse(referenceDateIso);
  const diffDays = Math.max(
    0,
    Math.round((todayMs - roastedMs) / (1000 * 60 * 60 * 24))
  );

  if (diffDays < 5) {
    return {
      text:
        locale === "en"
          ? `D+${diffDays} · Degassing`
          : `D+${diffDays} · 디개싱 중`,
      tone: "amber",
    };
  }
  if (diffDays <= 28) {
    return {
      text:
        locale === "en"
          ? `D+${diffDays} · Peak to brew`
          : `D+${diffDays} · 지금 마시기 좋아요`,
      tone: "emerald",
    };
  }
  return {
    text:
      locale === "en"
        ? `D+${diffDays} · Resting / Aged`
        : `D+${diffDays} · 에이징 구간`,
    tone: "muted",
  };
}
