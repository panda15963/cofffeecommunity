"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  BellOff,
  Droplets,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Scale,
  Snowflake,
  Sparkles,
  Timer,
  X,
} from "lucide-react";
import { formatSeconds } from "@/lib/domain/constants";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { getBrewMethodLabel } from "@/lib/i18n/translations";
import type { BrewMethod, BrewRecipe, BrewStep } from "@/lib/domain/types";

type CalculatorPresetId =
  | "hot_pourover"
  | "iced_pourover"
  | "aeropress"
  | "espresso"
  | "cold_brew";

interface CalculatorPreset {
  id: CalculatorPresetId;
  method: BrewMethod;
  labelKo: string;
  labelEn: string;
  defaultDose: number;
  defaultRatio: number;
  minRatio: number;
  maxRatio: number;
  ratioStep: number;
  quickRatios: number[];
  tempKo: string;
  tempEn: string;
  grindKo: string;
  grindEn: string;
  totalSec: number;
  isIced?: boolean;
  iceFraction?: number;
}

const CALCULATOR_PRESETS: CalculatorPreset[] = [
  {
    id: "hot_pourover",
    method: "pour_over",
    labelKo: "핫 드립",
    labelEn: "Hot Drip",
    defaultDose: 15,
    defaultRatio: 16,
    minRatio: 12,
    maxRatio: 19,
    ratioStep: 0.5,
    quickRatios: [15, 16, 17],
    tempKo: "91–93°C",
    tempEn: "91–93°C",
    grindKo: "중약분쇄 (22~26클릭)",
    grindEn: "Medium-fine",
    totalSec: 150,
  },
  {
    id: "iced_pourover",
    method: "pour_over",
    labelKo: "아이스 드립",
    labelEn: "Iced Drip",
    defaultDose: 18,
    defaultRatio: 15,
    minRatio: 12,
    maxRatio: 18,
    ratioStep: 0.5,
    quickRatios: [14, 15, 16],
    tempKo: "92–94°C",
    tempEn: "92–94°C",
    grindKo: "중세분쇄 (19~23클릭)",
    grindEn: "Slightly finer",
    totalSec: 135,
    isIced: true,
    iceFraction: 0.4,
  },
  {
    id: "aeropress",
    method: "aeropress",
    labelKo: "에어로프레스",
    labelEn: "AeroPress",
    defaultDose: 15,
    defaultRatio: 14,
    minRatio: 10,
    maxRatio: 17,
    ratioStep: 0.5,
    quickRatios: [12, 14, 16],
    tempKo: "86–90°C",
    tempEn: "86–90°C",
    grindKo: "중세분쇄 (18~22클릭)",
    grindEn: "Fine-medium",
    totalSec: 120,
  },
  {
    id: "espresso",
    method: "espresso",
    labelKo: "에스프레소",
    labelEn: "Espresso",
    defaultDose: 18,
    defaultRatio: 2,
    minRatio: 1.5,
    maxRatio: 3.5,
    ratioStep: 0.1,
    quickRatios: [1.8, 2.0, 2.5],
    tempKo: "92–94°C",
    tempEn: "92–94°C",
    grindKo: "극세분쇄 (에스프레소)",
    grindEn: "Fine (Espresso)",
    totalSec: 28,
  },
  {
    id: "cold_brew",
    method: "cold_brew",
    labelKo: "콜드브루",
    labelEn: "Cold Brew",
    defaultDose: 50,
    defaultRatio: 8,
    minRatio: 5,
    maxRatio: 12,
    ratioStep: 0.5,
    quickRatios: [6, 8, 10],
    tempKo: "냉수 / 상온수",
    tempEn: "Cold / Room water",
    grindKo: "굵은 분쇄 (프렌치프레스)",
    grindEn: "Coarse",
    totalSec: 180,
  },
];

function inferInitialPreset(
  brewMethod: BrewMethod,
  recipe: BrewRecipe
): CalculatorPreset {
  if (brewMethod === "espresso") return CALCULATOR_PRESETS[3];
  if (brewMethod === "aeropress") return CALCULATOR_PRESETS[2];
  if (brewMethod === "cold_brew") return CALCULATOR_PRESETS[4];
  if (recipe.dose_g && recipe.water_ml && recipe.water_ml / recipe.dose_g < 12) {
    return CALCULATOR_PRESETS[1];
  }
  return CALCULATOR_PRESETS[0];
}

