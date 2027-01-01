export type RadioGenreId =
  | "all"
  | "jazz"
  | "lofi"
  | "lounge"
  | "acoustic"
  | "classical"
  | "bossa"
  | "pop";

export type RadioContinentId = "ALL" | "AS" | "EU" | "NA" | "SA" | "AF" | "OC";

export interface RadioGenreMeta {
  id: RadioGenreId;
  labelKo: string;
  labelEn: string;
  searchTags: string[];
}

export interface RadioContinentMeta {
  id: RadioContinentId;
  labelKo: string;
  labelEn: string;
}

export interface RadioCountryMeta {
  code: string;
  continent: Exclude<RadioContinentId, "ALL">;
  nameKo: string;
  nameEn: string;
  cityKo: string;
  cityEn: string;
  vibeKo: string;
  vibeEn: string;
}

export interface CuratedRadioStation {
  id: string;
  name: string;
  genre: Exclude<RadioGenreId, "all">;
  subtitleKo: string;
  subtitleEn: string;
  tagKo: string;
  tagEn: string;
  streamUrl: string;
  fallbackUrls?: string[];
}

export interface CityRadioStation {
  id: string;
  name: string;
  countryCode: string;
  tags: string[];
  bitrate: number;
  streamUrl: string;
  homepage?: string;
}

export interface YoutubeCafePreset {
  id: string;
  videoId: string;
  titleKo: string;
  titleEn: string;
  channel: string;
  tagKo: string;
  tagEn: string;
}

export type AmbienceLayerId = "rain" | "cafe" | "fireplace";

export interface AmbienceLayerMeta {
  id: AmbienceLayerId;
  labelKo: string;
  labelEn: string;
  descKo: string;
  descEn: string;
}

export const RADIO_GENRES: RadioGenreMeta[] = [
  { id: "all", labelKo: "전체", labelEn: "All", searchTags: ["jazz", "chillout", "lounge"] },
  { id: "jazz", labelKo: "재즈", labelEn: "Jazz", searchTags: ["jazz", "smooth jazz"] },
  { id: "lofi", labelKo: "로파이·칠", labelEn: "Lo-fi / Chill", searchTags: ["lofi", "chillout"] },
  { id: "lounge", labelKo: "카페·라운지", labelEn: "Lounge", searchTags: ["lounge", "ambient"] },
  { id: "acoustic", labelKo: "어쿠스틱", labelEn: "Acoustic", searchTags: ["acoustic", "indie"] },
  { id: "classical", labelKo: "클래식", labelEn: "Classical", searchTags: ["classical", "piano"] },
  { id: "bossa", labelKo: "보사노바", labelEn: "Bossa / Latin", searchTags: ["bossa nova", "latin"] },
  { id: "pop", labelKo: "팝", labelEn: "Pop", searchTags: ["pop"] },
];

export const RADIO_CONTINENTS: RadioContinentMeta[] = [
  { id: "ALL", labelKo: "전체 대륙", labelEn: "All Regions" },
  { id: "AS", labelKo: "아시아", labelEn: "Asia" },
  { id: "EU", labelKo: "유럽", labelEn: "Europe" },
  { id: "NA", labelKo: "북미", labelEn: "N. America" },
  { id: "SA", labelKo: "남미", labelEn: "S. America" },
  { id: "AF", labelKo: "아프리카", labelEn: "Africa" },
  { id: "OC", labelKo: "오세아니아", labelEn: "Oceania" },
];

