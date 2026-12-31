export interface CuratedRadioStation {
  id: string;
  name: string;
  subtitleKo: string;
  subtitleEn: string;
  tagKo: string;
  tagEn: string;
  streamUrl: string;
  fallbackUrls?: string[];
}

export interface CoffeeCityPreset {
  code: string;
  cityKo: string;
  cityEn: string;
  vibeKo: string;
  vibeEn: string;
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

export const CURATED_RADIO_STATIONS: CuratedRadioStation[] = [
  {
    id: "fip-jazz",
    name: "FIP Jazz · Paris",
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
    subtitleKo: "광고 없는 어쿠스틱·멜로우 · 아침 핸드드립 추천",
    subtitleEn: "Listener-supported mellow acoustic mix for pour-over",
    tagKo: "어쿠스틱",
    tagEn: "Mellow",
    streamUrl: "https://stream.radioparadise.com/mellow-128",
    fallbackUrls: ["https://stream.radioparadise.com/aac-128"],
  },
  {
    id: "fip-main",
    name: "FIP · Radio France",
    subtitleKo: "파리 에클레틱 라운지 · 바리스타 추천 플레이리스트",
    subtitleEn: "Eclectic Paris lounge & timeless cafe curation",
    tagKo: "라운지",
    tagEn: "Lounge",
    streamUrl: "https://icecast.radiofrance.fr/fip-midfi.mp3",
    fallbackUrls: ["https://icecast.radiofrance.fr/fip-hifi.aac"],
  },
  {
    id: "fip-groove",
    name: "FIP Groove",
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
    subtitleKo: "전 세계 월드 어쿠스틱 · 커피 산지 여행 무드",
    subtitleEn: "Global acoustic & world rhythms for origin exploration",
    tagKo: "월드뮤직",
    tagEn: "Global",
    streamUrl: "https://stream.radioparadise.com/global-128",
    fallbackUrls: ["https://stream.radioparadise.com/mellow-128"],
  },
  {
    id: "nightride-chillsynth",
    name: "Nightride · Chillsynth",
    subtitleKo: "차분한 칠신스 & 로파이 · 심야 홈카페 작업용",
    subtitleEn: "Relaxed chillsynth & lo-fi beats for late-night brewing",
    tagKo: "칠 · 로파이",
    tagEn: "Chill",
    streamUrl: "https://stream.nightride.fm/chillsynth.mp3",
    fallbackUrls: ["https://stream.nightride.fm/nightride.mp3"],
  },
];

export const COFFEE_CITY_PRESETS: CoffeeCityPreset[] = [
  {
    code: "KR",
    cityKo: "서울",
    cityEn: "Seoul",
    vibeKo: "성수·연남 카페 씬",
    vibeEn: "Seongsu & Yeonnam vibe",
  },
  {
    code: "JP",
    cityKo: "도쿄",
    cityEn: "Tokyo",
    vibeKo: "키사텐 & 시부야 재즈",
    vibeEn: "Kissaten & Shibuya Jazz",
  },
  {
    code: "FR",
    cityKo: "파리",
    cityEn: "Paris",
    vibeKo: "테라스 에스프레소 & 샹송",
    vibeEn: "Terrace Espresso & Lounge",
  },
  {
    code: "AU",
    cityKo: "멜버른",
    cityEn: "Melbourne",
    vibeKo: "플랫화이트 인디 씬",
    vibeEn: "Flat White Indie Scene",
  },
  {
    code: "IT",
    cityKo: "밀라노",
    cityEn: "Milan",
    vibeKo: "이탈리안 에스프레소 바",
    vibeEn: "Italian Espresso Bar",
  },
  {
    code: "CO",
    cityKo: "보고타",
    cityEn: "Bogota",
    vibeKo: "안데스 원두 산지 라틴",
    vibeEn: "Andes Origin Acoustic",
  },
  {
    code: "BR",
    cityKo: "상파울루",
    cityEn: "Sao Paulo",
    vibeKo: "보사노바 & 브라질 카페",
    vibeEn: "Bossa Nova & Cafe",
  },
  {
    code: "US",
    cityKo: "시애틀",
    cityEn: "Seattle",
    vibeKo: "비 오는 날의 로스터리",
    vibeEn: "Rainy Day Roastery",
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
