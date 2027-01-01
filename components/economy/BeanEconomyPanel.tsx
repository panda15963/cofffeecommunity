"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  CalendarCheck2,
  Check,
  Coins,
  Flame,
  Gift,
  History,
  Loader2,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import {
  dailyCheckinAction,
  equipShopItemAction,
  purchaseShopItemAction,
} from "@/app/actions/economy";
import {
  BEAN_REWARD_RULES,
  BEAN_SHOP_ITEMS,
  getShopItemById,
  type BeanEconomySnapshot,
} from "@/lib/economy/beansEconomy";
import { useLocale } from "@/lib/i18n/LocaleContext";

interface BeanEconomyPanelProps {
  initialSnapshot: BeanEconomySnapshot;
}

export function BeanEconomyPanel({ initialSnapshot }: BeanEconomyPanelProps) {
  const router = useRouter();
  const { isEn, pick } = useLocale();
  const [snapshotOverride, setSnapshotOverride] = useState<{
    base: BeanEconomySnapshot;
    value: BeanEconomySnapshot;
  } | null>(null);
  const snapshot =
    snapshotOverride && snapshotOverride.base === initialSnapshot
      ? snapshotOverride.value
      : initialSnapshot;
  const setSnapshot = (next: BeanEconomySnapshot) => {
    setSnapshotOverride({ base: initialSnapshot, value: next });
  };
  const [checkingIn, setCheckingIn] = useState(false);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const equippedItem = getShopItemById(snapshot.equippedBadgeId);

  async function handleCheckin() {
    setCheckingIn(true);
    setFeedback(null);
    const res = await dailyCheckinAction();
    setCheckingIn(false);

    if (!res.ok || !res.data) {
      setFeedback({
        type: "err",
        text: res.error ?? pick("출석체크에 실패했습니다.", "Check-in failed."),
      });
      return;
    }

    setSnapshot(res.data.snapshot);
    router.refresh();
    if (res.data.alreadyCheckedIn) {
      setFeedback({
        type: "ok",
        text: pick(
          "오늘 출석체크를 이미 완료했습니다!",
          "You already checked in today!"
        ),
      });
    } else if (res.data.streakBonus > 0) {
      setFeedback({
        type: "ok",
        text: pick(
          `출석 완료! +${res.data.earnedTotal} 원두 적립 (연속 출석 보너스 +${res.data.streakBonus} 포함)`,
          `Checked in! +${res.data.earnedTotal} Beans earned (includes +${res.data.streakBonus} streak bonus)`
        ),
      });
    } else {
      setFeedback({
        type: "ok",
        text: pick(
          `출석 완료! +${res.data.earnedTotal} 원두가 적립되었습니다.`,
          `Checked in! +${res.data.earnedTotal} Beans earned.`
        ),
      });
    }
  }

  async function handlePurchase(itemId: string) {
    setBusyItemId(itemId);
    setFeedback(null);
    const res = await purchaseShopItemAction(itemId);
    setBusyItemId(null);

    if (!res.ok || !res.data) {
      setFeedback({
        type: "err",
        text: res.error ?? pick("구매에 실패했습니다.", "Purchase failed."),
      });
      return;
    }

    setSnapshot(res.data);
    router.refresh();
    const item = getShopItemById(itemId);
    setFeedback({
      type: "ok",
      text: item
        ? pick(
            `${item.emoji} ${item.nameKo} 배지를 구매했습니다!`,
            `Unlocked ${item.emoji} ${item.nameEn}!`
          )
        : pick("아이템을 구매했습니다!", "Item unlocked!"),
    });
  }

  async function handleEquip(itemId: string | null) {
    setBusyItemId(itemId ?? "__unequip__");
    setFeedback(null);
    const res = await equipShopItemAction(itemId);
    setBusyItemId(null);

    if (!res.ok || !res.data) {
      setFeedback({
        type: "err",
        text: res.error ?? pick("배지 변경에 실패했습니다.", "Could not update badge."),
      });
      return;
    }

    setSnapshot(res.data);
    router.refresh();
    setFeedback({
      type: "ok",
      text: itemId
        ? pick("대표 배지를 장착했습니다! 상단 헤더에 반영됩니다.", "Badge equipped!")
        : pick("대표 배지를 해제했습니다.", "Badge unequipped."),
    });
  }

  const streakSlots = Array.from({ length: 7 }, (_, i) => {
    const dayNum = i + 1;
    const cycleDay =
      snapshot.checkinStreak === 0
        ? 0
        : ((snapshot.checkinStreak - 1) % 7) + 1;
    return {
      dayNum,
      filled: dayNum <= cycleDay,
      isBonus: dayNum === 3 || dayNum === 7,
    };
  });

  return (
    <section
      id="bean-economy"
      className="rounded-3xl border border-border-subtle bg-surface p-6 shadow-xs space-y-6"
    >
      {/* Header + Wallet Summary */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-espresso">
              <Coins className="h-4 w-4 text-caramel" />
              {pick("원두 포인트 · 등급 & 배지 상점", "Bean Points · Tier & Badge Shop")}
            </h2>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${snapshot.tier.badgeClass}`}
            >
              <span>{snapshot.tier.emoji}</span>
              <span>{isEn ? snapshot.tier.nameEn : snapshot.tier.nameKo}</span>
            </span>
            {equippedItem && (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${equippedItem.accentClass}`}
              >
                <span>{equippedItem.emoji}</span>
                <span>{isEn ? equippedItem.nameEn : equippedItem.nameKo}</span>
              </span>
            )}
          </div>
          <p className="text-xs text-[#7c6d63]">
            {pick(
              "매일 출석체크와 커뮤니티 활동으로 원두 포인트를 모아 브루어 등급을 올리고 배지를 꾸며보세요.",
              "Earn Bean Points through daily check-ins and community activity to level up and unlock badges."
            )}
          </p>
        </div>

        {/* Daily Check-In Action Button */}
        <button
          type="button"
          disabled={checkingIn || snapshot.checkedInToday}
          onClick={() => void handleCheckin()}
          className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold shadow-xs transition ${
            snapshot.checkedInToday
              ? "border border-origin/30 bg-origin/10 text-origin cursor-default"
              : "bg-caramel text-white hover:bg-[#9c4c13] disabled:opacity-60"
          }`}
        >
          {checkingIn ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : snapshot.checkedInToday ? (
            <Check className="h-4 w-4" />
          ) : (
            <CalendarCheck2 className="h-4 w-4" />
          )}
          {snapshot.checkedInToday
            ? pick(
                `오늘 출석 완료 (${snapshot.checkinStreak}일 연속)`,
                `Checked In (Day ${snapshot.checkinStreak})`
              )
            : pick(
                `오늘 출석체크 (+${BEAN_REWARD_RULES.dailyCheckin} 원두)`,
                `Daily Check-In (+${BEAN_REWARD_RULES.dailyCheckin} Beans)`
              )}
        </button>
      </div>

      {feedback && (
        <div
          className={`rounded-2xl border px-4 py-2.5 text-xs font-medium ${
            feedback.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-900"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Wallet KPI Cards + Tier Progress */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-caramel/25 bg-caramel/8 p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#7c6d63]">
            <span>{pick("사용 가능 원두", "Available Beans")}</span>
            <Coins className="h-4 w-4 text-caramel" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-espresso tabular-nums">
            {snapshot.balance.toLocaleString()}
            <span className="ml-1 text-xs font-bold text-caramel">
              {pick("원두", "Beans")}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-[#7c6d63]">
            {pick(
              `누적 ${snapshot.totalEarned.toLocaleString()} · 사용 ${snapshot.spentPoints.toLocaleString()}`,
              `Earned ${snapshot.totalEarned.toLocaleString()} · Spent ${snapshot.spentPoints.toLocaleString()}`
            )}
          </p>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-background p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#7c6d63]">
            <span>{pick("브루어 등급 진행도", "Brewer Tier Progress")}</span>
            <Award className="h-4 w-4 text-caramel" />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-sm font-extrabold text-espresso">
              {snapshot.tier.emoji}{" "}
              {isEn ? snapshot.tier.nameEn : snapshot.tier.nameKo}
            </span>
            <span className="text-[11px] font-bold text-caramel">
              {snapshot.progressPct}%
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-muted">
            <div
              className="h-full rounded-full bg-caramel transition-all duration-300"
              style={{ width: `${snapshot.progressPct}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-[#7c6d63]">
            {snapshot.nextTier
              ? pick(
                  `다음 등급(${snapshot.nextTier.nameKo})까지 ${Math.max(
                    0,
                    snapshot.nextTier.minXp - snapshot.totalEarned
                  ).toLocaleString()} XP`,
                  `${Math.max(
                    0,
                    snapshot.nextTier.minXp - snapshot.totalEarned
                  ).toLocaleString()} XP to ${snapshot.nextTier.nameEn}`
                )
              : pick("최고 등급에 도달했습니다!", "Maximum tier reached!")}
          </p>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-background p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#7c6d63]">
            <span>{pick("연속 출석 7일 보드", "7-Day Check-In Streak")}</span>
            <Flame className="h-4 w-4 text-caramel" />
          </div>
          <div className="mt-2.5 grid grid-cols-7 gap-1">
            {streakSlots.map((slot) => (
              <div
                key={slot.dayNum}
                className={`flex flex-col items-center justify-center rounded-lg py-1.5 text-[10px] font-bold ${
                  slot.filled
                    ? "bg-caramel text-white"
                    : slot.isBonus
                      ? "border border-dashed border-caramel/45 bg-caramel/8 text-caramel"
                      : "bg-surface text-[#8a7c71] border border-border-subtle"
                }`}
              >
                <span>{slot.dayNum}</span>
                {slot.isBonus && <Gift className="mt-0.5 h-2.5 w-2.5" />}
              </div>
            ))}
          </div>
          <p className="mt-1.5 text-[10px] text-[#7c6d63]">
            {pick(
              `3일(+${BEAN_REWARD_RULES.streak3Bonus}) · 7일(+${BEAN_REWARD_RULES.streak7Bonus}) 보너스`,
              `Day 3 (+${BEAN_REWARD_RULES.streak3Bonus}) · Day 7 (+${BEAN_REWARD_RULES.streak7Bonus}) bonus`
            )}
          </p>
        </div>
      </div>

      {/* Activity Rewards Breakdown */}
      <div className="rounded-2xl border border-border-subtle bg-background/70 p-4">
        <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-espresso">
          <Sparkles className="h-3.5 w-3.5 text-caramel" />
          {pick("활동별 원두 적립 현황", "Activity Earnings Breakdown")}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6 text-xs">
          {[
            {
              label: pick("출석 보상", "Check-Ins"),
              count: `${snapshot.checkinDates.length}${pick("회", "d")}`,
              pts: snapshot.checkinPoints,
            },
            {
              label: pick("게시글 (+30)", "Posts (+30)"),
              count: `${snapshot.activityCounts.posts}${pick("건", "")}`,
              pts: snapshot.activityCounts.posts * BEAN_REWARD_RULES.post,
            },
            {
              label: pick("원두 기록 (+25)", "Bean Logs (+25)"),
              count: `${snapshot.activityCounts.beanLogs}${pick("건", "")}`,
              pts: snapshot.activityCounts.beanLogs * BEAN_REWARD_RULES.beanLog,
            },
            {
              label: pick("카페 리뷰 (+25)", "Reviews (+25)"),
              count: `${snapshot.activityCounts.cafeReviews}${pick("건", "")}`,
              pts:
                snapshot.activityCounts.cafeReviews *
                BEAN_REWARD_RULES.cafeReview,
            },
            {
              label: pick("댓글 (+10)", "Comments (+10)"),
              count: `${snapshot.activityCounts.comments}${pick("건", "")}`,
              pts: snapshot.activityCounts.comments * BEAN_REWARD_RULES.comment,
            },
            {
              label: pick("응원·채택 보너스", "Tips & Q&A"),
              count: pick("커뮤니티", "Bonus"),
              pts: snapshot.receivedBonusPoints,
            },
          ].map((row) => (
            <div
              key={row.label}
              className="rounded-xl border border-border-subtle bg-surface px-3 py-2"
            >
              <div className="text-[10px] text-[#7c6d63]">{row.label}</div>
              <div className="mt-0.5 flex items-baseline justify-between">
                <span className="font-bold text-espresso">{row.count}</span>
                <span className="text-[11px] font-bold text-caramel">
                  +{row.pts}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bean Badge Shop */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-espresso">
            <ShoppingBag className="h-4 w-4 text-caramel" />
            {pick("원두 배지 상점", "Bean Badge Shop")}
          </h3>
          {snapshot.equippedBadgeId && (
            <button
              type="button"
              onClick={() => void handleEquip(null)}
              disabled={busyItemId !== null}
              className="text-xs font-semibold text-[#7c6d63] hover:text-espresso hover:underline"
            >
              {pick("장착 배지 해제", "Unequip Badge")}
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {BEAN_SHOP_ITEMS.map((item) => {
            const owned = snapshot.ownedItemIds.includes(item.id);
            const equipped = snapshot.equippedBadgeId === item.id;
            const canAfford = snapshot.balance >= item.price;
            const isBusy = busyItemId === item.id;

            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                  equipped
                    ? "border-caramel/50 bg-caramel/8"
                    : "border-border-subtle bg-background/70"
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${item.accentClass}`}
                    >
                      <span>{item.emoji}</span>
                      <span>{isEn ? item.nameEn : item.nameKo}</span>
                    </span>
                    {!owned && (
                      <span className="shrink-0 text-xs font-extrabold text-caramel">
                        {item.price} {pick("원두", "B")}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] leading-relaxed text-[#7c6d63]">
                    {isEn ? item.descEn : item.descKo}
                  </p>
                </div>

                <div className="mt-3">
                  {owned ? (
                    <button
                      type="button"
                      disabled={isBusy || equipped}
                      onClick={() => void handleEquip(item.id)}
                      className={`w-full rounded-xl py-2 text-xs font-bold transition ${
                        equipped
                          ? "bg-origin/15 text-origin cursor-default"
                          : "border border-border-subtle bg-surface text-espresso hover:bg-surface-muted"
                      }`}
                    >
                      {isBusy
                        ? pick("적용 중...", "Applying...")
                        : equipped
                          ? pick("장착 중 ✓", "Equipped ✓")
                          : pick("대표 배지 장착", "Equip Badge")}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy || !canAfford}
                      onClick={() => void handlePurchase(item.id)}
                      className="w-full rounded-xl bg-espresso py-2 text-xs font-bold text-amber-50 transition hover:bg-espresso/90 disabled:opacity-45"
                    >
                      {isBusy
                        ? pick("구매 중...", "Buying...")
                        : canAfford
                          ? pick(
                              `${item.price} 원두로 구매`,
                              `Unlock (${item.price} Beans)`
                            )
                          : pick(
                              `${item.price - snapshot.balance} 원두 부족`,
                              `Need ${item.price - snapshot.balance} more`
                            )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Ledger History */}
      {snapshot.history.length > 0 && (
        <div className="space-y-2 border-t border-border-subtle pt-4">
          <h3 className="flex items-center gap-1.5 text-xs font-bold text-espresso">
            <History className="h-3.5 w-3.5 text-[#7c6d63]" />
            {pick("최근 원두 적립 · 사용 내역", "Recent Bean History")}
          </h3>
          <div className="divide-y divide-border-subtle rounded-2xl border border-border-subtle bg-background/60">
            {snapshot.history.slice(0, 8).map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-2 px-3.5 py-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="truncate font-medium text-espresso">
                    {isEn ? entry.labelEn : entry.labelKo}
                  </span>
                  <span className="ml-2 text-[10px] text-[#8a7c71]">
                    {entry.createdAt.slice(5, 10).replace("-", ".")}
                  </span>
                </div>
                <span
                  className={`shrink-0 font-extrabold tabular-nums ${
                    entry.delta >= 0 ? "text-origin" : "text-caramel"
                  }`}
                >
                  {entry.delta >= 0 ? `+${entry.delta}` : entry.delta}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