export const RADIO_COUNTRIES: RadioCountryMeta[] = [
  // Asia
  { code: "KR", continent: "AS", nameKo: "대한민국", nameEn: "South Korea", cityKo: "서울", cityEn: "Seoul", vibeKo: "성수·연남 스페셜티 카페 씬", vibeEn: "Seongsu & Yeonnam cafe vibe" },
  { code: "JP", continent: "AS", nameKo: "일본", nameEn: "Japan", cityKo: "도쿄", cityEn: "Tokyo", vibeKo: "키사텐 & 시부야 재즈", vibeEn: "Kissaten & Shibuya Jazz" },
  { code: "TW", continent: "AS", nameKo: "대만", nameEn: "Taiwan", cityKo: "타이베이", cityEn: "Taipei", vibeKo: "타이베이 감성 로스터리", vibeEn: "Taipei indie roastery scene" },
  { code: "TH", continent: "AS", nameKo: "태국", nameEn: "Thailand", cityKo: "방콕·치앙마이", cityEn: "Bangkok & Chiang Mai", vibeKo: "치앙마이 슬로우 바 무드", vibeEn: "Chiang Mai slow bar mood" },
  { code: "VN", continent: "AS", nameKo: "베트남", nameEn: "Vietnam", cityKo: "호치민·하노이", cityEn: "Hanoi & HCMC", vibeKo: "베트남 핀 커피 거리", vibeEn: "Vietnamese phin coffee streets" },
  { code: "ID", continent: "AS", nameKo: "인도네시아", nameEn: "Indonesia", cityKo: "발리·자카르타", cityEn: "Bali & Jakarta", vibeKo: "수마트라·발리 아일랜드 카페", vibeEn: "Sumatra & Bali island cafe" },
  { code: "SG", continent: "AS", nameKo: "싱가포르", nameEn: "Singapore", cityKo: "싱가포르", cityEn: "Singapore", vibeKo: "모던 아시안 스페셜티 바", vibeEn: "Modern Asian specialty bar" },

  // Europe
  { code: "FR", continent: "EU", nameKo: "프랑스", nameEn: "France", cityKo: "파리", cityEn: "Paris", vibeKo: "파리 테라스 에스프레소 & 재즈", vibeEn: "Parisian terrace espresso & jazz" },
  { code: "IT", continent: "EU", nameKo: "이탈리아", nameEn: "Italy", cityKo: "밀라노·로마", cityEn: "Milan & Rome", vibeKo: "클래식 이탈리안 에스프레소 바", vibeEn: "Classic Italian espresso bar" },
  { code: "GB", continent: "EU", nameKo: "영국", nameEn: "UK", cityKo: "런던", cityEn: "London", vibeKo: "이스트런던 플랫화이트 & 인디", vibeEn: "East London flat white & indie" },
  { code: "DE", continent: "EU", nameKo: "독일", nameEn: "Germany", cityKo: "베를린", cityEn: "Berlin", vibeKo: "베를린 미니멀 로스터리", vibeEn: "Berlin minimal roastery" },
  { code: "ES", continent: "EU", nameKo: "스페인", nameEn: "Spain", cityKo: "바르셀로나", cityEn: "Barcelona", vibeKo: "지중해 오후 카페 라운지", vibeEn: "Mediterranean afternoon lounge" },
  { code: "NL", continent: "EU", nameKo: "네덜란드", nameEn: "Netherlands", cityKo: "암스테르담", cityEn: "Amsterdam", vibeKo: "운하 옆 브루잉 바", vibeEn: "Canal-side brewing bar" },
  { code: "SE", continent: "EU", nameKo: "스웨덴", nameEn: "Sweden", cityKo: "스톡홀름", cityEn: "Stockholm", vibeKo: "북유럽 피카(Fika) 라이트 로스트", vibeEn: "Nordic Fika light roast vibe" },
  { code: "CH", continent: "EU", nameKo: "스위스", nameEn: "Switzerland", cityKo: "취리히", cityEn: "Zurich", vibeKo: "알프스 클래식 · 재즈 살롱", vibeEn: "Alpine jazz & classical salon" },

  // North America
  { code: "US", continent: "NA", nameKo: "미국", nameEn: "USA", cityKo: "시애틀·포틀랜드", cityEn: "Seattle & Portland", vibeKo: "비 오는 날의 서드웨이브 로스터리", vibeEn: "Rainy third-wave roastery" },
  { code: "CA", continent: "NA", nameKo: "캐나다", nameEn: "Canada", cityKo: "밴쿠버·토론토", cityEn: "Vancouver & Toronto", vibeKo: "포근한 북미 어쿠스틱 카페", vibeEn: "Cozy North American acoustic cafe" },
  { code: "MX", continent: "NA", nameKo: "멕시코", nameEn: "Mexico", cityKo: "멕시코시티", cityEn: "Mexico City", vibeKo: "치아파스 산지 · 라틴 카페", vibeEn: "Chiapas origin & Latin cafe" },
  { code: "CR", continent: "NA", nameKo: "코스타리카", nameEn: "Costa Rica", cityKo: "산호세", cityEn: "San Jose", vibeKo: "타라주 허니 프로세스 산지", vibeEn: "Tarrazu honey-process origin" },
  { code: "GT", continent: "NA", nameKo: "과테말라", nameEn: "Guatemala", cityKo: "안티구아", cityEn: "Antigua", vibeKo: "안티구아 화산토 커피 농장", vibeEn: "Antigua volcanic coffee farms" },

  // South America
  { code: "CO", continent: "SA", nameKo: "콜롬비아", nameEn: "Colombia", cityKo: "보고타·메데인", cityEn: "Bogota & Medellin", vibeKo: "안데스 고산지대 원두 산지", vibeEn: "Andean highland coffee origin" },
  { code: "BR", continent: "SA", nameKo: "브라질", nameEn: "Brazil", cityKo: "상파울루·리우", cityEn: "Sao Paulo & Rio", vibeKo: "보사노바 & 브라질 카페", vibeEn: "Bossa Nova & Brazilian cafe" },
  { code: "PE", continent: "SA", nameKo: "페루", nameEn: "Peru", cityKo: "리마", cityEn: "Lima", vibeKo: "안데스 유기농 산지 사운드", vibeEn: "Andean organic coffee sound" },
  { code: "AR", continent: "SA", nameKo: "아르헨티나", nameEn: "Argentina", cityKo: "부에노스아이레스", cityEn: "Buenos Aires", vibeKo: "남미 빈티지 카페 살롱", vibeEn: "Buenos Aires vintage cafe salon" },
  { code: "CL", continent: "SA", nameKo: "칠레", nameEn: "Chile", cityKo: "산티아고", cityEn: "Santiago", vibeKo: "남미 모던 로스터리 씬", vibeEn: "Modern Santiago roastery vibe" },

  // Africa (Coffee Belt Origins)
  { code: "ET", continent: "AF", nameKo: "에티오피아", nameEn: "Ethiopia", cityKo: "아디스아바바", cityEn: "Addis Ababa", vibeKo: "커피의 발상지 · 예가체프", vibeEn: "Birthplace of coffee · Yirgacheffe" },
  { code: "KE", continent: "AF", nameKo: "케냐", nameEn: "Kenya", cityKo: "나이로비", cityEn: "Nairobi", vibeKo: "동아프리카 워시드 산지", vibeEn: "East African washed origin" },
  { code: "ZA", continent: "AF", nameKo: "남아공", nameEn: "South Africa", cityKo: "케이프타운", cityEn: "Cape Town", vibeKo: "케이프타운 스페셜티 브루바", vibeEn: "Cape Town specialty brew bar" },
  { code: "MA", continent: "AF", nameKo: "모로코", nameEn: "Morocco", cityKo: "카사블랑카", cityEn: "Casablanca", vibeKo: "북아프리카 스파이스 카페", vibeEn: "North African spice cafe vibe" },

  // Oceania
  { code: "AU", continent: "OC", nameKo: "호주", nameEn: "Australia", cityKo: "멜버른·시드니", cityEn: "Melbourne & Sydney", vibeKo: "플랫화이트의 본고장 멜버른", vibeEn: "Melbourne flat white capital" },
  { code: "NZ", continent: "OC", nameKo: "뉴질랜드", nameEn: "New Zealand", cityKo: "웰링턴·오클랜드", cityEn: "Wellington & Auckland", vibeKo: "남반구 스페셜티 로스터리", vibeEn: "Southern specialty roastery" },
];

