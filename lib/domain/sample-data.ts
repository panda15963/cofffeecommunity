import { GLOBAL_SPECIALTY_CAFES } from "./global-cafes";
import { GLOBAL_COFFEE_ORIGINS } from "./global-origins";
import type {
  BeanLog,
  BeanMapOriginStat,
  Cafe,
  CoffeeOrigin,
  HomeCafePost,
} from "./types";

export const SAMPLE_ORIGINS: CoffeeOrigin[] = GLOBAL_COFFEE_ORIGINS;
export const SAMPLE_CAFES: Cafe[] = GLOBAL_SPECIALTY_CAFES;

export const SAMPLE_BEAN_LOGS: BeanLog[] = [
  {
    id: "bean-1",
    user_id: "demo-user",
    author_name: "민수 브루어",
    origin_id: "origin-et-yirgacheffe",
    origin_country_code: "ET",
    origin_country_ko: "에티오피아",
    origin_region_ko: "예가체프",
    roastery_cafe_id: "cafe-copenhagen-la-cabra",
    bean_name: "Gedeb Worka Sakaro Washed",
    roaster_name: "La Cabra",
    process: "washed",
    roast_level: "light",
    variety: "Heirloom",
    flavor_notes: ["자스민", "베르가못", "복숭아"],
    acidity: 5,
    sweetness: 4,
    body: 2,
    balance: 5,
    rating: 4.8,
    brew_method: "pour_over",
    memo: "92도 V60 1:16 비율로 추출했을 때 식으면서 백도 단맛이 엄청나게 살아납니다.",
    photo_url: null,
    is_public: true,
    tasted_at: "2026-12-22",
  },
  {
    id: "bean-2",
    user_id: "demo-user",
    author_name: "민수 브루어",
    origin_id: "origin-pa-boquete",
    origin_country_code: "PA",
    origin_country_ko: "파나마",
    origin_region_ko: "보케테",
    roastery_cafe_id: "cafe-tokyo-koffee-mameya",
    bean_name: "Finca Hartmann Geisha Natural",
    roaster_name: "KOFFEE MAMEYA (Glitch)",
    process: "natural",
    roast_level: "light",
    variety: "Geisha",
    flavor_notes: ["자스민", "열대과일", "꿀", "베르가못"],
    acidity: 4,
    sweetness: 5,
    body: 3,
    balance: 5,
    rating: 5.0,
    brew_method: "pour_over",
    memo: "도쿄 여행에서 데려온 원두. 향수 같은 플로럴 아로마와 긴 여운이 압도적.",
    photo_url: null,
    is_public: true,
    tasted_at: "2026-12-18",
  },
  {
    id: "bean-3",
    user_id: "demo-user",
    author_name: "민수 브루어",
    origin_id: "origin-co-huila",
    origin_country_code: "CO",
    origin_country_ko: "콜롬비아",
    origin_region_ko: "우일라",
    roastery_cafe_id: "cafe-seoul-fritz",
    bean_name: "El Diviso Pink Bourbon",
    roaster_name: "프릳츠 커피",
    process: "washed",
    roast_level: "light_medium",
    variety: "Pink Bourbon",
    flavor_notes: ["자몽", "카라멜", "청사과"],
    acidity: 4,
    sweetness: 4,
    body: 3,
    balance: 4,
    rating: 4.5,
    brew_method: "pour_over",
    memo: "데일리 드립으로 딱 좋은 산뜻한 시트러스와 깔끔한 카라멜 애프터.",
    photo_url: null,
    is_public: true,
    tasted_at: "2026-12-14",
  },
  {
    id: "bean-4",
    user_id: "demo-user-2",
    author_name: "지연 로스터",
    origin_id: "origin-ke-nyeri",
    origin_country_code: "KE",
    origin_country_ko: "케냐",
    origin_region_ko: "니에리",
    roastery_cafe_id: "cafe-melbourne-proud-mary",
    bean_name: "Kamwangi AA",
    roaster_name: "Proud Mary",
    process: "washed",
    roast_level: "light",
    variety: "SL28 / SL34",
    flavor_notes: ["블루베리", "자몽", "히비스커스"],
    acidity: 5,
    sweetness: 4,
    body: 3,
    balance: 4,
    rating: 4.7,
    brew_method: "aeropress",
    memo: "에어로프레스 아이스로 내리면 자몽 에이드 같은 쥬시함이 폭발합니다.",
    photo_url: null,
    is_public: true,
    tasted_at: "2026-12-10",
  },
  {
    id: "bean-5",
    user_id: "demo-user-2",
    author_name: "지연 로스터",
    origin_id: "origin-br-suldeminas",
    origin_country_code: "BR",
    origin_country_ko: "브라질",
    origin_region_ko: "술 데 미나스",
    roastery_cafe_id: "cafe-seoul-mesh",
    bean_name: "Fazenda Sertao Pulped Natural",
    roaster_name: "메쉬커피",
    process: "honey",
    roast_level: "medium",
    variety: "Yellow Bourbon",
    flavor_notes: ["밀크초콜릿", "헤이즐넛", "카라멜"],
    acidity: 2,
    sweetness: 4,
    body: 5,
    balance: 5,
    rating: 4.4,
    brew_method: "espresso",
    memo: "라떼 베이스로 최고. 18g 인 / 36g 아웃 29초 추출 시 고소한 견과류 단맛.",
    photo_url: null,
    is_public: true,
    tasted_at: "2026-12-05",
  },
  {
    id: "bean-6",
    user_id: "demo-user",
    author_name: "민수 브루어",
    origin_id: "origin-tw-alishan",
    origin_country_code: "TW",
    origin_country_ko: "대만",
    origin_region_ko: "아리산",
    roastery_cafe_id: "cafe-taipei-simple-kaffa",
    bean_name: "Zou Zhu Yuan Geisha Washed",
    roaster_name: "Simple Kaffa",
    process: "washed",
    roast_level: "light",
    variety: "Geisha",
    flavor_notes: ["홍차", "꿀", "복숭아", "자스민"],
    acidity: 4,
    sweetness: 5,
    body: 2,
    balance: 5,
    rating: 4.9,
    brew_method: "pour_over",
    memo: "우롱차처럼 맑고 고급스러운 여운. 대만 아리산 원두의 매력을 제대로 느꼈습니다.",
    photo_url: null,
    is_public: true,
    tasted_at: "2026-12-02",
  },
];

