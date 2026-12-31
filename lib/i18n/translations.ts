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

const FLAVOR_NOTE_EN: Record<string, string> = {
  자스민: "Jasmine",
  베르가못: "Bergamot",
  복숭아: "Peach",
  레몬: "Lemon",
  화이트피치: "White Peach",
  레몬그라스: "Lemongrass",
  꿀: "Honey",
  오렌지블라썸: "Orange Blossom",
  청포도: "Green Grape",
  블루베리: "Blueberry",
  플로럴: "Floral",
  사탕수수: "Sugarcane",
  시트러스: "Citrus",
  딸기: "Strawberry",
  라즈베리: "Raspberry",
  열대과일: "Tropical Fruit",
  망고: "Mango",
  화이트티: "White Tea",
  살구: "Apricot",
  와이니: "Winey",
  스파이스: "Spice",
  블랙베리: "Blackberry",
  카라멜: "Caramel",
  스위트스파이스: "Sweet Spice",
  다크초콜릿: "Dark Chocolate",
  카다멈: "Cardamom",
  허브: "Herbal",
  자두: "Plum",
  다크베리: "Dark Berry",
  카카오: "Cacao",
  블랙커런트: "Blackcurrant",
  자몽: "Grapefruit",
  히비스커스: "Hibiscus",
  토마토: "Savory Tomato",
  크랜베리: "Cranberry",
  브라운슈가: "Brown Sugar",
  레드커런트: "Redcurrant",
  오렌지: "Orange",
  라임: "Lime",
  블랙티: "Black Tea",
  체리: "Cherry",
  코코아: "Cocoa",
  건포도: "Raisin",
  밀크초콜릿: "Milk Chocolate",
  베리: "Berry",
  홍차: "Black Tea",
  무화과: "Fig",
  적사과: "Red Apple",
  적포도: "Red Grape",
  초콜릿: "Chocolate",
  건자두: "Prune",
  견과류: "Nutty",
  구운아몬드: "Roasted Almond",
  감귤: "Tangerine",
  후추: "Black Pepper",
  다크코코아: "Dark Cocoa",
  구운견과류: "Roasted Nuts",
  묵직한바디: "Heavy Body",
  카카오닙스: "Cacao Nibs",
  말린자두: "Dried Plum",
  계피: "Cinnamon",
  백도: "White Peach",
  화이트플로럴: "White Floral",
  황도: "Yellow Peach",
  청사과: "Green Apple",
  헤이즐넛: "Hazelnut",
  사과: "Apple",
  밸런스: "Balanced",
  부드러운산미: "Mild Acidity",
  흑설탕: "Dark Sugar",
  과일향: "Fruity",
  아몬드: "Almond",
  바닐라: "Vanilla",
  토피: "Toffee",
  포도: "Grape",
  크리미: "Creamy",
  시나몬: "Cinnamon",
  배: "Pear",
  스위트허브: "Sweet Herb",
  부드러운바디: "Smooth Body",
  스모키: "Smoky",
  달콤한바디: "Sweet Body",
  빨간사과: "Red Apple",
  판넬라: "Panela",
  패션후르츠: "Passionfruit",
  구운헤이즐넛: "Roasted Hazelnut",
  땅콩: "Peanut",
  크리미바디: "Creamy Body",
  부드러운초콜릿: "Smooth Chocolate",
  삼나무: "Cedar",
  잘익은과일: "Ripe Fruit",
  클린: "Clean Cup",
  구운땅콩: "Roasted Peanut",
  강한바디: "Full Body",
  우롱티: "Oolong Tea",
  파파야: "Papaya",
  마카다미아: "Macadamia",
  파인애플: "Pineapple",
  말린무화과: "Dried Fig",
  우디: "Woody",
  실론홍차: "Ceylon Tea",
  잭프루트: "Jackfruit",
  부드러운단맛: "Gentle Sweetness",
};

const CAFE_TAG_EN: Record<string, string> = {
  스페셜티: "Specialty",
  로스터리: "Roastery",
  핸드드립: "Pour Over",
  에스프레소바: "Espresso Bar",
  디카페인: "Decaf",
  작업하기좋은: "Work-Friendly",
  디저트맛집: "Pastries",
  게이샤: "Geisha",
  싱글오리진: "Single Origin",
  아이스라떼: "Iced Latte",
};

