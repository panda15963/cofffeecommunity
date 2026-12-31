"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  BellOff,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Scale,
  Timer,
  X,
} from "lucide-react";
import { formatSeconds } from "@/lib/domain/constants";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { getBrewMethodLabel } from "@/lib/i18n/translations";
import type { BrewMethod, BrewRecipe, BrewStep } from "@/lib/domain/types";

interface BrewTimerModalProps {
  open: boolean;
  title: string;
  brewMethod: BrewMethod;
  recipe: BrewRecipe;
  onClose: () => void;
}

function buildDefaultSteps(
  doseG: number,
  waterMl: number,
  totalSec: number,
  isEn: boolean
): BrewStep[] {
  const bloom = Math.round(doseG * 2.4);
  const pour1 = Math.round(waterMl * 0.58);
  const pour2 = Math.round(waterMl * 0.85);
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
      at_sec: Math.max(115, totalSec - 30),
      pour_ml: waterMl,
      note: isEn ? "Final Pour & Drawdown" : "마무리 푸어 & 드로우다운",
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
  const baseDose = recipe.dose_g && recipe.dose_g > 0 ? recipe.dose_g : 15;
  const baseWater =
    recipe.water_ml && recipe.water_ml > 0 ? recipe.water_ml : baseDose * 16;
  const baseRatio = Number((baseWater / baseDose).toFixed(1));
  const totalSec = recipe.total_time_sec ?? 150;

  const [doseG, setDoseG] = useState<number>(baseDose);
  const [ratio, setRatio] = useState<number>(baseRatio);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const lastChimedStepRef = useRef<number>(-1);

  const targetWaterMl = Math.round(doseG * ratio);
  const waterScale = baseWater > 0 ? targetWaterMl / baseWater : 1;

  const scaledSteps = useMemo<BrewStep[]>(() => {
    if (recipe.steps && recipe.steps.length > 0) {
      return recipe.steps.map((s) => ({
        ...s,
        pour_ml: Math.round(s.pour_ml * waterScale),
      }));
    }
    return buildDefaultSteps(doseG, targetWaterMl, totalSec, isEn);
  }, [doseG, isEn, recipe.steps, targetWaterMl, totalSec, waterScale]);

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

  function handleReset() {
    setIsRunning(false);
    setElapsedSec(0);
    lastChimedStepRef.current = -1;
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-border-subtle bg-surface shadow-2xl">
        {/* Top Bar */}
        <div className="flex items-start justify-between gap-3 bg-gradient-to-r from-[#3a2216] to-[#68371c] p-5 text-amber-50">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-200">
              <Timer className="h-3 w-3" />
              {getBrewMethodLabel(brewMethod, locale)}{" "}
              {pick("브루잉 타이머", "Brewing Timer")}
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
              aria-label="타이머 닫기"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-amber-100 hover:bg-white/25"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-5">
          {/* Interactive Ratio Calculator */}
          <div className="rounded-2xl border border-border-subtle bg-background p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold text-espresso">
              <span className="inline-flex items-center gap-1.5">
                <Scale className="h-3.5 w-3.5 text-caramel" />
                {pick("원두 · 물 비율 자동 계산기", "Coffee-to-Water Ratio Calculator")}
              </span>
              <span className="text-caramel">
                1 : {ratio.toFixed(1)} → {pick("총 물", "Total")} {targetWaterMl}ml
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-[11px] font-medium text-[#6e6056]">
                <span>{pick("원두량 (g)", "Coffee Dose (g)")}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDoseG((d) => Math.max(8, d - 1))}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-border-subtle bg-surface font-bold text-espresso hover:bg-surface-muted"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min={8}
                    max={60}
                    step={0.5}
                    value={doseG}
                    onChange={(e) =>
                      setDoseG(Math.max(8, Number(e.target.value) || 15))
                    }
                    className="w-full rounded-lg border border-border-subtle bg-surface px-2 py-1 text-center text-xs font-bold text-espresso outline-none focus:border-caramel"
                  />
                  <button
                    type="button"
                    onClick={() => setDoseG((d) => Math.min(60, d + 1))}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-border-subtle bg-surface font-bold text-espresso hover:bg-surface-muted"
                  >
                    +
                  </button>
                </div>
              </label>

              <label className="space-y-1 text-[11px] font-medium text-[#6e6056]">
                <span>{pick("추출 비율 (1 : N)", "Brew Ratio (1 : N)")}</span>
                <div className="flex items-center gap-1.5">
                  {[15, 16, 17].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRatio(preset)}
                      className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
                        Math.abs(ratio - preset) < 0.25
                          ? "bg-espresso text-amber-50"
                          : "border border-border-subtle bg-surface text-espresso hover:bg-surface-muted"
                      }`}
                    >
                      1:{preset}
                    </button>
                  ))}
                </div>
              </label>
            </div>
          </div>

          {/* Big Stopwatch Display */}
          <div className="text-center space-y-2">
            <div className="font-mono text-5xl font-extrabold tracking-tight text-espresso">
              {formatSeconds(elapsedSec)}
            </div>
            <div className="flex items-center justify-center gap-3 text-xs text-[#7c6d63]">
              <span>
                {pick("목표", "Target")} {formatSeconds(totalSec)}
              </span>
              {recipe.water_temp_c && (
                <span className="inline-flex items-center gap-1">
                  <Flame className="h-3.5 w-3.5 text-caramel" />
                  {recipe.water_temp_c}°C
                </span>
              )}
              {currentStep && (
                <span className="font-semibold text-caramel">
                  {pick("현재 목표", "Current")} {currentStep.pour_ml}ml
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
        </div>
      </div>
    </div>
  );
}
