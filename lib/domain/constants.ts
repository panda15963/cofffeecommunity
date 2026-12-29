import type {
  BeanInventoryStatus,
  BrewMethod,
  ProcessMethod,
  RoastLevel,
} from "./types";

export const BEAN_INVENTORY_LABELS: Record<BeanInventoryStatus, string> = {
  degassing: "디개싱 중",
  peak: "피크 타임",
  finished: "소진 완료",
};

export const BREW_METHOD_LABELS: Record<BrewMethod, string> = {
  pour_over: "핸드드립",
  espresso: "에스프레소",
  aeropress: "에어로프레스",
  french_press: "프렌치프레스",
  cold_brew: "콜드브루",
  moka_pot: "모카포트",
  syphon: "사이폰",
};

export const PROCESS_METHOD_LABELS: Record<ProcessMethod, string> = {
  washed: "워시드",
  natural: "내추럴",
  honey: "허니",
  anaerobic: "무산소 발효",
  wet_hulled: "웻헐링",
  experimental: "익스페리멘탈",
};

export const ROAST_LEVEL_LABELS: Record<RoastLevel, string> = {
  light: "라이트",
  light_medium: "라이트 미디엄",
  medium: "미디엄",
  medium_dark: "미디엄 다크",
  dark: "다크",
};

export const POPULAR_FLAVOR_NOTES = [
  "자스민",
  "베르가못",
  "복숭아",
  "블루베리",
  "딸기",
  "자몽",
  "오렌지",
  "청사과",
  "열대과일",
  "카라멜",
  "밀크초콜릿",
  "다크초콜릿",
  "헤이즐넛",
  "구운아몬드",
  "꿀",
  "홍차",
  "히비스커스",
  "스파이스",
] as const;

export const CAFE_FILTER_TAGS = [
  "스페셜티",
  "로스터리",
  "핸드드립",
  "에스프레소바",
  "디카페인",
  "작업하기좋은",
  "디저트맛집",
] as const;

export function getCountryFlag(countryCode: string): string {
  const code = countryCode.trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(code)) {
    return code;
  }
  return "";
}

export function formatSeconds(totalSec?: number): string {
  if (!totalSec || totalSec <= 0) return "-";
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}
