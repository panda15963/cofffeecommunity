"use client";

import { useEffect, useState } from "react";
import {
  Bookmark,
  CheckCircle2,
  Coffee,
  Database,
  ExternalLink,
  FolderPlus,
  Loader2,
  MessageSquarePlus,
  Star,
} from "lucide-react";
import {
  createCafeReviewAction,
  getCafeReviewsAction,
  saveCafeToCommunityAction,
} from "@/app/actions/cafes";
import { addCafeToCollectionAction } from "@/app/actions/collections";
import { toggleBookmarkAction } from "@/app/actions/homecafe";
import { useLoginModal } from "@/components/auth/LoginModalContext";
import { CountryFlag } from "@/components/ui/CountryFlag";
import { ImageUploader } from "@/components/ui/ImageUploader";
import { ReportButton } from "@/components/ui/ReportButton";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { sanitizeHttpUrl } from "@/lib/security/url";
import { translateCafeTag } from "@/lib/i18n/translations";
import type { Cafe, CafeCollection, CafeReview } from "@/lib/domain/types";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface CafeDetailPanelProps {
  cafe: Cafe;
  initialBookmarked?: boolean;
  collections?: CafeCollection[];
  onBookmarkChanged?: (cafeId: string, saved: boolean) => void;
  onCafePersisted: (oldId: string, persisted: Cafe) => void;
  onReviewAdded: (cafeId: string, newRating: number) => void;
}

