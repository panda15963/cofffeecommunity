"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarCheck2,
  Check,
  Coins,
  Flame,
  Loader2,
  ShoppingBag,
} from "lucide-react";
import { dailyCheckinAction } from "@/app/actions/economy";
import { useLoginModal } from "@/components/auth/LoginModalContext";
import {
  BEAN_REWARD_RULES,
  getShopItemById,
  type BeanEconomySnapshot,
} from "@/lib/economy/beansEconomy";
import { useLocale } from "@/lib/i18n/LocaleContext";

interface DailyCheckinCardProps {
  initialSnapshot: BeanEconomySnapshot | null;
}

export function DailyCheckinCard({ initialSnapshot }: DailyCheckinCardProps) {
  const router = useRouter();
  const { openLoginModal } = useLoginModal();
  const { isEn, pick } = useLocale();
  const [snapshotOverride, setSnapshotOverride] = useState<{
    base: BeanEconomySnapshot | null;
    value: BeanEconomySnapshot | null;
  } | null>(null);
  const snapshot =
    snapshotOverride && snapshotOverride.base === initialSnapshot
      ? snapshotOverride.value
      : initialSnapshot;
  const setSnapshot = (next: BeanEconomySnapshot | null) => {
    setSnapshotOverride({ base: initialSnapshot, value: next });
  };
  const [checkingIn, setCheckingIn] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (!snapshot) {
    return (
      <div className="rounded-2xl border border-border-subtle bg-surface p-4 shadow-xs space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-extrabold text-espresso">
          <Coins className="h-4 w-4 text-caramel" />
          {pick("원두 포인트 & 출석체크", "Bean Points & Check-In")}
        </div>
        <p className="text-[11px] leading-relaxed text-[#7c6d63]">
          {pick(
            "로그인하면 매일 출석체크(+20 원두)와 글·댓글 활동으로 원두를 모아 브루어 배지를 꾸밀 수 있어요.",
            "Sign in to earn daily check-in Bean Points (+20) and unlock brewer badges."
          )}
        </p>
        <button
          type="button"
          onClick={openLoginModal}
          className="w-full rounded-xl border border-caramel/40 bg-caramel/10 py-2 text-xs font-bold text-caramel transition hover:bg-caramel/20"
        >
          {pick("로그인하고 원두 받기", "Sign In to Earn Beans")}
        </button>
      </div>
    );
  }

  const equipped = getShopItemById(snapshot.equippedBadgeId);

  async function handleCheckin() {
    setCheckingIn(true);
    setNotice(null);
    const res = await dailyCheckinAction();
    setCheckingIn(false);

    if (res.requiresAuth) {
      openLoginModal();
      return;
    }
    if (!res.ok || !res.data) {
      setNotice(res.error ?? pick("출석체크 실패", "Check-in failed"));
      return;
    }
    setSnapshot(res.data.snapshot);
    router.refresh();
    setNotice(
      res.data.alreadyCheckedIn
        ? pick("오늘 이미 출석했어요!", "Already checked in today!")
        : pick(
            `+${res.data.earnedTotal} 원두 적립 완료!`,
            `+${res.data.earnedTotal} Beans earned!`
          )
    );
  }

  return (
    <div className="rounded-2xl border border-border-subtle bg-surface p-4 shadow-xs space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-extrabold text-espresso">
          <Coins className="h-4 w-4 text-caramel" />
          {pick("내 원두 지갑", "My Bean Wallet")}
        </span>
        <span className="text-sm font-extrabold text-caramel tabular-nums">
          {snapshot.balance.toLocaleString()}
          <span className="ml-0.5 text-[10px] font-bold">
            {pick("원두", "B")}
          </span>
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${snapshot.tier.badgeClass}`}
        >
          <span>{snapshot.tier.emoji}</span>
          <span>{isEn ? snapshot.tier.nameEn : snapshot.tier.nameKo}</span>
        </span>
        {equipped && (
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${equipped.accentClass}`}
          >
            <span>{equipped.emoji}</span>
            <span>{isEn ? equipped.nameEn : equipped.nameKo}</span>
          </span>
        )}
      </div>

      <button
        type="button"
        disabled={checkingIn || snapshot.checkedInToday}
        onClick={() => void handleCheckin()}
        className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
          snapshot.checkedInToday
            ? "border border-origin/30 bg-origin/10 text-origin cursor-default"
            : "bg-caramel text-white hover:bg-[#9c4c13] disabled:opacity-60"
        }`}
      >
        {checkingIn ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : snapshot.checkedInToday ? (
          <Check className="h-3.5 w-3.5" />
        ) : (
          <CalendarCheck2 className="h-3.5 w-3.5" />
        )}
        {snapshot.checkedInToday
          ? pick(
              `출석 완료 · ${snapshot.checkinStreak}일 연속`,
              `Checked In · Day ${snapshot.checkinStreak}`
            )
          : pick(
              `출석체크 (+${BEAN_REWARD_RULES.dailyCheckin} 원두)`,
              `Check In (+${BEAN_REWARD_RULES.dailyCheckin} B)`
            )}
      </button>

      {notice && (
        <p className="text-center text-[11px] font-semibold text-origin">
          {notice}
        </p>
      )}

      <div className="flex items-center justify-between pt-0.5 text-[11px] text-[#7c6d63]">
        <span className="inline-flex items-center gap-1">
          <Flame className="h-3 w-3 text-caramel" />
          {pick(`${snapshot.checkinStreak}일 연속`, `${snapshot.checkinStreak}d streak`)}
        </span>
        <Link
          href="/profile#bean-economy"
          className="inline-flex items-center gap-1 font-semibold text-espresso hover:text-caramel hover:underline"
        >
          <ShoppingBag className="h-3 w-3" />
          {pick("배지 상점", "Badge Shop")}
        </Link>
      </div>
    </div>
  );
}