export const CURATED_RADIO_STATIONS: CuratedRadioStation[] = [
  {
    id: "fip-jazz",
    name: "FIP Jazz · Paris",
    genre: "jazz",
    subtitleKo: "파리 라디오 프랑스 재즈 · 스페셜티 카페 무드",
    subtitleEn: "Radio France Jazz · Parisian specialty cafe vibe",
    tagKo: "재즈",
    tagEn: "Jazz",
    streamUrl: "https://icecast.radiofrance.fr/fipjazz-midfi.mp3",
    fallbackUrls: ["https://icecast.radiofrance.fr/fipjazz-hifi.aac"],
  },
  {
    id: "rp-mellow",
    name: "Radio Paradise · Mellow",
    genre: "acoustic",
    subtitleKo: "광고 없는 어쿠스틱·멜로우 · 아침 핸드드립 추천",
    subtitleEn: "Listener-supported mellow acoustic mix for pour-over",
    tagKo: "어쿠스틱",
    tagEn: "Acoustic",
    streamUrl: "https://stream.radioparadise.com/mellow-128",
    fallbackUrls: ["https://stream.radioparadise.com/aac-128"],
  },
  {
    id: "fip-main",
    name: "FIP · Radio France",
    genre: "lounge",
    subtitleKo: "파리 에클레틱 라운지 · 바리스타 추천 플레이리스트",
    subtitleEn: "Eclectic Paris lounge & timeless cafe curation",
    tagKo: "카페·라운지",
    tagEn: "Lounge",
    streamUrl: "https://icecast.radiofrance.fr/fip-midfi.mp3",
    fallbackUrls: ["https://icecast.radiofrance.fr/fip-hifi.aac"],
  },
  {
    id: "fip-groove",
    name: "FIP Groove",
    genre: "lounge",
    subtitleKo: "소울 · R&B · 오후 에스프레소 바 그루브",
    subtitleEn: "Warm soul, funk & afternoon espresso bar grooves",
    tagKo: "그루브",
    tagEn: "Groove",
    streamUrl: "https://icecast.radiofrance.fr/fipgroove-midfi.mp3",
    fallbackUrls: ["https://icecast.radiofrance.fr/fipgroove-hifi.aac"],
  },
  {
    id: "rp-global",
    name: "Radio Paradise · Global",
    genre: "bossa",
    subtitleKo: "전 세계 월드 어쿠스틱 · 커피 산지 여행 무드",
    subtitleEn: "Global acoustic & world rhythms for origin exploration",
    tagKo: "보사노바·월드",
    tagEn: "World",
    streamUrl: "https://stream.radioparadise.com/global-128",
    fallbackUrls: ["https://stream.radioparadise.com/mellow-128"],
  },
  {
    id: "nightride-chillsynth",
    name: "Nightride · Chillsynth",
    genre: "lofi",
    subtitleKo: "차분한 칠신스 & 로파이 · 심야 홈카페 작업용",
    subtitleEn: "Relaxed chillsynth & lo-fi beats for late-night brewing",
    tagKo: "로파이·칠",
    tagEn: "Lo-fi / Chill",
    streamUrl: "https://stream.nightride.fm/chillsynth.mp3",
    fallbackUrls: ["https://stream.nightride.fm/nightride.mp3"],
  },
];

