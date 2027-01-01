"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  Globe2,
  Package,
  Pencil,
  Plus,
  Scale,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  createBeanLogAction,
  deleteBeanLogAction,
  updateBeanInventoryAction,
  updateBeanLogAction,
} from "@/app/actions/beans";
import { useLoginModal } from "@/components/auth/LoginModalContext";
import { TasteMatcherQuiz } from "@/components/beans/TasteMatcherQuiz";
import { BrewTimerModal } from "@/components/homecafe/BrewTimerModal";
import { CountryFlag } from "@/components/ui/CountryFlag";
import { ImageUploader } from "@/components/ui/ImageUploader";
import { ReportButton } from "@/components/ui/ReportButton";
import { UserAvatar } from "@/components/ui/UserAvatar";
import {
  BEAN_INVENTORY_LABELS,
  BREW_METHOD_LABELS,
  POPULAR_FLAVOR_NOTES,
  PROCESS_METHOD_LABELS,
  ROAST_LEVEL_LABELS,
} from "@/lib/domain/constants";
import { useLocale } from "@/lib/i18n/LocaleContext";
import {
  getBrewMethodLabel,
  getDegassingBadgeText,
  getInventoryLabel,
  getProcessLabel,
  getRoastLabel,
  localizeSampleBeanLog,
  translateFlavorNote,
} from "@/lib/i18n/translations";
import { createBeanLogSchema } from "@/lib/domain/schemas";
import type {
  BeanInventoryStatus,
  BeanLog,
  BrewMethod,
  CoffeeOrigin,
  ProcessMethod,
  RoastLevel,
} from "@/lib/domain/types";

interface BeanLogWorkbenchProps {
  initialLogs: BeanLog[];
  origins: CoffeeOrigin[];
  isDemoMode: boolean;
  todayIso: string;
  prefill?: {
    originId?: string;
    countryCode?: string;
    farmName?: string;
    variety?: string;
  };
}