const FARM_TERM_EN: Record<string, string> = {
  워시드: "Washed",
  내추럴: "Natural",
  허니: "Honey",
  "블랙 허니": "Black Honey",
  "레드 허니": "Red Honey",
  "옐로우 허니": "Yellow Honey",
  "화이트 허니": "White Honey",
  "무산소 발효": "Anaerobic",
  "무산소 내추럴": "Anaerobic Natural",
  "무산소 워시드": "Anaerobic Washed",
  "카보닉 매서레이션": "Carbonic Maceration",
  "펄프드 내추럴": "Pulped Natural",
  웻헐링: "Wet-Hulled",
  "이중 발효 워시드": "Double-Fermented Washed",
  "더블 워시드": "Double Washed",
  "에티오피아 원종": "Ethiopian Heirloom",
  "구지 원종": "Guji Heirloom",
  "예멘 원종": "Yemeni Heirloom",
  "농장/가공소": "Farm / Mill",
};

let enRegionDisplay: Intl.DisplayNames | null = null;

export function getCountryNameEn(countryCode: string, fallback = ""): string {
  const code = countryCode.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return fallback || code;
  try {
    if (!enRegionDisplay && typeof Intl !== "undefined" && Intl.DisplayNames) {
      enRegionDisplay = new Intl.DisplayNames(["en"], { type: "region" });
    }
    return enRegionDisplay?.of(code) || fallback || code;
  } catch {
    return fallback || code;
  }
}

export function translateFlavorNote(note: string, locale: Locale): string {
  if (locale !== "en") return note;
  return FLAVOR_NOTE_EN[note] ?? note;
}

export function translateCafeTag(tag: string, locale: Locale): string {
  if (locale !== "en") return tag;
  return CAFE_TAG_EN[tag] ?? tag;
}

export function translateFarmTerm(term: string, locale: Locale): string {
  if (locale !== "en") return term;
  return FARM_TERM_EN[term] ?? term;
}

interface SamplePostTranslation {
  author_name: string;
  bean_summary?: string;
  title: string;
  content: string;
  steps?: string[];
}

const SAMPLE_POST_EN: Record<string, SamplePostTranslation> = {
  "post-1": {
    author_name: "Minsu Brewer",
    bean_summary: "Ethiopia Yirgacheffe · La Cabra",
    title: "Winter Morning Ethiopia Gedeb Washed V60 3-Pour Recipe",
    content:
      "A clean daily V60 recipe that brings out bright peach and jasmine from light-roast Ethiopian beans without astringency. Keeping the water level low after the first pour highlights sweetness.",
    steps: [
      "Blooming (gentle swirl)",
      "1st spiral pour from center",
      "Slow final pour & drawdown",
    ],
  },
  "post-2": {
    author_name: "Jiyeon Roaster",
    bean_summary: "Brazil Sul de Minas · Mesh Coffee",
    title: "Silky Home Espresso Flat White (1:2 Ristretto Extraction)",
    content:
      "Pulling 18g of Brazil Yellow Bourbon Honey to a syrupy 34g yield. Steaming microfoam milk below 60°C creates cafe-level texture and chocolatey sweetness.",
    steps: ["6s Pre-infusion", "9-bar extraction (34g yield)"],
  },
  "post-3": {
    author_name: "Minsu Brewer",
    bean_summary: "Kenya Nyeri · Proud Mary",
    title: "Kenya Nyeri AA Flash-Brew Iced AeroPress Recipe",
    content:
      "Brewing a concentrated AeroPress shot directly over 90g of ice in the server locks in crisp grapefruit and hibiscus aromatics.",
    steps: ["Pour full 140ml and stir 5 times", "Slow 35s press over 90g ice"],
  },
  "post-4": {
    author_name: "Jiyeon Roaster",
    title: "What was your first cup of coffee this morning? ☕",
    content:
      "I brewed a slightly stronger Colombian decaf with warm milk today. Nothing beats a cozy nutty latte on a winter morning — feel free to share what's in your cup!",
  },
  "post-5": {
    author_name: "Minsu Brewer",
    title: "Looking for a beginner hand grinder recommendation under $100!",
    content:
      "I'm just getting started with pour-over at home and prefer nutty, low-acidity coffees. Any recommendations for an easy-to-clean manual grinder with great value?",
  },
  "post-6": {
    author_name: "Jiyeon Roaster",
    title: "Quiet specialty roastery in Seongsu-dong great for weekend filter coffee",
    content:
      "If you visit right after opening, you can sit at the bar and chat with the barista about their beans. Their Ethiopian natural was super clean — morning visits are best before the afternoon wait!",
  },
};