export const YOUTUBE_CAFE_PRESETS: YoutubeCafePreset[] = [
  {
    id: "yt-coffee-jazz",
    videoId: "Dx5qFachd3A",
    titleKo: "스무스 재즈 커피숍 라이브",
    titleEn: "Relaxing Jazz Piano Radio",
    channel: "Cafe Music BGM",
    tagKo: "라이브 · 재즈",
    tagEn: "Live · Jazz",
  },
  {
    id: "yt-lofi-synth",
    videoId: "4xDzrJKXOOY",
    titleKo: "Synthwave Radio — 심야 홈카페",
    titleEn: "Synthwave Radio — late night brew",
    channel: "Lofi Girl",
    tagKo: "라이브 · 심야",
    tagEn: "Live · Chill",
  },
];

export const AMBIENCE_LAYERS: AmbienceLayerMeta[] = [
  {
    id: "rain",
    labelKo: "창밖 빗소리",
    labelEn: "Rain on Window",
    descKo: "카페 유리창에 내리는 잔잔한 비",
    descEn: "Soft rainfall outside the cafe window",
  },
  {
    id: "cafe",
    labelKo: "카페 공간음",
    labelEn: "Coffeehouse Murmur",
    descKo: "포근하고 나지막한 로스터리 공간감",
    descEn: "Warm ambient murmur of a cozy roastery",
  },
  {
    id: "fireplace",
    labelKo: "로스터리 벽난로",
    labelEn: "Roastery Crackle",
    descKo: "은은한 장작 타는 소리 & 따뜻한 저음",
    descEn: "Gentle hearth warmth & soft crackles",
  },
];

export function getCountryMeta(code: string): RadioCountryMeta | undefined {
  const upper = code.toUpperCase();
  return RADIO_COUNTRIES.find((c) => c.code === upper);
}

/**
 * Extracts an 11-character YouTube video ID from common YouTube URLs or a raw ID.
 */
export function parseYouTubeVideoId(raw: string): string | null {
  const input = raw.trim();
  if (!input) return null;

  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) {
    return input;
  }

  try {
    const parsed = new URL(input);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const candidate = parsed.pathname.split("/").filter(Boolean)[0] ?? "";
      return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      const vParam = parsed.searchParams.get("v");
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        return vParam;
      }

      const segments = parsed.pathname.split("/").filter(Boolean);
      if (
        segments.length >= 2 &&
        (segments[0] === "embed" ||
          segments[0] === "live" ||
          segments[0] === "shorts")
      ) {
        const candidate = segments[1];
        return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
      }
    }
  } catch {
    return null;
  }

  return null;
}