export function BeanLogWorkbench({
  initialLogs,
  origins,
  isDemoMode,
  todayIso,
  prefill,
}: BeanLogWorkbenchProps) {
  const { user, openLoginModal } = useLoginModal();
  const { locale, pick } = useLocale();
  const [logs, setLogs] = useState<BeanLog[]>(initialLogs);
  const [query, setQuery] = useState("");
  const [processFilter, setProcessFilter] = useState<"all" | ProcessMethod>(
    "all"
  );
  const [inventoryFilter, setInventoryFilter] = useState<
    "all" | BeanInventoryStatus
  >("all");

  // Resolve initial prefill from Bean/Farm Map ("이 농장 원두 기록하기")
  const prefilledOriginId = useMemo(() => {
    if (prefill?.originId) {
      const exact = origins.find((o) => o.id === prefill.originId);
      if (exact) return exact.id;
    }
    if (prefill?.countryCode) {
      const byCountry = origins.find(
        (o) =>
          o.country_code.toUpperCase() === prefill.countryCode?.toUpperCase()
      );
      if (byCountry) return byCountry.id;
    }
    return origins[0]?.id ?? "";
  }, [origins, prefill]);

  const hasPrefill = Boolean(
    prefill?.originId || prefill?.farmName || prefill?.countryCode
  );

  const [showForm, setShowForm] = useState(hasPrefill);
  const [showCalculator, setShowCalculator] = useState(false);
  const [editingLogId, setEditingLogId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Form state
  const [beanName, setBeanName] = useState(prefill?.farmName ?? "");
  const [roasterName, setRoasterName] = useState("");
  const [originId, setOriginId] = useState(prefilledOriginId);
  const [process, setProcess] = useState<ProcessMethod>("washed");
  const [roastLevel, setRoastLevel] = useState<RoastLevel>("light");
  const [brewMethod, setBrewMethod] = useState<BrewMethod>("pour_over");
  const [variety, setVariety] = useState(prefill?.variety ?? "");
  const [roastedAt, setRoastedAt] = useState("");
  const [inventoryStatus, setInventoryStatus] =
    useState<BeanInventoryStatus>("peak");
  const [remainingGrams, setRemainingGrams] = useState("200");
  const [selectedFlavors, setSelectedFlavors] = useState<string[]>([
    "자스민",
    "복숭아",
  ]);
  const [acidity, setAcidity] = useState(4);
  const [sweetness, setSweetness] = useState(4);
  const [body, setBody] = useState(3);
  const [balance, setBalance] = useState(4);
  const [rating, setRating] = useState(4.5);
  const [memo, setMemo] = useState("");
  const [beanPhotos, setBeanPhotos] = useState<string[]>([]);

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((log) => {
      const matchesProcess =
        processFilter === "all" || log.process === processFilter;
      const logStatus = log.inventory_status ?? "peak";
      const matchesInventory =
        inventoryFilter === "all" || logStatus === inventoryFilter;
      const matchesQuery =
        !q ||
        log.bean_name.toLowerCase().includes(q) ||
        log.roaster_name.toLowerCase().includes(q) ||
        log.origin_country_ko.toLowerCase().includes(q) ||
        log.origin_region_ko.toLowerCase().includes(q) ||
        log.flavor_notes.some((f) => f.toLowerCase().includes(q));
      return matchesProcess && matchesInventory && matchesQuery;
    });
  }, [inventoryFilter, logs, processFilter, query]);

  function toggleFlavor(flavor: string) {
    setSelectedFlavors((prev) =>
      prev.includes(flavor)
        ? prev.filter((item) => item !== flavor)
        : prev.length < 6
          ? [...prev, flavor]
          : prev
    );
  }

  function resetForm() {
    setEditingLogId(null);
    setBeanName("");
    setRoasterName("");
    setOriginId(prefilledOriginId);
    setProcess("washed");
    setRoastLevel("light");
    setBrewMethod("pour_over");
    setVariety("");
    setRoastedAt("");
    setInventoryStatus("peak");
    setRemainingGrams("200");
    setSelectedFlavors(["자스민", "복숭아"]);
    setAcidity(4);
    setSweetness(4);
    setBody(3);
    setBalance(4);
    setRating(4.5);
    setMemo("");
    setBeanPhotos([]);
    setFormError(null);
  }

  function handleStartEdit(log: BeanLog) {
    setEditingLogId(log.id);
    setBeanName(log.bean_name);
    setRoasterName(log.roaster_name);
    setOriginId(log.origin_id);
    setProcess(log.process);
    setRoastLevel(log.roast_level);
    setBrewMethod(log.brew_method);
    setVariety(log.variety ?? "");
    setRoastedAt(log.roasted_at ?? "");
    setInventoryStatus(log.inventory_status ?? "peak");
    setRemainingGrams(
      typeof log.remaining_grams === "number" ? String(log.remaining_grams) : ""
    );
    setSelectedFlavors(log.flavor_notes ?? []);
    setAcidity(log.acidity);
    setSweetness(log.sweetness);
    setBody(log.body);
    setBalance(log.balance);
    setRating(log.rating);
    setMemo(log.memo ?? "");
    setBeanPhotos(log.photo_url ? [log.photo_url] : []);
    setFormError(null);
    setSaveNotice(null);
    setShowForm(true);
    document
      .getElementById("new-log")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaveNotice(null);

    const existing = editingLogId
      ? logs.find((item) => item.id === editingLogId)
      : undefined;
    const tastedAt = existing?.tasted_at ?? new Date().toISOString().slice(0, 10);
    const parsed = createBeanLogSchema.safeParse({
      origin_id: originId,
      bean_name: beanName,
      roaster_name: roasterName,
      process,
      roast_level: roastLevel,
      variety: variety || null,
      flavor_notes: selectedFlavors,
      acidity,
      sweetness,
      body,
      balance,
      rating,
      brew_method: brewMethod,
      memo,
      photo_url: beanPhotos[0] ?? null,
      is_public: true,
      tasted_at: tastedAt,
      roasted_at: roastedAt || null,
      inventory_status: inventoryStatus,
      remaining_grams: remainingGrams ? Number(remainingGrams) : null,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "입력값을 확인해 주세요.");
      return;
    }

    const origin = origins.find((o) => o.id === originId);
    setSubmitting(true);
    const res = editingLogId
      ? await updateBeanLogAction(editingLogId, {
          ...parsed.data,
          origin_country_code: origin?.country_code,
          origin_region_name: origin?.region_name,
        })
      : await createBeanLogAction({
          ...parsed.data,
          origin_country_code: origin?.country_code,
          origin_region_name: origin?.region_name,
        });
    setSubmitting(false);

    if (res.requiresAuth) {
      openLoginModal();
      return;
    }

    if (!res.ok) {
      setFormError(
        res.error ??
          (editingLogId
            ? "원두 기록 수정에 실패했습니다."
            : "원두 기록 저장에 실패했습니다.")
      );
      return;
    }

    if (editingLogId) {
      setLogs((prev) =>
        prev.map((item) =>
          item.id === editingLogId
            ? (res.data ?? {
                ...item,
                origin_id: originId,
                origin_country_code:
                  origin?.country_code ?? item.origin_country_code,
                origin_country_ko:
                  origin?.country_name_ko ?? item.origin_country_ko,
                origin_region_ko:
                  origin?.region_name_ko ?? item.origin_region_ko,
                bean_name: parsed.data.bean_name,
                roaster_name: parsed.data.roaster_name,
                process: parsed.data.process,
                roast_level: parsed.data.roast_level,
                variety: parsed.data.variety ?? null,
                flavor_notes: parsed.data.flavor_notes,
                acidity: parsed.data.acidity,
                sweetness: parsed.data.sweetness,
                body: parsed.data.body,
                balance: parsed.data.balance,
                rating: parsed.data.rating,
                brew_method: parsed.data.brew_method,
                memo: parsed.data.memo,
                photo_url: parsed.data.photo_url ?? null,
                roasted_at: parsed.data.roasted_at ?? null,
                inventory_status: parsed.data.inventory_status ?? "peak",
                remaining_grams: parsed.data.remaining_grams ?? null,
              })
            : item
        )
      );
      resetForm();
      setShowForm(false);
      setSaveNotice(
        pick("원두 테이스팅 노트가 수정되었습니다.", "Bean log updated.")
      );
      return;
    }

    const newEntry: BeanLog = res.data ?? {
      id: `local-${logs.length + 1}`,
      user_id: "demo-user",
      author_name: "내 기록",
      origin_id: originId,
      origin_country_code: origin?.country_code ?? "ET",
      origin_country_ko: origin?.country_name_ko ?? "에티오피아",
      origin_region_ko: origin?.region_name_ko ?? "",
      roastery_cafe_id: null,
      bean_name: parsed.data.bean_name,
      roaster_name: parsed.data.roaster_name,
      process: parsed.data.process,
      roast_level: parsed.data.roast_level,
      variety: parsed.data.variety ?? null,
      flavor_notes: parsed.data.flavor_notes,
      acidity: parsed.data.acidity,
      sweetness: parsed.data.sweetness,
      body: parsed.data.body,
      balance: parsed.data.balance,
      rating: parsed.data.rating,
      brew_method: parsed.data.brew_method,
      memo: parsed.data.memo,
      photo_url: parsed.data.photo_url ?? null,
      is_public: true,
      tasted_at: tastedAt,
      roasted_at: parsed.data.roasted_at ?? null,
      inventory_status: parsed.data.inventory_status ?? "peak",
      remaining_grams: parsed.data.remaining_grams ?? null,
    };

    setLogs((prev) => [newEntry, ...prev]);
    resetForm();
    setShowForm(false);
    setSaveNotice(
      res.demoOnly
        ? "프리뷰 화면에 추가되었습니다."
        : "Supabase에 원두 기록이 저장되었으며 전 세계 원두 지도에 반영되었습니다!"
    );
  }

  async function handleUpdateInventory(
    log: BeanLog,
    nextStatus: BeanInventoryStatus,
    nextGrams?: number | null
  ) {
    const grams = nextGrams !== undefined ? nextGrams : log.remaining_grams ?? null;
    setLogs((prev) =>
      prev.map((item) =>
        item.id === log.id
          ? { ...item, inventory_status: nextStatus, remaining_grams: grams }
          : item
      )
    );
    const res = await updateBeanInventoryAction(log.id, {
      inventory_status: nextStatus,
      remaining_grams: grams,
    });
    if (res.requiresAuth) openLoginModal();
  }

  async function handleDelete(id: string) {
    const res = await deleteBeanLogAction(id);
    if (res.requiresAuth) {
      openLoginModal();
      return;
    }
    if (res.ok) {
      setLogs((prev) => prev.filter((item) => item.id !== id));
    }
  }

  return (
    <div className="w-full px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-espresso">
            {pick("원두 테이스팅 노트", "Bean Tasting Logs")}
          </h1>
          <p className="mt-1 text-xs text-[#7c6d63]">
            {pick(
              "마신 원두의 산지·가공방식·로스팅일을 기록하면 전 세계 원두 지도에 자동으로 쌓입니다.",
              "Log your beans with origin, process, and roast date to build your global coffee atlas."
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCalculator(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-caramel/35 bg-caramel/10 px-4 py-2 text-xs font-semibold text-caramel transition hover:bg-caramel/20"
          >
            <Scale className="h-4 w-4" />
            {pick("추출 비율 계산기", "Ratio Calculator")}
          </button>
          <Link
            href="/bean-map"
            className="inline-flex items-center gap-1.5 rounded-full border border-origin/30 bg-origin/10 px-4 py-2 text-xs font-semibold text-origin transition hover:bg-origin/20"
          >
            <Globe2 className="h-4 w-4" />
            {pick("원두 지도 보기", "Open Bean Map")}
          </Link>
          <button
            id="new-log"
            type="button"
            onClick={() => {
              if (showForm) {
                resetForm();
                setShowForm(false);
              } else {
                resetForm();
                setShowForm(true);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-caramel px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#9c4c13]"
          >
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showForm
              ? pick("작성 닫기", "Close")
              : pick("새 원두 기록", "Log New Bean")}
          </button>
        </div>
      </div>

      {/* Interactive 3-Step Taste Matcher Quiz */}
      <TasteMatcherQuiz
        origins={origins.map((o) => ({
          id: o.id,
          country_code: o.country_code,
          country_name: o.country_name,
          country_name_ko: o.country_name_ko,
          region_name: o.region_name,
          region_name_ko: o.region_name_ko,
          notes: o.characteristic_notes,
        }))}
        compact
        onSelectOriginForLog={(selectedOriginId, _countryCode, farmName, matchedVariety) => {
          resetForm();
          setOriginId(selectedOriginId);
          if (farmName) setBeanName(farmName);
          if (matchedVariety) setVariety(matchedVariety);
          setShowForm(true);
          document
            .getElementById("new-log")
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
      />

      {saveNotice && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
          <span>{saveNotice}</span>
        </div>
      )}

      {/* Create / Edit Bean Log Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-border-subtle bg-surface p-6 shadow-sm space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-espresso">
              {editingLogId
                ? pick("원두 테이스팅 노트 수정", "Edit Bean Tasting Note")
                : pick("새 원두 테이스팅 노트 작성", "New Bean Tasting Note")}
            </h2>
            {isDemoMode && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-medium text-amber-900">
                프리뷰 저장 (새로고침 전까지 유지)
              </span>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5f5248]">
                {pick("원두 이름 *", "Bean Name *")}
              </label>
              <input
                type="text"
                required
                value={beanName}
                onChange={(e) => setBeanName(e.target.value)}
                placeholder={pick(
                  "예: Gedeb Worka Sakaro Washed",
                  "e.g. Gedeb Worka Sakaro Washed"
                )}
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 text-sm outline-none focus:border-caramel"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5f5248]">
                {pick("로스터리 *", "Roastery *")}
              </label>
              <input
                type="text"
                required
                value={roasterName}
                onChange={(e) => setRoasterName(e.target.value)}
                placeholder={pick("예: La Cabra / 프릳츠", "e.g. La Cabra / Fritz")}
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 text-sm outline-none focus:border-caramel"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5f5248]">
                {pick(
                  "원두 산지 (전 세계 원두 지도 연동) *",
                  "Origin (Linked to Global Bean Map) *"
                )}
              </label>
              <select
                value={originId}
                onChange={(e) => setOriginId(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 text-sm outline-none focus:border-caramel"
              >
                {origins.map((origin) => (
                  <option key={origin.id} value={origin.id}>
                    {locale === "en"
                      ? `${origin.country_name} · ${origin.region_name}`
                      : `${origin.country_name_ko} · ${origin.region_name_ko} (${origin.region_name})`}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5f5248]">
                {pick("가공 방식", "Process")}
              </label>
              <select
                value={process}
                onChange={(e) => setProcess(e.target.value as ProcessMethod)}
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 text-sm outline-none focus:border-caramel"
              >
                {(Object.keys(PROCESS_METHOD_LABELS) as ProcessMethod[]).map(
                  (val) => (
                    <option key={val} value={val}>
                      {getProcessLabel(val, locale)}
                    </option>
                  )
                )}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5f5248]">
                {pick("배전도", "Roast Level")}
              </label>
              <select
                value={roastLevel}
                onChange={(e) => setRoastLevel(e.target.value as RoastLevel)}
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 text-sm outline-none focus:border-caramel"
              >
                {(Object.keys(ROAST_LEVEL_LABELS) as RoastLevel[]).map(
                  (val) => (
                    <option key={val} value={val}>
                      {getRoastLabel(val, locale)}
                    </option>
                  )
                )}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5f5248]">
                {pick("추출 방식 / 품종", "Brew Method / Variety")}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={brewMethod}
                  onChange={(e) => setBrewMethod(e.target.value as BrewMethod)}
                  className="rounded-xl border border-border-subtle bg-background px-2.5 py-2 text-xs outline-none focus:border-caramel"
                >
                  {(Object.keys(BREW_METHOD_LABELS) as BrewMethod[]).map(
                    (val) => (
                      <option key={val} value={val}>
                        {getBrewMethodLabel(val, locale)}
                      </option>
                    )
                  )}
                </select>
                <input
                  type="text"
                  value={variety}
                  onChange={(e) => setVariety(e.target.value)}
                  placeholder={pick("품종 (Geisha 등)", "Variety (Geisha...)")}
                  className="rounded-xl border border-border-subtle bg-background px-2.5 py-2 text-xs outline-none focus:border-caramel"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5f5248]">
                {pick(
                  "로스팅 날짜 (디개싱 자동 계산)",
                  "Roast Date (Auto Degassing)"
                )}
              </label>
              <input
                type="date"
                value={roastedAt}
                onChange={(e) => setRoastedAt(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 text-sm outline-none focus:border-caramel"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5f5248]">
                {pick("보관함 상태", "Inventory Status")}
              </label>
              <select
                value={inventoryStatus}
                onChange={(e) =>
                  setInventoryStatus(e.target.value as BeanInventoryStatus)
                }
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 text-sm outline-none focus:border-caramel"
              >
                {(
                  Object.keys(BEAN_INVENTORY_LABELS) as BeanInventoryStatus[]
                ).map((val) => (
                  <option key={val} value={val}>
                    {getInventoryLabel(val, locale)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5f5248]">
                {pick("보유 / 남은 용량 (g)", "Remaining Weight (g)")}
              </label>
              <input
                type="number"
                min={0}
                max={5000}
                value={remainingGrams}
                onChange={(e) => setRemainingGrams(e.target.value)}
                placeholder={pick("예: 200", "e.g. 200")}
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 text-sm outline-none focus:border-caramel"
              />
            </div>
          </div>

          {/* Flavor Note Picker */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#5f5248]">
              {pick("향미 노트 선택 (최대 6개)", "Flavor Notes (up to 6)")}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {POPULAR_FLAVOR_NOTES.map((flavor) => {
                const active = selectedFlavors.includes(flavor);
                return (
                  <button
                    key={flavor}
                    type="button"
                    onClick={() => toggleFlavor(flavor)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      active
                        ? "bg-origin text-white"
                        : "border border-border-subtle bg-background text-[#5f5248] hover:bg-surface-muted"
                    }`}
                  >
                    #{translateFlavorNote(flavor, locale)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Taste Sliders */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: pick("산미", "Acidity"), value: acidity, setter: setAcidity },
              { label: pick("단맛", "Sweetness"), value: sweetness, setter: setSweetness },
              { label: pick("바디감", "Body"), value: body, setter: setBody },
              { label: pick("밸런스", "Balance"), value: balance, setter: setBalance },
            ].map((axis) => (
              <div key={axis.label} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold text-[#5f5248]">
                  <span>{axis.label}</span>
                  <span className="text-caramel">{axis.value} / 5</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={axis.value}
                  onChange={(e) => axis.setter(Number(e.target.value))}
                  className="w-full accent-caramel"
                />
              </div>
            ))}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold text-[#5f5248]">
                <span>{pick("총점", "Rating")}</span>
                <span className="text-caramel">★ {rating.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                step={0.5}
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-full accent-caramel"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#5f5248]">
              {pick(
                "원두 봉투 / 추출 사진 (선택 · 자동 WebP 압축)",
                "Bean Bag / Brew Photo (Optional · Auto WebP)"
              )}
            </label>
            <ImageUploader
              bucket="bean-photos"
              value={beanPhotos}
              onChange={setBeanPhotos}
              maxFiles={1}
              label={pick("원두 사진 추가", "Add Bean Photo")}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5f5248]">
              {pick("테이스팅 메모", "Tasting Notes")}
            </label>
            <textarea
              rows={2}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder={pick(
                "분쇄도, 물 온도, 식었을 때의 향미 변화 등을 자유롭게 남겨보세요.",
                "Record grind size, water temperature, and how the cup evolves as it cools."
              )}
              className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 text-sm outline-none focus:border-caramel"
            />
          </div>

          {formError && (
            <p className="text-xs font-medium text-red-600">{formError}</p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowForm(false);
              }}
              className="rounded-xl border border-border-subtle px-4 py-2 text-xs font-semibold text-[#5f5248] hover:bg-surface-muted"
            >
              {pick("취소", "Cancel")}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-espresso px-5 py-2 text-xs font-semibold text-amber-50 hover:bg-espresso/90 disabled:opacity-60"
            >
              {submitting
                ? pick("저장 중...", "Saving...")
                : editingLogId
                  ? pick("수정 저장", "Save Changes")
                  : pick("테이스팅 노트 저장", "Save Bean Log")}
            </button>
          </div>
        </form>
      )}

      {/* Inventory Status Filter */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 mr-1 text-xs font-bold text-[#6e6056]">
          <Package className="h-3.5 w-3.5 text-caramel" />
          {pick("보관함:", "Inventory:")}
        </span>
        {(
          [
            ["all", "전체 원두", "All Beans"],
            ["peak", "피크 타임", "Peak"],
            ["degassing", "디개싱 중", "Degassing"],
            ["finished", "소진 완료", "Finished"],
          ] as const
        ).map(([value, labelKo, labelEn]) => (
          <button
            key={value}
            type="button"
            onClick={() => setInventoryFilter(value)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              inventoryFilter === value
                ? "bg-espresso text-amber-50"
                : "border border-border-subtle bg-surface text-[#5f5248] hover:bg-surface-muted"
            }`}
          >
            {pick(labelKo, labelEn)}
          </button>
        ))}
      </div>

      {/* Search & Process Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a7c71]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={pick(
              "원두명, 로스터리, 산지, 향미 노트 검색...",
              "Search bean, roaster, origin, or flavor..."
            )}
            className="w-full rounded-full border border-border-subtle bg-surface py-2 pl-10 pr-4 text-sm outline-none focus:border-caramel"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["all", "전체 가공", "All Process"],
              ["washed", "워시드", "Washed"],
              ["natural", "내추럴", "Natural"],
              ["honey", "허니", "Honey"],
              ["anaerobic", "무산소", "Anaerobic"],
            ] as const
          ).map(([value, labelKo, labelEn]) => (
            <button
              key={value}
              type="button"
              onClick={() => setProcessFilter(value)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                processFilter === value
                  ? "bg-origin text-white"
                  : "border border-border-subtle bg-surface text-[#5f5248] hover:bg-surface-muted"
              }`}
            >
              {pick(labelKo, labelEn)}
            </button>
          ))}
        </div>
      </div>

      {/* Bean Cards Grid */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filteredLogs.map((rawLog) => {
          const log = localizeSampleBeanLog(rawLog, locale);
          const degas = getDegassingBadgeText(
            log.roasted_at,
            log.inventory_status,
            todayIso,
            locale
          );
          const isOwner = Boolean(user && log.user_id === user.id);
          return (
          <article
            key={log.id}
            className="flex flex-col justify-between rounded-3xl border border-border-subtle bg-surface p-5 shadow-xs transition hover:shadow-md"
          >
            <div className="space-y-4">
              {log.photo_url && (
                <div className="overflow-hidden rounded-2xl border border-border-subtle bg-surface-muted h-44">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={log.photo_url}
                    alt={log.bean_name}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              {/* Degassing & Remaining Grams Status Strip */}
              <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${
                    degas.tone === "emerald"
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : degas.tone === "amber"
                        ? "bg-amber-50 text-amber-900 border border-amber-200"
                        : "bg-surface-muted text-[#7c6d63]"
                  }`}
                >
                  <Calendar className="h-3 w-3" />
                  {degas.text}
                </span>

                <div className="flex items-center gap-1.5">
                  {typeof log.remaining_grams === "number" && (
                    <span className="rounded-full bg-background border border-border-subtle px-2 py-0.5 font-mono font-semibold text-espresso">
                      {log.remaining_grams}g
                    </span>
                  )}
                  {isOwner && log.inventory_status !== "finished" && (
                    <>
                      {typeof log.remaining_grams === "number" &&
                        log.remaining_grams > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextG = Math.max(
                                0,
                                (log.remaining_grams ?? 0) - 15
                              );
                              void handleUpdateInventory(
                                log,
                                nextG === 0 ? "finished" : "peak",
                                nextG
                              );
                            }}
                            className="rounded-full bg-caramel/10 px-2 py-0.5 font-semibold text-caramel hover:bg-caramel/20"
                          >
                            -15g
                          </button>
                        )}
                      <button
                        type="button"
                        onClick={() =>
                          void handleUpdateInventory(log, "finished", 0)
                        }
                        className="rounded-full border border-border-subtle bg-background px-2 py-0.5 text-[10px] font-semibold text-[#6e6056] hover:bg-surface-muted"
                      >
                        {pick("소진", "Finish")}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Origin Pill + Rating */}
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-origin/10 px-3 py-1 text-xs font-semibold text-origin">
                  <CountryFlag
                    code={log.origin_country_code}
                    name={log.origin_country_ko}
                    size="xs"
                  />
                  <span>
                    {log.origin_country_ko} · {log.origin_region_ko}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-caramel">
                  <Star className="h-3.5 w-3.5 fill-caramel" />
                  {log.rating.toFixed(1)}
                </span>
              </div>

              {/* Bean Name & Meta */}
              <div>
                <h3 className="text-base font-bold text-espresso">
                  {log.bean_name}
                </h3>
                <p className="mt-0.5 text-xs text-[#7c6d63]">
                  {log.roaster_name} · {getProcessLabel(log.process, locale)} ·{" "}
                  {getRoastLabel(log.roast_level, locale)}
                  {log.variety ? ` · ${log.variety}` : ""}
                </p>
              </div>

              {/* Flavor Notes */}
              <div className="flex flex-wrap gap-1.5">
                {log.flavor_notes.map((note) => (
                  <span
                    key={note}
                    className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-espresso"
                  >
                    <Sparkles className="h-2.5 w-2.5 text-caramel" />
                    {translateFlavorNote(note, locale)}
                  </span>
                ))}
              </div>

              {/* 4-Axis Taste Profile Bars */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-2xl bg-background p-3">
                {[
                  { label: pick("산미", "Acidity"), value: log.acidity },
                  { label: pick("단맛", "Sweetness"), value: log.sweetness },
                  { label: pick("바디", "Body"), value: log.body },
                  { label: pick("밸런스", "Balance"), value: log.balance },
                ].map((metric) => (
                  <div key={metric.label} className="space-y-1">
                    <div className="flex justify-between text-[11px] font-medium text-[#6e6056]">
                      <span>{metric.label}</span>
                      <span className="font-bold text-espresso">
                        {metric.value}/5
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-border-subtle">
                      <div
                        className="h-full rounded-full bg-caramel"
                        style={{ width: `${(metric.value / 5) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {log.memo && (
                <p className="text-xs leading-relaxed text-[#5f5248]">
                  {log.memo}
                </p>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-border-subtle pt-3 text-[11px] text-[#8a7c71]">
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <Link
                  href={`/users/${log.user_id}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-espresso hover:text-caramel hover:underline min-w-0"
                >
                  <UserAvatar
                    src={log.author_avatar_url}
                    name={log.author_name}
                    size="xs"
                    tone="muted"
                    chars={1}
                  />
                  <span className="truncate">{log.author_name}</span>
                </Link>
                <span className="shrink-0">
                  · {getBrewMethodLabel(log.brew_method, locale)}
                </span>
              </span>
              <div className="flex items-center gap-2">
                <span>{log.tasted_at}</span>
                {!isOwner && (
                  <ReportButton targetType="bean_log" targetId={log.id} label="" />
                )}
                {isOwner && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleStartEdit(log)}
                      aria-label={pick("기록 수정", "Edit bean log")}
                      title={pick("수정", "Edit")}
                      className="text-[#8a7c71] hover:text-espresso"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(log.id)}
                      aria-label={pick("기록 삭제", "Delete bean log")}
                      title={pick("삭제", "Delete")}
                      className="text-[#8a7c71] hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </article>
          );
        })}
      </div>

      {showCalculator && (
        <BrewTimerModal
          open={true}
          title={pick("나만의 추출 비율 계산기", "Personal Brew Ratio Calculator")}
          brewMethod="pour_over"
          recipe={{ dose_g: 15, water_ml: 240, water_temp_c: 92, total_time_sec: 150 }}
          onClose={() => setShowCalculator(false)}
        />
      )}
    </div>
  );
}