export const SAMPLE_HOMECAFE_POSTS: HomeCafePost[] = [
  {
    id: "post-1",
    user_id: "demo-user",
    author_name: "민수 브루어",
    author_username: "minsu_brew",
    bean_log_id: "bean-1",
    bean_summary: "에티오피아 예가체프 · La Cabra",
    title: "겨울 아침, 에티오피아 게뎁 워시드 V60 3단 추출 레시피",
    content:
      "라이트 로스팅 에티오피아 원두에서 떫은맛 없이 복숭아와 자스민 향만 맑게 뽑아내는 데일리 레시피입니다. 1차 푸어 후 수위를 살짝 낮춰 유지하면 단맛이 훨씬 선명해져요.",
    brew_method: "pour_over",
    recipe: {
      dose_g: 15,
      water_ml: 240,
      water_temp_c: 92,
      grind_size: "Comandante C40 · 24 clicks",
      total_time_sec: 155,
      steps: [
        { at_sec: 0, pour_ml: 45, note: "블루밍 (가볍게 스월링)" },
        { at_sec: 40, pour_ml: 105, note: "중앙에서 나선형으로 1차 추출" },
        { at_sec: 95, pour_ml: 90, note: "느린 물줄기로 2차 마무리" },
      ],
    },
    gear_tags: ["Hario V60", "Comandante C40", "Fellow Stagg EKG"],
    photos: [],
    like_count: 34,
    comment_count: 8,
    created_at: "2026-12-26T09:15:00+09:00",
  },
  {
    id: "post-2",
    user_id: "demo-user-2",
    author_name: "지연 로스터",
    author_username: "jiyeon_roast",
    bean_log_id: "bean-5",
    bean_summary: "브라질 술 데 미나스 · 메쉬커피",
    title: "홈 에스프레소로 만드는 쫀득한 플랫화이트 (1:2 추출)",
    content:
      "브라질 옐로우 버번 허니 프로세스 원두를 18g 투입해서 리스트레토에 가깝게 34g 뽑았습니다. 스팀 밀크는 60도 이하로 얇게 마이크로폼만 만들어 부으면 카페 못지않아요.",
    brew_method: "espresso",
    recipe: {
      dose_g: 18,
      water_ml: 34,
      water_temp_c: 93,
      grind_size: "Niche Zero · 14",
      total_time_sec: 29,
      steps: [
        { at_sec: 0, pour_ml: 5, note: "프리인퓨전 6초" },
        { at_sec: 6, pour_ml: 29, note: "9 bar 본추출 (총 34g)" },
      ],
    },
    gear_tags: ["Flair 58", "Niche Zero", "Acaia Lunar"],
    photos: [],
    like_count: 27,
    comment_count: 5,
    created_at: "2026-12-24T14:40:00+09:00",
  },
  {
    id: "post-3",
    user_id: "demo-user",
    author_name: "민수 브루어",
    author_username: "minsu_brew",
    bean_log_id: "bean-4",
    bean_summary: "케냐 니에리 · Proud Mary",
    title: "케냐 니에리 AA 에어로프레스 급냉 아이스 레시피",
    content:
      "산미가 풍부한 케냐 원두를 서버에 얼음 90g을 미리 깔아두고 에어로프레스로 농축 추출했습니다. 자몽과 히비스커스 향이 깔끔하게 떨어집니다.",
    brew_method: "aeropress",
    recipe: {
      dose_g: 16,
      water_ml: 140,
      water_temp_c: 94,
      grind_size: "1Zpresso K-Ultra · 6.5",
      total_time_sec: 110,
      steps: [
        { at_sec: 0, pour_ml: 140, note: "전량 붓고 5회 교반" },
        { at_sec: 75, pour_ml: 0, note: "얼음 90g 위로 35초간 천천히 프레스" },
      ],
    },
    gear_tags: ["AeroPress", "1Zpresso K-Ultra", "Timemore Scale"],
    photos: [],
    like_count: 19,
    comment_count: 3,
    created_at: "2026-12-21T16:10:00+09:00",
  },
  {
    id: "post-4",
    user_id: "demo-user-2",
    author_name: "지연 로스터",
    author_username: "jiyeon_roast",
    bean_log_id: null,
    title: "오늘 아침 첫 잔 다들 어떤 커피로 시작하셨나요? ☕",
    content:
      "저는 오랜만에 디카페인 콜롬비아를 조금 진하게 내려서 따뜻한 우유랑 같이 마셨어요. 겨울엔 역시 고소한 라떼가 최고인 것 같아요. 오늘 마신 커피 편하게 자랑해 주세요!",
    brew_method: "pour_over",
    recipe: {
      category: "free",
    },
    gear_tags: ["오늘의커피", "라떼", "디카페인"],
    photos: [],
    like_count: 15,
    comment_count: 6,
    created_at: "2026-12-27T08:30:00+09:00",
  },
  {
    id: "post-5",
    user_id: "demo-user",
    author_name: "민수 브루어",
    author_username: "minsu_brew",
    bean_log_id: null,
    title: "핸드드립 입문자용 10만원대 그라인더 추천 부탁드립니다!",
    content:
      "집에서 가볍게 브루잉 시작해 보려고 하는데요, 주로 산미 적은 고소한 원두 위주로 마실 예정입니다. 수동 그라인더 중에서 관리 편하고 가성비 좋은 모델 추천해 주실 수 있을까요?",
    brew_method: "pour_over",
    recipe: {
      category: "question",
    },
    gear_tags: ["입문질문", "그라인더추천", "핸드드립"],
    photos: [],
    like_count: 11,
    comment_count: 9,
    created_at: "2026-12-26T20:15:00+09:00",
  },
  {
    id: "post-6",
    user_id: "demo-user-2",
    author_name: "지연 로스터",
    author_username: "jiyeon_roast",
    bean_log_id: null,
    title: "성수동 주말에 조용히 필터커피 마시기 좋은 로스터리 공유해요",
    content:
      "오픈 직후에 가면 바 자리에서 바리스타님께 원두 설명도 편하게 들을 수 있고, 에티오피아 내추럴이 특히 깔끔했습니다. 주말 오후엔 웨이팅이 좀 있어서 오전 방문 추천드려요!",
    brew_method: "pour_over",
    recipe: {
      category: "review",
    },
    gear_tags: ["성수동카페", "로스터리", "필터커피"],
    photos: [],
    like_count: 23,
    comment_count: 4,
    created_at: "2026-12-25T13:20:00+09:00",
  },
];