interface BrewTimerModalProps {
  open: boolean;
  title: string;
  brewMethod: BrewMethod;
  recipe: BrewRecipe;
  onClose: () => void;
}

function buildDefaultSteps(
  preset: CalculatorPreset,
  doseG: number,
  pourWaterMl: number,
  totalSec: number,
  isEn: boolean
): BrewStep[] {
  if (preset.id === "espresso") {
    return [
      {
        at_sec: 0,
        pour_ml: Math.round(pourWaterMl * 0.15),
        note: isEn ? "Pre-infusion (first drops)" : "프리인퓨전 (첫 방울)",
      },
      {
        at_sec: 10,
        pour_ml: Math.round(pourWaterMl * 0.5),
        note: isEn ? "Steady honey-like flow" : "본 추출 (안정된 흐름)",
      },
      {
        at_sec: totalSec,
        pour_ml: pourWaterMl,
        note: isEn ? "Stop shot & enjoy crema" : "추출 종료 & 크레마 확인",
      },
    ];
  }

  if (preset.id === "aeropress") {
    return [
      {
        at_sec: 0,
        pour_ml: Math.round(doseG * 3),
        note: isEn ? "Bloom & gentle stir" : "뜸들이기 & 가볍게 젓기",
      },
      {
        at_sec: 30,
        pour_ml: pourWaterMl,
        note: isEn ? "Pour remaining water & steep" : "남은 물 붓고 침출",
      },
      {
        at_sec: Math.max(75, totalSec - 30),
        pour_ml: pourWaterMl,
        note: isEn ? "Slow press (25–30s)" : "천천히 프레스 (25~30초)",
      },
    ];
  }

  const bloom = Math.round(doseG * 2.4);
  const pour1 = Math.round(pourWaterMl * 0.58);
  const pour2 = Math.round(pourWaterMl * 0.85);
  return [
    {
      at_sec: 0,
      pour_ml: bloom,
      note: isEn ? "Blooming" : "뜸들이기 (블루밍)",
    },
    {
      at_sec: 40,
      pour_ml: pour1,
      note: isEn ? "1st Pour (center spiral)" : "1차 추출 (중심에서 바깥으로)",
    },
    {
      at_sec: 85,
      pour_ml: pour2,
      note: isEn ? "2nd Pour (maintain water level)" : "2차 추출 (수위 유지)",
    },
    {
      at_sec: Math.max(110, totalSec - 30),
      pour_ml: pourWaterMl,
      note: preset.isIced
        ? isEn
          ? "Final Pour over ice & swirl"
          : "마무리 푸어 & 얼음 칠링 스월링"
        : isEn
          ? "Final Pour & Drawdown"
          : "마무리 푸어 & 드로우다운",
    },
  ];
}

function playStepChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(740, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(988, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      void ctx.close().catch(() => {});
    };
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // Ignore audio context restriction
  }
}

