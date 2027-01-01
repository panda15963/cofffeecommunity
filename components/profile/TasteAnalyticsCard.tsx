import Link from "next/link";
import { Compass, Sparkles, Sprout } from "lucide-react";
import { TasteMatcherQuiz } from "@/components/beans/TasteMatcherQuiz";
import { CountryFlag } from "@/components/ui/CountryFlag";
import { GLOBAL_COFFEE_FARMS } from "@/lib/domain/global-coffee-farms";
import {
  getProcessLabel,
  translateFlavorNote,
  type Locale,
} from "@/lib/i18n/translations";
import type { BeanLog, BeanMapOriginStat, ProcessMethod } from "@/lib/domain/types";

interface TasteAnalyticsCardProps {
  logs: BeanLog[];
  personalOrigins: BeanMapOriginStat[];
  locale?: Locale;
}

function polarToSvg(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

export function TasteAnalyticsCard({
  logs,
  personalOrigins,
  locale = "ko",
}: TasteAnalyticsCardProps) {
  const isEn = locale === "en";
  const favoriteLogs = logs.filter((l) => l.rating >= 4);
  const sample = favoriteLogs.length > 0 ? favoriteLogs : logs;

  const avg =
    sample.length > 0
      ? {
          acidity:
            sample.reduce((s, l) => s + l.acidity, 0) / sample.length,
          sweetness:
            sample.reduce((s, l) => s + l.sweetness, 0) / sample.length,
          body: sample.reduce((s, l) => s + l.body, 0) / sample.length,
          balance:
            sample.reduce((s, l) => s + l.balance, 0) / sample.length,
        }
      : { acidity: 3.5, sweetness: 4, body: 3, balance: 3.8 };

  // Top 5 flavors
  const flavorFreq = new Map<string, number>();
  for (const log of sample) {
    for (const note of log.flavor_notes) {
      flavorFreq.set(note, (flavorFreq.get(note) ?? 0) + 1);
    }
  }
  const topFlavors = Array.from(flavorFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  // Top process method
  const processFreq = new Map<ProcessMethod, number>();
  for (const log of sample) {
    processFreq.set(log.process, (processFreq.get(log.process) ?? 0) + 1);
  }
  const topProcess = Array.from(processFreq.entries()).sort(
    (a, b) => b[1] - a[1]
  )[0];

  // Recommend 3 untasted origins + matching real coffee farms based on top flavors
  const preferredFlavorSet = new Set(topFlavors.map(([f]) => f));
  const untasted = personalOrigins.filter((o) => o.log_count === 0);
  const recommendations = untasted
    .map((origin) => {
      const overlap = origin.top_flavors.filter((f) =>
        preferredFlavorSet.has(f)
      ).length;
      const farm = GLOBAL_COFFEE_FARMS.find(
        (f) =>
          f.origin_id === origin.origin_id ||
          f.country_code.toUpperCase() === origin.country_code.toUpperCase()
      );
      return {
        origin,
        farm,
        score: overlap * 10 + (farm ? 3 : 0),
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  // 4-Axis SVG Radar coordinates (wide horizontal viewBox so left/right labels never clip)
  const cx = 170;
  const cy = 115;
  const maxR = 68;
  const axes = [
    { label: isEn ? "Acidity" : "산미", value: avg.acidity, angle: 0 },
    { label: isEn ? "Sweetness" : "단맛", value: avg.sweetness, angle: 90 },
    { label: isEn ? "Body" : "바디", value: avg.body, angle: 180 },
    { label: isEn ? "Balance" : "밸런스", value: avg.balance, angle: 270 },
  ];

  const dataPoints = axes
    .map((a) => {
      const p = polarToSvg(cx, cy, (a.value / 5) * maxR, a.angle);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <section className="rounded-3xl border border-border-subtle bg-surface p-6 shadow-xs space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-espresso">
            {isEn
              ? "My Coffee Taste Profile & Origin Recommendations"
              : "내 커피 취향 분석 & 다음 도전 산지 추천"}
          </h2>
          <p className="text-xs text-[#7c6d63]">
            {logs.length > 0
              ? isEn
                ? `Analyzed from ${sample.length} of your top-rated tasting logs.`
                : `높은 평점을 남긴 ${sample.length}건의 테이스팅 노트를 분석했습니다.`
              : isEn
                ? "Log beans to unlock your personalized 4-axis flavor radar and origin picks."
                : "원두 기록을 남기면 나의 4축 취향 차트와 맞춤 산지가 정교해집니다."}
          </p>
        </div>
        {topProcess && (
          <span className="rounded-full bg-caramel/10 px-3 py-1 text-xs font-semibold text-caramel">
            {isEn ? "Favorite Process: " : "최애 가공법: "}
            {getProcessLabel(topProcess[0], locale)}
          </span>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-12 items-center">
        {/* 4-Axis Radar Chart SVG */}
        <div className="md:col-span-5 flex flex-col items-center justify-center rounded-2xl bg-background p-4">
          <svg
            viewBox="0 0 340 230"
            className="h-52 w-full max-w-[320px] overflow-visible"
            role="img"
            aria-label="4축 커피 취향 레이더 차트"
          >
            {/* Concentric diamond grid rings */}
            {[1, 2, 3, 4, 5].map((level) => {
              const pts = axes
                .map((a) => {
                  const p = polarToSvg(cx, cy, (level / 5) * maxR, a.angle);
                  return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                })
                .join(" ");
              return (
                <polygon
                  key={level}
                  points={pts}
                  fill="none"
                  stroke="#e5ddd5"
                  strokeWidth={level === 5 ? 1.2 : 0.8}
                />
              );
            })}

            {/* Axis lines */}
            {axes.map((a) => {
              const end = polarToSvg(cx, cy, maxR, a.angle);
              return (
                <line
                  key={a.label}
                  x1={cx}
                  y1={cy}
                  x2={end.x}
                  y2={end.y}
                  stroke="#d9cec3"
                  strokeWidth={1}
                />
              );
            })}

            {/* User Taste Polygon */}
            <polygon
              points={dataPoints}
              fill="rgba(184, 93, 25, 0.25)"
              stroke="#b85d19"
              strokeWidth={2.2}
            />

            {/* Vertex Dots & Labels */}
            {axes.map((a) => {
              const pt = polarToSvg(cx, cy, (a.value / 5) * maxR, a.angle);
              const labelOffset = a.angle === 0 || a.angle === 180 ? 18 : 12;
              const lbl = polarToSvg(cx, cy, maxR + labelOffset, a.angle);
              const textAnchor =
                a.angle === 90 ? "start" : a.angle === 270 ? "end" : "middle";
              return (
                <g key={a.label}>
                  <circle cx={pt.x} cy={pt.y} r={3.5} fill="#4a2c1d" />
                  <text
                    x={lbl.x}
                    y={lbl.y}
                    textAnchor={textAnchor}
                    dominantBaseline="central"
                    fontSize="11"
                    fontWeight="700"
                    fill="#3a2216"
                  >
                    {a.label} {a.value.toFixed(1)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Top 5 Flavors + Untasted Origin & Farm Recommendations */}
        <div className="md:col-span-7 space-y-4">
          <div>
            <div className="mb-2 text-xs font-bold text-[#6e6056]">
              {isEn ? "Top 5 Flavor Notes" : "최애 향미 노트 TOP 5"}
            </div>
            {topFlavors.length === 0 ? (
              <p className="text-xs text-[#8a7c71]">
                {isEn
                  ? "No flavor notes logged yet."
                  : "아직 기록된 향미 노트가 없습니다."}
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {topFlavors.map(([flavor, count], idx) => (
                  <span
                    key={flavor}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                      idx === 0
                        ? "bg-espresso text-amber-50"
                        : "border border-border-subtle bg-background text-espresso"
                    }`}
                  >
                    <Sparkles className="h-3 w-3 text-caramel" />
                    {translateFlavorNote(flavor, locale)}
                    <span className="opacity-70 text-[10px]">
                      {count}
                      {isEn ? "x" : "회"}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2 border-t border-border-subtle pt-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-espresso">
                <Compass className="h-3.5 w-3.5 text-origin" />
                {isEn
                  ? "Next 3 Origins & Farms to Try"
                  : "다음 도전 추천 산지 & 농장 3곳"}
              </span>
              <Link
                href="/bean-map"
                className="text-[11px] font-semibold text-origin hover:underline"
              >
                {isEn ? "Open Bean Map →" : "원두 지도에서 보기 →"}
              </Link>
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              {recommendations.map(({ origin, farm }) => {
                const recordHref = farm
                  ? `/beans?originId=${encodeURIComponent(origin.origin_id)}&country=${encodeURIComponent(origin.country_code)}&farm=${encodeURIComponent(farm.name_ko)}&variety=${encodeURIComponent(farm.varieties[0] ?? "")}#new-log`
                  : `/beans?originId=${encodeURIComponent(origin.origin_id)}&country=${encodeURIComponent(origin.country_code)}#new-log`;

                return (
                  <div
                    key={origin.origin_id}
                    className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-background p-3 space-y-2"
                  >
                    <div>
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-origin">
                        <CountryFlag
                          code={origin.country_code}
                          name={origin.country_name_ko}
                          size="xs"
                        />
                        <span className="truncate">
                          {isEn ? origin.country_name : origin.country_name_ko}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-xs font-bold text-espresso">
                        {isEn ? origin.region_name : origin.region_name_ko}
                      </div>
                      {farm && (
                        <div className="mt-1 inline-flex items-center gap-1 truncate text-[10px] font-medium text-amber-800">
                          <Sprout className="h-3 w-3 shrink-0" />
                          <span className="truncate">
                            {isEn ? farm.name : farm.name_ko}
                          </span>
                        </div>
                      )}
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {origin.top_flavors.slice(0, 2).map((f) => (
                          <span
                            key={f}
                            className="rounded bg-surface px-1.5 py-0.5 text-[10px] text-[#6e6056]"
                          >
                            {translateFlavorNote(f, locale)}
                          </span>
                        ))}
                      </div>
                    </div>

                    <Link
                      href={recordHref}
                      className="inline-flex items-center justify-center rounded-lg bg-origin/10 px-2 py-1 text-[11px] font-semibold text-origin transition hover:bg-origin/20"
                    >
                      {isEn ? "Log This Origin" : "이 산지 기록하기"}
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      {/* Interactive 3-Step Taste Matcher Quiz */}
      <TasteMatcherQuiz
        origins={personalOrigins.map((o) => ({
          id: o.origin_id,
          country_code: o.country_code,
          country_name: o.country_name,
          country_name_ko: o.country_name_ko,
          region_name: o.region_name,
          region_name_ko: o.region_name_ko,
          notes: o.top_flavors,
        }))}
        defaultOpen={logs.length === 0}
        compact
      />
    </section>
  );
}