export function CafeDetailPanel({
  cafe,
  initialBookmarked = false,
  collections = [],
  onBookmarkChanged,
  onCafePersisted,
  onReviewAdded,
}: CafeDetailPanelProps) {
  const { openLoginModal } = useLoginModal();
  const { locale, pick } = useLocale();
  const isPersistedInDb = UUID_REGEX.test(cafe.id);

  const [reviews, setReviews] = useState<CafeReview[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(isPersistedInDb);
  const [savingCafe, setSavingCafe] = useState(false);
  const [savedBookmark, setSavedBookmark] = useState(initialBookmarked);
  const [showTourPicker, setShowTourPicker] = useState(false);
  const [addingToTourId, setAddingToTourId] = useState<string | null>(null);

  const [showReviewForm, setShowReviewForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [menuInput, setMenuInput] = useState("");
  const [content, setContent] = useState("");
  const [reviewPhotos, setReviewPhotos] = useState<string[]>([]);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!isPersistedInDb) return;
    let active = true;

    getCafeReviewsAction(cafe.id)
      .then((res) => {
        if (!active) return;
        if (res.ok && res.data) {
          setReviews(res.data);
        }
      })
      .finally(() => {
        if (active) setLoadingReviews(false);
      });

    return () => {
      active = false;
    };
  }, [cafe.id, isPersistedInDb]);

  async function handleSaveToDb() {
    setSavingCafe(true);
    setFeedback(null);

    const externalSource = cafe.id.startsWith("osm-")
      ? "osm"
      : cafe.id.startsWith("gplace-")
        ? "google"
        : "curated";
    const externalId = cafe.id.startsWith("gplace-")
      ? cafe.id.slice("gplace-".length)
      : cafe.id;

    const res = await saveCafeToCommunityAction({
      name: cafe.name,
      country_code: cafe.country_code,
      city: cafe.city,
      address: cafe.address,
      latitude: cafe.latitude,
      longitude: cafe.longitude,
      is_roastery: cafe.is_roastery,
      tags: cafe.tags,
      description: cafe.description,
      website_url: cafe.website_url,
      instagram_handle: cafe.instagram_handle,
      external_source: externalSource,
      external_id: externalId,
    });

    setSavingCafe(false);

    if (res.requiresAuth) {
      openLoginModal();
      return;
    }

    if (!res.ok) {
      setFeedback({ type: "err", text: res.error ?? "저장에 실패했습니다." });
      return;
    }

    if (res.data) {
      onCafePersisted(cafe.id, res.data);
      setFeedback({
        type: "ok",
        text: "커뮤니티 DB에 저장되었습니다! 이제 방문 리뷰를 남길 수 있어요.",
      });
      setShowReviewForm(true);
    } else if (res.demoOnly) {
      setFeedback({
        type: "ok",
        text: "프리뷰 모드입니다. Supabase 연결 시 DB에 영구 저장됩니다.",
      });
    }
  }

  async function handleAddToTour(collectionId: string, collectionTitle: string) {
    setAddingToTourId(collectionId);
    setFeedback(null);

    let targetId = cafe.id;
    if (!isPersistedInDb) {
      const externalSource = cafe.id.startsWith("osm-")
        ? "osm"
        : cafe.id.startsWith("gplace-")
          ? "google"
          : "curated";
      const externalId = cafe.id.startsWith("gplace-")
        ? cafe.id.slice("gplace-".length)
        : cafe.id;
      const savedRes = await saveCafeToCommunityAction({
        name: cafe.name,
        country_code: cafe.country_code,
        city: cafe.city,
        address: cafe.address,
        latitude: cafe.latitude,
        longitude: cafe.longitude,
        is_roastery: cafe.is_roastery,
        tags: cafe.tags,
        description: cafe.description,
        website_url: cafe.website_url,
        instagram_handle: cafe.instagram_handle,
        external_source: externalSource,
        external_id: externalId,
      });
      if (savedRes.requiresAuth) {
        setAddingToTourId(null);
        openLoginModal();
        return;
      }
      if (!savedRes.ok || !savedRes.data) {
        setAddingToTourId(null);
        setFeedback({ type: "err", text: savedRes.error ?? "저장에 실패했습니다." });
        return;
      }
      targetId = savedRes.data.id;
      onCafePersisted(cafe.id, savedRes.data);
    }

    const res = await addCafeToCollectionAction(collectionId, targetId);
    setAddingToTourId(null);
    if (res.requiresAuth) {
      openLoginModal();
      return;
    }
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error ?? "투어 추가에 실패했습니다." });
      return;
    }
    setShowTourPicker(false);
    setFeedback({
      type: "ok",
      text: `"${collectionTitle}" 투어 코스에 담았습니다!`,
    });
  }

  async function handleToggleBookmark() {
    if (!isPersistedInDb) {
      await handleSaveToDb();
      return;
    }
    const res = await toggleBookmarkAction("cafe", cafe.id, savedBookmark);
    if (res.requiresAuth) {
      openLoginModal();
      return;
    }
    if (res.ok && res.data) {
      setSavedBookmark(res.data.saved);
      onBookmarkChanged?.(cafe.id, res.data.saved);
    }
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingReview(true);
    setFeedback(null);

    let targetCafeId = cafe.id;

    // Auto-save live cafe into DB first if user clicks review directly
    if (!UUID_REGEX.test(targetCafeId)) {
      const externalSource = cafe.id.startsWith("osm-")
        ? "osm"
        : cafe.id.startsWith("gplace-")
          ? "google"
          : "curated";
      const externalId = cafe.id.startsWith("gplace-")
        ? cafe.id.slice("gplace-".length)
        : cafe.id;

      const saveRes = await saveCafeToCommunityAction({
        name: cafe.name,
        country_code: cafe.country_code,
        city: cafe.city,
        address: cafe.address,
        latitude: cafe.latitude,
        longitude: cafe.longitude,
        is_roastery: cafe.is_roastery,
        tags: cafe.tags,
        description: cafe.description,
        website_url: cafe.website_url,
        instagram_handle: cafe.instagram_handle,
        external_source: externalSource,
        external_id: externalId,
      });

      if (saveRes.requiresAuth) {
        setSubmittingReview(false);
        openLoginModal();
        return;
      }

      if (!saveRes.ok || !saveRes.data) {
        setSubmittingReview(false);
        setFeedback({
          type: "err",
          text: saveRes.error ?? "카페를 먼저 DB에 저장하지 못했습니다.",
        });
        return;
      }

      onCafePersisted(cafe.id, saveRes.data);
      targetCafeId = saveRes.data.id;
    }

    const orderedMenus = menuInput
      .split(",")
      .map((m) => m.trim())
      .filter(Boolean);

    const res = await createCafeReviewAction({
      cafe_id: targetCafeId,
      rating,
      content,
      ordered_menus: orderedMenus,
      photos: reviewPhotos,
    });

    setSubmittingReview(false);

    if (res.requiresAuth) {
      openLoginModal();
      return;
    }

    if (!res.ok) {
      setFeedback({ type: "err", text: res.error ?? "리뷰 등록 실패" });
      return;
    }

    if (res.data) {
      setReviews((prev) => [res.data!, ...prev]);
      onReviewAdded(targetCafeId, rating);
      setContent("");
      setMenuInput("");
      setReviewPhotos([]);
      setShowReviewForm(false);
      setFeedback({ type: "ok", text: "방문 리뷰가 등록되었습니다!" });
    }
  }

  return (
    <div className="rounded-3xl border border-caramel/25 bg-surface p-5 shadow-xs space-y-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-caramel">
            <CountryFlag code={cafe.country_code} size="xs" />
            <span>
              {cafe.city}
              {cafe.is_roastery && pick(" · 로스터리", " · Roastery")}
            </span>
          </span>
          <h2 className="mt-0.5 text-lg font-bold text-espresso leading-snug">
            {cafe.name}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {cafe.avg_rating > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
              <Star className="h-3.5 w-3.5 fill-amber-600 text-amber-600" />
              {cafe.avg_rating.toFixed(1)} ({cafe.review_count})
            </span>
          )}
          <button
            type="button"
            onClick={handleToggleBookmark}
            aria-label="카페 저장"
            className={`flex h-8 w-8 items-center justify-center rounded-full border border-border-subtle transition ${
              savedBookmark
                ? "bg-caramel/10 text-caramel border-caramel/30"
                : "text-[#7c6d63] hover:bg-surface-muted"
            }`}
          >
            <Bookmark
              className={`h-4 w-4 ${savedBookmark ? "fill-caramel" : ""}`}
            />
          </button>
        </div>
      </div>

      <p className="text-xs text-[#7c6d63]">{cafe.address}</p>

      {cafe.description && (
        <p className="text-xs leading-relaxed text-[#4f433a]">
          {cafe.description}
        </p>
      )}

      <div className="flex flex-wrap gap-1.5">
        {cafe.tags.map((tag) => (
          <span
            key={tag}
            className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-espresso"
          >
            #{translateCafeTag(tag, locale)}
          </span>
        ))}
      </div>

      {/* Action Buttons: 1-Click DB Save (for live OSM/Google cafes) + Review Toggle */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        {!isPersistedInDb && (
          <button
            type="button"
            onClick={handleSaveToDb}
            disabled={savingCafe}
            className="inline-flex items-center gap-1.5 rounded-xl bg-espresso px-3 py-2 text-xs font-semibold text-amber-50 transition hover:bg-espresso/90 disabled:opacity-60"
          >
            {savingCafe ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Database className="h-3.5 w-3.5" />
            )}
            {pick("커뮤니티 DB에 저장", "Save to Community DB")}
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowReviewForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-caramel/40 bg-caramel/10 px-3 py-2 text-xs font-semibold text-caramel transition hover:bg-caramel/20"
        >
          <MessageSquarePlus className="h-3.5 w-3.5" />
          {showReviewForm
            ? pick("리뷰 닫기", "Close Review")
            : pick("방문 리뷰 남기기", "Write Review")}
        </button>

        {collections.length > 0 && (
          <button
            type="button"
            onClick={() => setShowTourPicker((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-background px-3 py-2 text-xs font-semibold text-espresso transition hover:bg-surface-muted"
          >
            <FolderPlus className="h-3.5 w-3.5 text-caramel" />
            {pick("투어에 담기", "Add to Tour")}
          </button>
        )}
      </div>

      {showTourPicker && collections.length > 0 && (
        <div className="space-y-1.5 rounded-2xl border border-border-subtle bg-background p-3">
          <div className="text-[11px] font-bold text-[#6e6056]">
            {pick("담을 카페 투어 컬렉션 선택", "Select a Tour Collection")}
          </div>
          {collections.map((col) => (
            <button
              key={col.id}
              type="button"
              disabled={addingToTourId === col.id}
              onClick={() => void handleAddToTour(col.id, col.title)}
              className="flex w-full items-center justify-between rounded-xl bg-surface px-3 py-2 text-left text-xs font-semibold text-espresso hover:bg-surface-muted disabled:opacity-60"
            >
              <span className="truncate">{col.title}</span>
              <span className="text-[10px] text-caramel">
                {addingToTourId === col.id
                  ? pick("추가 중...", "Adding...")
                  : pick("+ 담기", "+ Add")}
              </span>
            </button>
          ))}
        </div>
      )}

      {feedback && (
        <div
          className={`flex items-start gap-1.5 rounded-xl px-3 py-2 text-xs ${
            feedback.type === "ok"
              ? "bg-emerald-50 text-emerald-900"
              : "bg-red-50 text-red-900"
          }`}
        >
          {feedback.type === "ok" && (
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Inline Review Composer */}
      {showReviewForm && (
        <form
          onSubmit={handleReviewSubmit}
          className="space-y-2.5 rounded-2xl border border-border-subtle bg-background p-3.5"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-espresso">
            <span>{pick("별점 선택", "Rating")}</span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-0.5"
                >
                  <Star
                    className={`h-4 w-4 ${
                      star <= rating
                        ? "fill-amber-500 text-amber-500"
                        : "text-[#cbbba9]"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <input
            type="text"
            value={menuInput}
            onChange={(e) => setMenuInput(e.target.value)}
            placeholder={pick(
              "마신 메뉴 (쉼표 구분, 예: 게이샤 드립, 플랫화이트)",
              "Ordered items (comma-separated, e.g. Geisha Pour Over, Flat White)"
            )}
            className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-1.5 text-xs outline-none focus:border-caramel"
          />

          <textarea
            rows={2}
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={pick(
              "원두 퀄리티, 공간 분위기, 추천 포인트 등을 남겨주세요.",
              "Share coffee quality, atmosphere, and recommended drinks."
            )}
            className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-1.5 text-xs outline-none focus:border-caramel"
          />

          <ImageUploader
            bucket="cafe-photos"
            value={reviewPhotos}
            onChange={setReviewPhotos}
            maxFiles={3}
            label={pick("카페 사진", "Cafe Photos")}
            compact
          />

          <button
            type="submit"
            disabled={submittingReview}
            className="w-full rounded-xl bg-espresso py-2 text-xs font-semibold text-amber-50 hover:bg-espresso/90 disabled:opacity-60"
          >
            {submittingReview
              ? pick("등록 중...", "Submitting...")
              : pick("방문 리뷰 등록", "Submit Review")}
          </button>
        </form>
      )}

      {/* Cafe Reviews List */}
      <div className="border-t border-border-subtle pt-3 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-espresso">
            {pick("방문 리뷰", "Reviews")} ({reviews.length})
          </span>
          <div className="flex items-center gap-3">
            {(() => {
              const safeWebsite = sanitizeHttpUrl(cafe.website_url);
              if (!safeWebsite) return null;
              return (
                <a
                  href={safeWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-caramel hover:underline"
                >
                  {pick("웹사이트", "Website")} <ExternalLink className="h-3 w-3" />
                </a>
              );
            })()}
            {cafe.instagram_handle && (
              <span className="inline-flex items-center gap-1 text-[#6e6056]">
                <Coffee className="h-3 w-3" />
                {cafe.instagram_handle}
              </span>
            )}
          </div>
        </div>

        {loadingReviews ? (
          <p className="text-[11px] text-[#8a7c71]">
            {pick("리뷰를 불러오는 중...", "Loading reviews...")}
          </p>
        ) : reviews.length === 0 ? (
          <p className="rounded-xl bg-background px-3 py-2 text-[11px] text-[#7c6d63]">
            {pick(
              "아직 등록된 리뷰가 없습니다. 첫 번째 방문 후기를 남겨보세요!",
              "No reviews yet. Be the first to share your visit!"
            )}
          </p>
        ) : (
          <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-xl border border-border-subtle bg-background p-2.5 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-espresso">
                    {rev.author_name}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-amber-700">
                      ★ {rev.rating.toFixed(1)}
                    </span>
                    <ReportButton
                      targetType="cafe_review"
                      targetId={rev.id}
                      label=""
                    />
                  </div>
                </div>
                {rev.ordered_menus.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {rev.ordered_menus.map((m) => (
                      <span
                        key={m}
                        className="rounded-md bg-surface-muted px-1.5 py-0.5 text-[10px] text-[#5f5248]"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                )}
                <p className="text-[11px] leading-relaxed text-[#4f433a]">
                  {rev.content}
                </p>
                {rev.photos && rev.photos.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {rev.photos.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="h-14 w-14 overflow-hidden rounded-lg border border-border-subtle bg-surface-muted"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt="카페 방문 리뷰 사진"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