export function BrewTimerModal({
  open,
  title,
  brewMethod,
  recipe,
  onClose,
}: BrewTimerModalProps) {
  const { locale, isEn, pick } = useLocale();
  const initialPreset = useMemo(
    () => inferInitialPreset(brewMethod, recipe),
    [brewMethod, recipe]
  );

  const baseDose =
    recipe.dose_g && recipe.dose_g > 0
      ? recipe.dose_g
      : initialPreset.defaultDose;
  const baseWater =
    recipe.water_ml && recipe.water_ml > 0
      ? recipe.water_ml
      : Math.round(baseDose * initialPreset.defaultRatio);
  const baseRatio = Number((baseWater / baseDose).toFixed(1));

  const [presetId, setPresetId] = useState<CalculatorPresetId>(
    initialPreset.id
  );
  const [doseG, setDoseG] = useState<number>(baseDose);
  const [ratio, setRatio] = useState<number>(baseRatio);
  const [icePct, setIcePct] = useState<number>(40);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const lastChimedStepRef = useRef<number>(-1);

  const activePreset =
    CALCULATOR_PRESETS.find((p) => p.id === presetId) ?? CALCULATOR_PRESETS[0];
  const totalSec =
    presetId === initialPreset.id && recipe.total_time_sec
      ? recipe.total_time_sec
      : activePreset.totalSec;

  const targetTotalMl = Math.round(doseG * ratio);
  const iceGrams = activePreset.isIced
    ? Math.round((targetTotalMl * icePct) / 100)
    : 0;
  const hotWaterMl = Math.max(10, targetTotalMl - iceGrams);
  const waterScale = baseWater > 0 ? hotWaterMl / baseWater : 1;

  const scaledSteps = useMemo<BrewStep[]>(() => {
    if (
      presetId === initialPreset.id &&
      recipe.steps &&
      recipe.steps.length > 0
    ) {
      return recipe.steps.map((s) => ({
        ...s,
        pour_ml: Math.round(s.pour_ml * waterScale),
      }));
    }
    return buildDefaultSteps(activePreset, doseG, hotWaterMl, totalSec, isEn);
  }, [
    activePreset,
    doseG,
    hotWaterMl,
    initialPreset.id,
    isEn,
    presetId,
    recipe.steps,
    totalSec,
    waterScale,
  ]);

  const activeStepIndex = useMemo(() => {
    let idx = 0;
    for (let i = 0; i < scaledSteps.length; i++) {
      if (elapsedSec >= scaledSteps[i].at_sec) idx = i;
    }
    return idx;
  }, [elapsedSec, scaledSteps]);

  useEffect(() => {
    if (!open || !isRunning) return;
    const timer = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isRunning, open]);

  // Trigger audio chime on step transitions
  useEffect(() => {
    if (!isRunning || !soundOn) return;
    if (activeStepIndex !== lastChimedStepRef.current) {
      lastChimedStepRef.current = activeStepIndex;
      playStepChime();
    }
  }, [activeStepIndex, isRunning, soundOn]);

  if (!open) return null;

  const progressPct = Math.min(100, Math.round((elapsedSec / totalSec) * 100));
  const currentStep = scaledSteps[activeStepIndex];
  const nextStep = scaledSteps[activeStepIndex + 1];

  function handleSelectPreset(next: CalculatorPreset) {
    setPresetId(next.id);
    setDoseG(next.defaultDose);
    setRatio(next.defaultRatio);
    if (next.iceFraction) {
      setIcePct(Math.round(next.iceFraction * 100));
    }
    setIsRunning(false);
    setElapsedSec(0);
    lastChimedStepRef.current = -1;
  }

  function handleTargetYieldChange(nextMl: number) {
    const safeMl = Math.max(20, Math.min(1500, nextMl));
    if (ratio > 0) {
      const nextDose = Math.max(
        6,
        Math.min(120, Math.round((safeMl / ratio) * 2) / 2)
      );
      setDoseG(nextDose);
    }
  }

  function handleReset() {
    setIsRunning(false);
    setElapsedSec(0);
    lastChimedStepRef.current = -1;
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-3 sm:p-4 backdrop-blur-xs overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="my-auto w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-3xl border border-border-subtle bg-surface shadow-2xl">
        {/* Top Bar */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 bg-gradient-to-r from-[#3a2216] to-[#68371c] p-5 text-amber-50">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-200">
              <Timer className="h-3 w-3" />
              {getBrewMethodLabel(activePreset.method, locale)}{" "}
              {pick("추출 비율 계산기 & 타이머", "Ratio Calculator & Timer")}
            </span>
            <h2 className="mt-1 truncate text-base font-bold">{title}</h2>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSoundOn((v) => !v)}
              title={
                soundOn
                  ? pick("단계 알림음 끄기", "Mute step chime")
                  : pick("단계 알림음 켜기", "Enable step chime")
              }
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-amber-100 hover:bg-white/25"
            >
              {soundOn ? (
                <Bell className="h-4 w-4" />
              ) : (
                <BellOff className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={pick("계산기 닫기", "Close calculator")}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-amber-100 hover:bg-white/25"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-5">
          {/* Method Preset Pills */}
          <div className="flex flex-wrap gap-1.5">
            {CALCULATOR_PRESETS.map((preset) => {
              const selected = preset.id === presetId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold transition ${
                    selected
                      ? "border-espresso bg-espresso text-amber-50 shadow-xs"
                      : "border-border-subtle bg-background text-[#5f5248] hover:bg-surface-muted hover:text-espresso"
                  }`}
                >
                  {preset.isIced && <Snowflake className="h-3 w-3 text-sky-400" />}
                  <span>{isEn ? preset.labelEn : preset.labelKo}</span>
                </button>
              );
            })}
          </div>

          {/* Interactive Ratio Calculator */}
          <div className="rounded-2xl border border-border-subtle bg-background p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-espresso">
              <span className="inline-flex items-center gap-1.5">
                <Scale className="h-3.5 w-3.5 text-caramel" />
                {pick("원두 ↔ 물 비율 계산기", "Coffee-to-Water Calculator")}
              </span>
              <span className="rounded-full bg-caramel/12 px-2.5 py-0.5 text-[11px] font-extrabold text-caramel">
                1 : {ratio.toFixed(1)} · {targetTotalMl}ml
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Coffee Dose */}
              <div className="space-y-1 text-[11px] font-medium text-[#6e6056]">
                <span>{pick("원두량 (g)", "Coffee Dose (g)")}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDoseG((d) => Math.max(6, Number((d - 1).toFixed(1))))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-surface font-bold text-espresso hover:bg-surface-muted"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min={6}
                    max={120}
                    step={0.5}
                    value={doseG}
                    onChange={(e) =>
                      setDoseG(
                        Math.max(6, Math.min(120, Number(e.target.value) || 15))
                      )
                    }
                    className="w-full rounded-lg border border-border-subtle bg-surface px-2 py-1.5 text-center text-xs font-bold text-espresso outline-none focus:border-caramel"
                  />
                  <button
                    type="button"
                    onClick={() => setDoseG((d) => Math.min(120, Number((d + 1).toFixed(1))))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-surface font-bold text-espresso hover:bg-surface-muted"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Target Yield (Two-way sync) */}
              <div className="space-y-1 text-[11px] font-medium text-[#6e6056]">
                <span>
                  {activePreset.id === "espresso"
                    ? pick("목표 추출량 (g/ml)", "Target Yield (g)")
                    : pick("목표 완성량 (ml)", "Target Total (ml)")}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleTargetYieldChange(
                        targetTotalMl - (activePreset.id === "espresso" ? 4 : 20)
                      )
                    }
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-surface font-bold text-espresso hover:bg-surface-muted"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min={20}
                    max={1500}
                    step={activePreset.id === "espresso" ? 2 : 10}
                    value={targetTotalMl}
                    onChange={(e) =>
                      handleTargetYieldChange(Number(e.target.value) || 240)
                    }
                    className="w-full rounded-lg border border-border-subtle bg-surface px-2 py-1.5 text-center text-xs font-bold text-espresso outline-none focus:border-caramel"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleTargetYieldChange(
                        targetTotalMl + (activePreset.id === "espresso" ? 4 : 20)
                      )
                    }
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-surface font-bold text-espresso hover:bg-surface-muted"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* Ratio Slider + Quick Presets */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-[#6e6056]">
                <span className="font-semibold">
                  {pick("추출 비율 조절", "Brew Ratio")} (1 : {ratio.toFixed(1)})
                </span>
                <div className="flex items-center gap-1">
                  {activePreset.quickRatios.map((presetRatio) => (
                    <button
                      key={presetRatio}
                      type="button"
                      onClick={() => setRatio(presetRatio)}
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                        Math.abs(ratio - presetRatio) < 0.08
                          ? "bg-espresso text-amber-50"
                          : "border border-border-subtle bg-surface text-espresso hover:bg-surface-muted"
                      }`}
                    >
                      1:{presetRatio}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="range"
                min={activePreset.minRatio}
                max={activePreset.maxRatio}
                step={activePreset.ratioStep}
                value={Math.min(
                  activePreset.maxRatio,
                  Math.max(activePreset.minRatio, ratio)
                )}
                onChange={(e) => setRatio(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer accent-caramel"
              />
            </div>

            {/* Iced Drip Water / Ice Split Breakdown */}
            {activePreset.isIced && (
              <div className="rounded-xl border border-sky-500/25 bg-sky-500/10 p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-sky-900 dark:text-sky-200">
                  <span className="inline-flex items-center gap-1.5">
                    <Snowflake className="h-3.5 w-3.5 text-sky-500" />
                    {pick("아이스 드립 급랭 분할", "Iced Pour-Over Split")}
                  </span>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-caramel">
                      <Droplets className="h-3 w-3" />
                      {pick("뜨거운 물", "Hot")} {hotWaterMl}ml
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-sky-700 dark:text-sky-300">
                      <Snowflake className="h-3 w-3" />
                      {pick("얼음", "Ice")} {iceGrams}g ({icePct}%)
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-[#5f5248]">
                  <span>{pick("얼음 비율", "Ice %")}</span>
                  <input
                    type="range"
                    min={25}
                    max={50}
                    step={5}
                    value={icePct}
                    onChange={(e) => setIcePct(Number(e.target.value))}
                    className="h-1.5 flex-1 cursor-pointer accent-sky-500"
                  />
                  <span className="font-bold tabular-nums">{icePct}%</span>
                </div>
              </div>
            )}

            {/* Recommended Extraction Guide */}
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-surface p-2.5 text-[11px] border border-border-subtle">
              <div className="flex items-center gap-1.5 min-w-0">
                <Flame className="h-3.5 w-3.5 shrink-0 text-caramel" />
                <span className="text-[#7c6d63]">{pick("권장 온도", "Temp")}:</span>
                <span className="truncate font-bold text-espresso">
                  {recipe.water_temp_c && presetId === initialPreset.id
                    ? `${recipe.water_temp_c}°C`
                    : isEn
                      ? activePreset.tempEn
                      : activePreset.tempKo}
                </span>
              </div>
              <div className="flex items-center gap-1.5 min-w-0">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-origin" />
                <span className="text-[#7c6d63]">{pick("분쇄도", "Grind")}:</span>
                <span className="truncate font-bold text-espresso">
                  {recipe.grind_size && presetId === initialPreset.id
                    ? recipe.grind_size
                    : isEn
                      ? activePreset.grindEn
                      : activePreset.grindKo}
                </span>
              </div>
            </div>
          </div>

          {/* Big Stopwatch Display */}
          {activePreset.id === "cold_brew" ? (
            <div className="rounded-2xl border border-border-subtle bg-background p-4 text-center space-y-1">
              <p className="text-xs font-bold text-espresso">
                {pick(
                  `원두 ${doseG}g + 찬물 ${targetTotalMl}ml → 냉장 10~14시간 침출`,
                  `${doseG}g coffee + ${targetTotalMl}ml cold water → steep 10–14h in fridge`
                )}
              </p>
              <p className="text-[11px] text-[#7c6d63]">
                {pick(
                  "추출 후 원액과 물·우유를 1:1~1:2로 희석해서 즐겨보세요.",
                  "Dilute the concentrate 1:1 to 1:2 with water or milk over ice."
                )}
              </p>
            </div>
          ) : (
            <>
              <div className="text-center space-y-2">
                <div className="font-mono text-5xl font-extrabold tracking-tight text-espresso">
                  {formatSeconds(elapsedSec)}
                </div>
                <div className="flex items-center justify-center gap-3 text-xs text-[#7c6d63]">
                  <span>
                    {pick("목표", "Target")} {formatSeconds(totalSec)}
                  </span>
                  {currentStep && (
                    <span className="font-semibold text-caramel">
                      {pick("현재 푸어 목표", "Current Pour")}{" "}
                      {currentStep.pour_ml}ml
                    </span>
                  )}
                </div>

                {/* Progress Bar */}
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-caramel to-amber-500 transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                {nextStep && isRunning && (
                  <p className="text-[11px] font-medium text-origin">
                    {pick("다음 단계", "Next")} ({formatSeconds(nextStep.at_sec)}):{" "}
                    {nextStep.note} → {nextStep.pour_ml}ml
                  </p>
                )}
              </div>

              {/* Controls */}
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsRunning((v) => !v)}
                  className="inline-flex items-center gap-2 rounded-full bg-espresso px-7 py-2.5 text-sm font-bold text-amber-50 shadow-sm transition hover:bg-espresso/90"
                >
                  {isRunning ? (
                    <>
                      <Pause className="h-4 w-4" />
                      {pick("일시정지", "Pause")}
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      {elapsedSec > 0
                        ? pick("계속 추출", "Resume")
                        : pick("추출 시작", "Start Brew")}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-background px-4 py-2.5 text-xs font-semibold text-espresso hover:bg-surface-muted"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {pick("초기화", "Reset")}
                </button>
              </div>

              {/* Scaled Step Checklist */}
              <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                {scaledSteps.map((step, idx) => {
                  const isCurrent = idx === activeStepIndex && elapsedSec > 0;
                  const isDone = idx < activeStepIndex && elapsedSec > 0;
                  return (
                    <div
                      key={`${step.at_sec}-${idx}`}
                      className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs transition ${
                        isCurrent
                          ? "border border-caramel bg-caramel/10 font-bold text-espresso"
                          : isDone
                            ? "bg-emerald-50 text-emerald-900 line-through opacity-75"
                            : "bg-background text-[#5f5248]"
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-caramel">
                          {formatSeconds(step.at_sec)}
                        </span>
                        <span>{step.note}</span>
                      </span>
                      <span className="font-mono font-bold text-espresso">
                        {step.pour_ml}ml
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
