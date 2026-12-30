"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronDown, ChevronUp, Sprout } from "lucide-react";
import { CountryFlag } from "@/components/ui/CountryFlag";
import { getInSeasonOrigins } from "@/lib/domain/harvest-calendar";
import { useLocale } from "@/lib/i18n/LocaleContext";

const MONTH_LABELS_EN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

interface HarvestCalendarBannerProps {
  selectedCountryCode: string | null;
  onSelectCountryCode: (countryCode: string) => void;
}

export function HarvestCalendarBanner({
  selectedCountryCode,
  onSelectCountryCode,
}: HarvestCalendarBannerProps) {
  const { isEn, pick } = useLocale();
  const [currentMonth, setCurrentMonth] = useState<number>(12);
  const [selectedMonth, setSelectedMonth] = useState<number>(12);
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    const m = new Date().getMonth() + 1;
    queueMicrotask(() => {
      setCurrentMonth(m);
      setSelectedMonth(m);
    });
  }, []);

  const inSeason = useMemo(
    () => getInSeasonOrigins(selectedMonth),
    [selectedMonth]
  );

  return (
    <section className="rounded-3xl border border-border-subtle bg-surface p-4 sm:p-5 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700">
            <CalendarDays className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-xs sm:text-sm font-bold text-espresso flex items-center gap-1.5">
              <span>
                {pick(
                  `${selectedMonth}월 제철 수확 산지 캘린더`,
                  `${MONTH_LABELS_EN[selectedMonth - 1]} Fresh Crop Harvest Calendar`
                )}
              </span>
              {selectedMonth === currentMonth && (
                <span className="rounded-full bg-origin/15 px-2 py-0.5 text-[10px] font-bold text-origin">
                  {pick("이번 달 뉴크롭", "In Season Now")}
                </span>
              )}
            </h2>
            <p className="text-[11px] text-[#7c6d63]">
              {pick(
                "수확철 산지를 클릭하면 아래 위성 지도가 해당 국가와 실제 농장으로 바로 이동합니다.",
                "Click any in-season origin to jump directly to its terroirs and farms on the satellite map."
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-background px-3 py-1 text-[11px] font-semibold text-[#5f5248] hover:bg-surface-muted"
        >
          <span>
            {expanded
              ? pick("접기", "Collapse")
              : pick(`펼치기 (${inSeason.length}개국)`, `Expand (${inSeason.length})`)}
          </span>
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {expanded && (
        <div className="space-y-3">
          {/* 1 ~ 12 Month Strip */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1">
            {Array.from({ length: 12 }, (_, idx) => {
              const month = idx + 1;
              const active = month === selectedMonth;
              const isCurrent = month === currentMonth;
              return (
                <button
                  key={month}
                  type="button"
                  onClick={() => setSelectedMonth(month)}
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                    active
                      ? "bg-espresso text-amber-50 shadow-xs"
                      : isCurrent
                        ? "border border-origin/40 bg-origin/10 text-origin hover:bg-origin/15"
                        : "border border-border-subtle bg-background text-[#6e6056] hover:bg-surface-muted"
                  }`}
                >
                  {isEn ? MONTH_LABELS_EN[idx] : `${month}월`}
                </button>
              );
            })}
          </div>

          {/* In-Season Country Cards */}
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {inSeason.map((item) => {
              const active =
                selectedCountryCode?.toUpperCase() === item.countryCode;
              return (
                <button
                  key={item.countryCode}
                  type="button"
                  onClick={() => onSelectCountryCode(item.countryCode)}
                  className={`flex flex-col items-start rounded-2xl border p-3 text-left transition ${
                    active
                      ? "border-origin bg-origin/10 shadow-xs"
                      : "border-border-subtle bg-background hover:border-origin/50 hover:bg-origin/5"
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-espresso">
                      <CountryFlag
                        code={item.countryCode}
                        name={isEn ? item.countryNameEn : item.countryNameKo}
                        size="xs"
                      />
                      <span>
                        {isEn ? item.countryNameEn : item.countryNameKo}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-origin">
                      <Sprout className="h-3 w-3" />
                      {isEn ? item.windowEn : item.windowKo}
                    </span>
                  </div>
                  <span className="mt-1 line-clamp-1 text-[11px] text-[#7c6d63]">
                    {isEn ? item.notesEn : item.notesKo}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
