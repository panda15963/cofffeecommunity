export const BEAN_REWARD_RULES = {
  dailyCheckin: 20,
  streak3Bonus: 15,
  streak7Bonus: 50,
  post: 30,
  beanLog: 25,
  cafeReview: 25,
  comment: 10,
  postTipAmount: 10,
  qaAccepted: 25,
  qaAuthorThankYou: 5,
} as const;

export interface BrewerTier {
  id: string;
  emoji: string;
  nameKo: string;
  nameEn: string;
  minXp: number;
  badgeClass: string;
}

export const BREWER_TIERS: BrewerTier[] = [
  {
    id: "green_bean",
    emoji: "🌱",
    nameKo: "그린빈 입문자",
    nameEn: "Green Bean",
    minXp: 0,
    badgeClass: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  {
    id: "home_roaster",
    emoji: "🫘",
    nameKo: "홈로스터 수습",
    nameEn: "Home Roaster",
    minXp: 100,
    badgeClass: "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  },
  {
    id: "specialty_brewer",
    emoji: "☕",
    nameKo: "스페셜티 브루어",
    nameEn: "Specialty Brewer",
    minXp: 300,
    badgeClass: "border-caramel/35 bg-caramel/12 text-caramel",
  },
  {
    id: "master_roaster",
    emoji: "🔥",
    nameKo: "마스터 로스터",
    nameEn: "Master Roaster",
    minXp: 700,
    badgeClass: "border-orange-500/40 bg-orange-500/15 text-orange-700 dark:text-orange-300",
  },
  {
    id: "q_grader",
    emoji: "👑",
    nameKo: "큐그레이더 레전드",
    nameEn: "Q-Grader Legend",
    minXp: 1500,
    badgeClass: "border-yellow-500/45 bg-yellow-500/15 text-yellow-800 dark:text-yellow-300",
  },
];

export interface BeanShopItem {
  id: string;
  emoji: string;
  nameKo: string;
  nameEn: string;
  descKo: string;
  descEn: string;
  price: number;
  accentClass: string;
}

export const BEAN_SHOP_ITEMS: BeanShopItem[] = [
  {
    id: "badge_v60",
    emoji: "☕",
    nameKo: "모닝 V60 드리퍼",
    nameEn: "Morning V60 Dripper",
    descKo: "깔끔한 아침 핸드드립을 사랑하는 브루어 배지",
    descEn: "Badge for crisp morning pour-over lovers",
    price: 60,
    accentClass: "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200",
  },
  {
    id: "badge_espresso",
    emoji: "⚡",
    nameKo: "에스프레소 연금술사",
    nameEn: "Espresso Alchemist",
    descKo: "완벽한 크레마와 1:2 추출을 추구하는 배지",
    descEn: "Badge for dialing in rich espresso shots",
    price: 100,
    accentClass: "border-caramel/35 bg-caramel/12 text-caramel",
  },
  {
    id: "badge_belt",
    emoji: "🌍",
    nameKo: "커피벨트 탐험가",
    nameEn: "Coffee Belt Explorer",
    descKo: "전 세계 커피 산지를 여행하는 아틀라스 배지",
    descEn: "Badge for global coffee origin explorers",
    price: 150,
    accentClass: "border-origin/35 bg-origin/12 text-origin",
  },
  {
    id: "badge_geisha",
    emoji: "🍒",
    nameKo: "게이샤 헌터",
    nameEn: "Geisha Hunter",
    descKo: "화사한 스페셜티 마이크로랏을 찾아다니는 배지",
    descEn: "Badge for rare floral microlot enthusiasts",
    price: 220,
    accentClass: "border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  },
  {
    id: "badge_roastery",
    emoji: "🏡",
    nameKo: "로스터리 단골",
    nameEn: "Roastery Regular",
    descKo: "동네 숨은 스페셜티 카페를 꿰뚫고 있는 배지",
    descEn: "Badge for local specialty cafe connoisseurs",
    price: 300,
    accentClass: "border-indigo-500/35 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
  },
  {
    id: "badge_maestro",
    emoji: "👑",
    nameKo: "스페셜티 마에스트로",
    nameEn: "Specialty Maestro",
    descKo: "BrewAtlas 최상위 골드 크라운 칭호 배지",
    descEn: "Top-tier gold crown title badge on BrewAtlas",
    price: 450,
    accentClass: "border-yellow-500/45 bg-yellow-500/15 text-yellow-800 dark:text-yellow-200",
  },
];

export interface EconomyLedgerEntry {
  id: string;
  type: "checkin" | "streak_bonus" | "purchase" | "tip_sent" | "tip_received" | "qa_accepted";
  delta: number;
  labelKo: string;
  labelEn: string;
  createdAt: string;
}

export interface StoredBeanEconomy {
  checkinDates: string[];
  checkinStreak: number;
  checkinEarned: number;
  receivedBonusPoints: number;
  spentPoints: number;
  ownedItemIds: string[];
  equippedBadgeId: string | null;
  tippedPostIds: string[];
  history: EconomyLedgerEntry[];
}

export interface LeaderboardBrewer {
  userId: string;
  displayName: string;
  username: string;
  avatarUrl: string | null;
  points: number;
  postsCount: number;
  beanLogsCount: number;
  commentsCount: number;
  tier: BrewerTier;
}

export interface ActivityCounts {
  posts: number;
  comments: number;
  beanLogs: number;
  cafeReviews: number;
}

export interface BeanEconomySnapshot {
  balance: number;
  totalEarned: number;
  spentPoints: number;
  activityPoints: number;
  checkinPoints: number;
  receivedBonusPoints: number;
  activityCounts: ActivityCounts;
  checkedInToday: boolean;
  todayKey: string;
  checkinStreak: number;
  checkinDates: string[];
  tier: BrewerTier;
  nextTier: BrewerTier | null;
  progressPct: number;
  ownedItemIds: string[];
  equippedBadgeId: string | null;
  tippedPostIds: string[];
  history: EconomyLedgerEntry[];
}

export function getKstDateKey(offsetDays = 0): string {
  const now = new Date();
  const kstMs = now.getTime() + 9 * 60 * 60 * 1000 + offsetDays * 86_400_000;
  return new Date(kstMs).toISOString().slice(0, 10);
}

export function getShopItemById(id: string | null | undefined): BeanShopItem | null {
  if (!id) return null;
  return BEAN_SHOP_ITEMS.find((item) => item.id === id) ?? null;
}

export function parseStoredBeanEconomy(raw: unknown): StoredBeanEconomy {
  const fallback: StoredBeanEconomy = {
    checkinDates: [],
    checkinStreak: 0,
    checkinEarned: 0,
    receivedBonusPoints: 0,
    spentPoints: 0,
    ownedItemIds: [],
    equippedBadgeId: null,
    tippedPostIds: [],
    history: [],
  };

  if (!raw || typeof raw !== "object") return fallback;
  const obj = raw as Record<string, unknown>;

  const checkinDates = Array.isArray(obj.checkinDates)
    ? obj.checkinDates.filter((d): d is string => typeof d === "string").slice(-90)
    : [];
  const ownedItemIds = Array.isArray(obj.ownedItemIds)
    ? obj.ownedItemIds.filter((id): id is string => typeof id === "string")
    : [];
  const tippedPostIds = Array.isArray(obj.tippedPostIds)
    ? obj.tippedPostIds.filter((id): id is string => typeof id === "string").slice(-200)
    : [];
  const history = Array.isArray(obj.history)
    ? (obj.history as EconomyLedgerEntry[]).slice(0, 25)
    : [];

  return {
    checkinDates,
    checkinStreak: Math.max(0, Number(obj.checkinStreak ?? 0) || 0),
    checkinEarned: Math.max(0, Number(obj.checkinEarned ?? 0) || 0),
    receivedBonusPoints: Math.max(0, Number(obj.receivedBonusPoints ?? 0) || 0),
    spentPoints: Math.max(0, Number(obj.spentPoints ?? 0) || 0),
    ownedItemIds,
    equippedBadgeId:
      typeof obj.equippedBadgeId === "string" &&
      ownedItemIds.includes(obj.equippedBadgeId)
        ? obj.equippedBadgeId
        : null,
    tippedPostIds,
    history,
  };
}

export function resolveBrewerTier(totalXp: number): {
  tier: BrewerTier;
  nextTier: BrewerTier | null;
  progressPct: number;
} {
  let currentIndex = 0;
  for (let i = 0; i < BREWER_TIERS.length; i++) {
    if (totalXp >= BREWER_TIERS[i].minXp) {
      currentIndex = i;
    }
  }
  const tier = BREWER_TIERS[currentIndex];
  const nextTier = BREWER_TIERS[currentIndex + 1] ?? null;
  if (!nextTier) {
    return { tier, nextTier: null, progressPct: 100 };
  }
  const span = Math.max(1, nextTier.minXp - tier.minXp);
  const progressPct = Math.min(
    100,
    Math.max(0, Math.round(((totalXp - tier.minXp) / span) * 100))
  );
  return { tier, nextTier, progressPct };
}

export function buildBeanEconomySnapshot(
  stored: StoredBeanEconomy,
  counts: ActivityCounts
): BeanEconomySnapshot {
  const todayKey = getKstDateKey(0);
  const yesterdayKey = getKstDateKey(-1);

  const activityPoints =
    counts.posts * BEAN_REWARD_RULES.post +
    counts.comments * BEAN_REWARD_RULES.comment +
    counts.beanLogs * BEAN_REWARD_RULES.beanLog +
    counts.cafeReviews * BEAN_REWARD_RULES.cafeReview;

  const checkinPoints = stored.checkinEarned;
  const receivedBonusPoints = stored.receivedBonusPoints;
  const totalEarned = activityPoints + checkinPoints + receivedBonusPoints;
  const balance = Math.max(0, totalEarned - stored.spentPoints);
  const checkedInToday = stored.checkinDates.includes(todayKey);

  // If user missed both today and yesterday, displayed streak resets to 0
  const streakActive =
    checkedInToday || stored.checkinDates.includes(yesterdayKey);
  const checkinStreak = streakActive ? stored.checkinStreak : 0;

  const { tier, nextTier, progressPct } = resolveBrewerTier(totalEarned);

  return {
    balance,
    totalEarned,
    spentPoints: stored.spentPoints,
    activityPoints,
    checkinPoints,
    receivedBonusPoints,
    activityCounts: counts,
    checkedInToday,
    todayKey,
    checkinStreak,
    checkinDates: stored.checkinDates,
    tier,
    nextTier,
    progressPct,
    ownedItemIds: stored.ownedItemIds,
    equippedBadgeId: stored.equippedBadgeId,
    tippedPostIds: stored.tippedPostIds,
    history: stored.history,
  };
}