interface SampleBeanTranslation {
  author_name: string;
  roaster_name?: string;
  origin_country: string;
  origin_region: string;
  memo: string;
}

const SAMPLE_BEAN_EN: Record<string, SampleBeanTranslation> = {
  "bean-1": {
    author_name: "Minsu Brewer",
    origin_country: "Ethiopia",
    origin_region: "Yirgacheffe",
    memo: "Brewed at 92°C on V60 (1:16). Vibrant white peach sweetness shines as the cup cools.",
  },
  "bean-2": {
    author_name: "Minsu Brewer",
    origin_country: "Panama",
    origin_region: "Boquete",
    memo: "Brought back from Tokyo. Perfume-like floral aroma with an unforgettable lingering finish.",
  },
  "bean-3": {
    author_name: "Minsu Brewer",
    roaster_name: "Fritz Coffee",
    origin_country: "Colombia",
    origin_region: "Huila",
    memo: "Crisp citrus and clean caramel aftertaste — an effortless daily filter coffee.",
  },
  "bean-4": {
    author_name: "Jiyeon Roaster",
    origin_country: "Kenya",
    origin_region: "Nyeri",
    memo: "Flash-brewed over ice with AeroPress for explosive, juicy grapefruit clarity.",
  },
  "bean-5": {
    author_name: "Jiyeon Roaster",
    roaster_name: "Mesh Coffee",
    origin_country: "Brazil",
    origin_region: "Sul de Minas",
    memo: "Ideal milk-drink base. 18g in / 36g out in 29s yields nutty chocolate sweetness.",
  },
  "bean-6": {
    author_name: "Minsu Brewer",
    origin_country: "Taiwan",
    origin_region: "Alishan",
    memo: "Oolong-like clarity and elegant floral finish showcasing Taiwan Alishan terroir.",
  },
};

export function localizeSamplePost<
  T extends {
    id: string;
    author_name: string;
    bean_summary?: string;
    title: string;
    content: string;
    recipe: { steps?: Array<{ at_sec: number; pour_ml: number; note: string }> };
  },
>(post: T, locale: Locale): T {
  if (locale !== "en") return post;
  const tr = SAMPLE_POST_EN[post.id];
  if (!tr) return post;
  return {
    ...post,
    author_name: tr.author_name,
    bean_summary: tr.bean_summary ?? post.bean_summary,
    title: tr.title,
    content: tr.content,
    recipe:
      tr.steps && post.recipe.steps
        ? {
            ...post.recipe,
            steps: post.recipe.steps.map((step, i) => ({
              ...step,
              note: tr.steps?.[i] ?? step.note,
            })),
          }
        : post.recipe,
  };
}

export function localizeSampleBeanLog<
  T extends {
    id: string;
    author_name: string;
    roaster_name: string;
    origin_country_code: string;
    origin_country_ko: string;
    origin_region_ko: string;
    memo: string;
  },
>(log: T, locale: Locale): T {
  if (locale !== "en") return log;
  const tr = SAMPLE_BEAN_EN[log.id];
  if (tr) {
    return {
      ...log,
      author_name: tr.author_name,
      roaster_name: tr.roaster_name ?? log.roaster_name,
      origin_country_ko: tr.origin_country,
      origin_region_ko: tr.origin_region,
      memo: tr.memo,
    };
  }
  return {
    ...log,
    origin_country_ko: getCountryNameEn(
      log.origin_country_code,
      log.origin_country_ko
    ),
  };
}