export function buildSampleBeanMapStats(
  onlyDemoUser = false
): BeanMapOriginStat[] {
  const logs = onlyDemoUser
    ? SAMPLE_BEAN_LOGS.filter((log) => log.user_id === "demo-user")
    : SAMPLE_BEAN_LOGS;

  return SAMPLE_ORIGINS.map((origin) => {
    const matched = logs.filter((log) => log.origin_id === origin.id);
    const avg =
      matched.length > 0
        ? Number(
            (
              matched.reduce((acc, item) => acc + item.rating, 0) /
              matched.length
            ).toFixed(2)
          )
        : 0;
    const flavorCount = new Map<string, number>();
    matched.forEach((item) =>
      item.flavor_notes.forEach((note) =>
        flavorCount.set(note, (flavorCount.get(note) ?? 0) + 1)
      )
    );
    const rankedFlavors = [...flavorCount.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([note]) => note);

    return {
      origin_id: origin.id,
      country_code: origin.country_code,
      country_name: origin.country_name,
      country_name_ko: origin.country_name_ko,
      region_name: origin.region_name,
      region_name_ko: origin.region_name_ko,
      latitude: origin.latitude,
      longitude: origin.longitude,
      altitude_range: origin.altitude_range,
      log_count: matched.length,
      avg_rating: avg,
      top_flavors:
        rankedFlavors.length > 0 ? rankedFlavors : origin.characteristic_notes,
    };
  }).sort((a, b) => b.log_count - a.log_count);
}
