"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  CheckCircle2,
  Clock,
  Coffee,
  Flame,
  Globe2,
  Heart,
  MapPin,
  MessageCircle,
  Pencil,
  Plus,
  Scale,
  Send,
  Thermometer,
  Timer,
  Trash2,
  UserCheck,
  UserPlus,
  Wrench,
  X,
} from "lucide-react";
import {
  addPostCommentAction,
  createHomeCafePostAction,
  deleteHomeCafePostAction,
  getPostCommentsAction,
  toggleBookmarkAction,
  togglePostLikeAction,
  updateHomeCafePostAction,
  type PostCommentItem,
} from "@/app/actions/homecafe";
import { toggleFollowUserAction } from "@/app/actions/social";
import { useLoginModal } from "@/components/auth/LoginModalContext";
import { BrewTimerModal } from "@/components/homecafe/BrewTimerModal";
import { ImageUploader } from "@/components/ui/ImageUploader";
import { ReportButton } from "@/components/ui/ReportButton";
import { formatSeconds } from "@/lib/domain/constants";
import { useLocale } from "@/lib/i18n/LocaleContext";
import {
  BREW_METHOD_I18N,
  getBrewMethodLabel,
  localizeSamplePost,
} from "@/lib/i18n/translations";
import type { BeanLog, BrewMethod, HomeCafePost } from "@/lib/domain/types";

interface HomeCafeFeedProps {
  initialPosts: HomeCafePost[];
  beanLogs: BeanLog[];
  initialLikedPostIds?: string[];
  initialSavedPostIds?: string[];
  initialFollowingUserIds?: string[];
  stats: {
    beanCount: number;
    originCount: number;
    cafeCount: number;
  };
}

const FILTER_METHODS: Array<{
  value: "all" | BrewMethod;
  labelKo: string;
  labelEn: string;
}> = [
  { value: "all", labelKo: "전체", labelEn: "All" },
  { value: "pour_over", labelKo: "핸드드립", labelEn: "Pour Over" },
  { value: "espresso", labelKo: "에스프레소", labelEn: "Espresso" },
  { value: "aeropress", labelKo: "에어로프레스", labelEn: "AeroPress" },
  { value: "cold_brew", labelKo: "콜드브루", labelEn: "Cold Brew" },
];

export function HomeCafeFeed({
  initialPosts,
  beanLogs,
  initialLikedPostIds = [],
  initialSavedPostIds = [],
  initialFollowingUserIds = [],
  stats,
}: HomeCafeFeedProps) {
  const { user, openLoginModal } = useLoginModal();
  const { locale, pick } = useLocale();

  const [posts, setPosts] = useState<HomeCafePost[]>(initialPosts);
  const [feedScope, setFeedScope] = useState<"all" | "following">("all");
  const [selectedMethod, setSelectedMethod] = useState<"all" | BrewMethod>(
    "all"
  );
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(initialLikedPostIds.map((id) => [id, true]))
  );
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(initialSavedPostIds.map((id) => [id, true]))
  );
  const [followingIds, setFollowingIds] = useState<Record<string, boolean>>(
    () => Object.fromEntries(initialFollowingUserIds.map((id) => [id, true]))
  );

  // Interactive Brew Timer & Ratio Calculator Modal state
  const [timerPost, setTimerPost] = useState<{
    key: string;
    title: string;
    brewMethod: BrewMethod;
    recipe: HomeCafePost["recipe"];
  } | null>(null);

  // Comments state per post
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(
    null
  );
  const [commentsByPost, setCommentsByPost] = useState<
    Record<string, PostCommentItem[]>
  >({});
  const [commentDraft, setCommentDraft] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);

  // Composer state
  const [showComposer, setShowComposer] = useState(false);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [brewMethod, setBrewMethod] = useState<BrewMethod>("pour_over");
  const [beanLogId, setBeanLogId] = useState("");
  const [doseG, setDoseG] = useState("15");
  const [waterMl, setWaterMl] = useState("240");
  const [waterTempC, setWaterTempC] = useState("92");
  const [totalTimeSec, setTotalTimeSec] = useState("150");
  const [grindSize, setGrindSize] = useState("");
  const [gearInput, setGearInput] = useState("Hario V60, Comandante C40");
  const [postPhotos, setPostPhotos] = useState<string[]>([]);
  const [submittingPost, setSubmittingPost] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);
  const [postNotice, setPostNotice] = useState<string | null>(null);

  const visiblePosts = posts.filter((p) => {
    if (feedScope === "following" && !followingIds[p.user_id]) return false;
    if (selectedMethod !== "all" && p.brew_method !== selectedMethod) {
      return false;
    }
    return true;
  });

  async function handleToggleFollow(targetUserId: string) {
    const currentlyFollowing = Boolean(followingIds[targetUserId]);
    setFollowingIds((prev) => ({ ...prev, [targetUserId]: !currentlyFollowing }));

    const res = await toggleFollowUserAction(targetUserId, currentlyFollowing);
    if (res.requiresAuth || !res.ok) {
      setFollowingIds((prev) => ({ ...prev, [targetUserId]: currentlyFollowing }));
      if (res.requiresAuth) openLoginModal();
    }
  }

  async function handleToggleLike(postId: string) {
    const currentlyLiked = Boolean(likedIds[postId]);
    const delta = currentlyLiked ? -1 : 1;

    setLikedIds((prev) => ({ ...prev, [postId]: !currentlyLiked }));
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, like_count: Math.max(0, p.like_count + delta) }
          : p
      )
    );

    const res = await togglePostLikeAction(postId, currentlyLiked);
    if (res.requiresAuth || !res.ok) {
      setLikedIds((prev) => ({ ...prev, [postId]: currentlyLiked }));
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, like_count: Math.max(0, p.like_count - delta) }
            : p
        )
      );
      if (res.requiresAuth) openLoginModal();
    }
  }

  async function handleToggleSave(postId: string) {
    const currentlySaved = Boolean(savedIds[postId]);
    setSavedIds((prev) => ({ ...prev, [postId]: !currentlySaved }));

    const res = await toggleBookmarkAction(
      "homecafe_post",
      postId,
      currentlySaved
    );
    if (res.requiresAuth) {
      setSavedIds((prev) => ({ ...prev, [postId]: currentlySaved }));
      openLoginModal();
    } else if (!res.ok) {
      setSavedIds((prev) => ({ ...prev, [postId]: currentlySaved }));
    }
  }

  async function handleToggleComments(postId: string) {
    if (openCommentsPostId === postId) {
      setOpenCommentsPostId(null);
      return;
    }
    setOpenCommentsPostId(postId);
    setCommentDraft("");

    if (!commentsByPost[postId]) {
      const res = await getPostCommentsAction(postId);
      if (res.ok && res.data) {
        setCommentsByPost((prev) => ({ ...prev, [postId]: res.data! }));
      }
    }
  }

  async function handleAddComment(e: React.FormEvent, postId: string) {
    e.preventDefault();
    if (!commentDraft.trim()) return;

    setSubmittingComment(true);
    const res = await addPostCommentAction(postId, commentDraft);
    setSubmittingComment(false);

    if (res.requiresAuth) {
      openLoginModal();
      return;
    }

    if (res.ok && res.data) {
      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: [...(prev[postId] ?? []), res.data!],
      }));
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, comment_count: p.comment_count + 1 } : p
        )
      );
      setCommentDraft("");
    }
  }

  function resetComposer() {
    setEditingPostId(null);
    setTitle("");
    setContent("");
    setBrewMethod("pour_over");
    setBeanLogId("");
    setDoseG("15");
    setWaterMl("240");
    setWaterTempC("92");
    setTotalTimeSec("150");
    setGrindSize("");
    setGearInput("Hario V60, Comandante C40");
    setPostPhotos([]);
    setPostError(null);
  }

  function handleStartEditPost(post: HomeCafePost) {
    setEditingPostId(post.id);
    setTitle(post.title);
    setContent(post.content);
    setBrewMethod(post.brew_method);
    setBeanLogId(post.bean_log_id ?? "");
    setDoseG(post.recipe.dose_g ? String(post.recipe.dose_g) : "");
    setWaterMl(post.recipe.water_ml ? String(post.recipe.water_ml) : "");
    setWaterTempC(
      post.recipe.water_temp_c ? String(post.recipe.water_temp_c) : ""
    );
    setTotalTimeSec(
      post.recipe.total_time_sec ? String(post.recipe.total_time_sec) : ""
    );
    setGrindSize(post.recipe.grind_size ?? "");
    setGearInput(post.gear_tags.join(", "));
    setPostPhotos(post.photos ?? []);
    setPostError(null);
    setPostNotice(null);
    setShowComposer(true);
    document
      .getElementById("homecafe-composer")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function handleDeletePost(postId: string) {
    if (
      !window.confirm(
        pick("이 레시피 게시글을 삭제할까요?", "Delete this recipe post?")
      )
    ) {
      return;
    }
    const res = await deleteHomeCafePostAction(postId);
    if (res.requiresAuth) {
      openLoginModal();
      return;
    }
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      if (editingPostId === postId) {
        resetComposer();
        setShowComposer(false);
      }
      setPostNotice(pick("레시피를 삭제했습니다.", "Recipe deleted."));
    }
  }

  async function handleCreatePost(e: React.FormEvent) {
    e.preventDefault();
    setPostError(null);
    setPostNotice(null);

    const gearTags = gearInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8);

    const existingEditing = editingPostId
      ? posts.find((p) => p.id === editingPostId)
      : undefined;

    const recipe = {
      ...(existingEditing?.recipe ?? {}),
      dose_g: Number(doseG) || undefined,
      water_ml: Number(waterMl) || undefined,
      water_temp_c: Number(waterTempC) || undefined,
      total_time_sec: Number(totalTimeSec) || undefined,
      grind_size: grindSize.trim() || undefined,
    };

    setSubmittingPost(true);
    const res = editingPostId
      ? await updateHomeCafePostAction(editingPostId, {
          title,
          content,
          brew_method: brewMethod,
          bean_log_id: beanLogId || null,
          gear_tags: gearTags,
          photos: postPhotos,
          recipe,
        })
      : await createHomeCafePostAction({
          title,
          content,
          brew_method: brewMethod,
          bean_log_id: beanLogId || null,
          gear_tags: gearTags,
          photos: postPhotos,
          recipe,
        });
    setSubmittingPost(false);

    if (res.requiresAuth) {
      openLoginModal();
      return;
    }

    if (!res.ok) {
      setPostError(
        res.error ??
          (editingPostId
            ? "레시피 수정에 실패했습니다."
            : "레시피 등록에 실패했습니다.")
      );
      return;
    }

    const linkedBean = beanLogs.find((b) => b.id === beanLogId);
    if (editingPostId) {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === editingPostId
            ? (res.data ?? {
                ...p,
                bean_log_id: beanLogId || null,
                bean_summary: linkedBean
                  ? `${linkedBean.bean_name} · ${linkedBean.roaster_name}`
                  : undefined,
                title,
                content,
                brew_method: brewMethod,
                recipe,
                gear_tags: gearTags,
                photos: postPhotos,
              })
            : p
        )
      );
      resetComposer();
      setShowComposer(false);
      setPostNotice(
        pick("홈카페 레시피가 수정되었습니다.", "Recipe updated.")
      );
      return;
    }

    const created: HomeCafePost = res.data ?? {
      id: `local-post-${posts.length + 1}`,
      user_id: "demo-user",
      author_name: "내 홈카페",
      author_username: "my_homecafe",
      bean_log_id: beanLogId || null,
      bean_summary: linkedBean
        ? `${linkedBean.bean_name} · ${linkedBean.roaster_name}`
        : undefined,
      title,
      content,
      brew_method: brewMethod,
      recipe,
      gear_tags: gearTags,
      photos: postPhotos,
      like_count: 0,
      comment_count: 0,
      created_at: new Date().toISOString(),
    };

    setPosts((prev) => [created, ...prev]);
    resetComposer();
    setShowComposer(false);
    setPostNotice(
      res.demoOnly
        ? "프리뷰 피드에 레시피가 추가되었습니다."
        : "홈카페 레시피가 Supabase DB에 저장되었습니다!"
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-8">
      {/* Hero & Quick Split-Map Launchers */}
      <section className="rounded-3xl border border-border-subtle bg-gradient-to-br from-[#352015] via-[#4a2c1d] to-[#2c1a11] p-6 sm:p-8 text-amber-50 shadow-sm">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-amber-200">
              <Coffee className="h-3.5 w-3.5" />
              {pick(
                "홈카페 · 원두 도감 · 전 세계 카페 지도",
                "Home Cafe · Bean Atlas · Global Cafe Map"
              )}
            </span>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {pick(
                "오늘 내린 한 잔의 레시피부터",
                "From today's home-brewed recipe"
              )}
              <br />
              {pick(
                "전 세계 원두 산지와 스페셜티 카페까지",
                "to global coffee farms & specialty cafes"
              )}
            </h1>
            <p className="text-sm text-amber-100/80 leading-relaxed">
              {pick(
                "원두 산지를 탐험하는 전 세계 원두 지도와 도시별 로스터리를 찾는 전 세계 카페 지도를 분리해 목적에 맞게 기록하고 공유하세요.",
                "Explore coffee origins and real farms on the Bean Atlas, or discover live specialty cafes by country and city on the Global Cafe Map."
              )}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:flex">
            <button
              type="button"
              onClick={() =>
                setTimerPost({
                  key: `quick-timer-${posts.length}`,
                  title: "핸드드립 기본 브루잉 타이머",
                  brewMethod: "pour_over",
                  recipe: {
                    dose_g: 15,
                    water_ml: 240,
                    water_temp_c: 92,
                    total_time_sec: 150,
                  },
                })
              }
              className="col-span-2 sm:col-span-1 flex flex-col justify-between rounded-2xl border border-orange-300/35 bg-orange-950/55 p-4 text-left transition hover:bg-orange-900/65 min-w-[155px]"
            >
              <div className="flex items-center justify-between text-orange-300">
                <Timer className="h-5 w-5" />
                <span className="text-[11px] font-semibold">LIVE</span>
              </div>
              <div className="mt-3">
                <div className="text-sm font-bold text-white">
                  {pick("추출 타이머", "Brew Timer")}
                </div>
                <div className="text-[11px] text-orange-200/80">
                  {pick("비율 계산 · 단계 알림", "Ratio Calc · Step Alerts")}
                </div>
              </div>
            </button>

            <Link
              href="/bean-map"
              className="flex flex-col justify-between rounded-2xl border border-emerald-400/30 bg-emerald-950/60 p-4 transition hover:bg-emerald-900/70 min-w-[155px]"
            >
              <div className="flex items-center justify-between text-emerald-300">
                <Globe2 className="h-5 w-5" />
                <span className="text-xs font-semibold">
                  {stats.originCount} {pick("산지", "Origins")}
                </span>
              </div>
              <div className="mt-3">
                <div className="text-sm font-bold text-white">
                  {pick("전 세계 원두 지도", "Global Bean Map")}
                </div>
                <div className="text-[11px] text-emerald-200/80">
                  {pick("산지·농장 위성 도감", "Origins & Real Farms")}
                </div>
              </div>
            </Link>

            <Link
              href="/cafe-map"
              className="flex flex-col justify-between rounded-2xl border border-amber-400/30 bg-amber-950/60 p-4 transition hover:bg-amber-900/70 min-w-[155px]"
            >
              <div className="flex items-center justify-between text-amber-300">
                <MapPin className="h-5 w-5" />
                <span className="text-xs font-semibold">
                  {stats.cafeCount.toLocaleString()} {pick("카페", "Cafes")}
                </span>
              </div>
              <div className="mt-3">
                <div className="text-sm font-bold text-white">
                  {pick("전 세계 카페 지도", "Global Cafe Map")}
                </div>
                <div className="text-[11px] text-amber-200/80">
                  {pick("245개국 실시간 탐색", "245 Countries Live")}
                </div>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Home Cafe Feed Section */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <h2 className="text-xl font-bold text-espresso">
                {pick("홈카페 브루잉 피드", "Home Cafe Brewing Feed")}
              </h2>
              <p className="text-xs text-[#7c6d63]">
                {pick(
                  "커뮤니티 브루어들의 추출 레시피와 장비 세팅을 타이머로 바로 따라 내려보세요",
                  "Follow community brew recipes and gear setups with the built-in live timer"
                )}
              </p>
            </div>
            <div className="inline-flex rounded-full border border-border-subtle bg-surface p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setFeedScope("all")}
                className={`rounded-full px-3 py-1 transition ${
                  feedScope === "all"
                    ? "bg-espresso text-amber-50"
                    : "text-[#6e6056] hover:text-espresso"
                }`}
              >
                {pick("전체 피드", "All Posts")}
              </button>
              <button
                type="button"
                onClick={() => setFeedScope("following")}
                className={`rounded-full px-3 py-1 transition ${
                  feedScope === "following"
                    ? "bg-espresso text-amber-50"
                    : "text-[#6e6056] hover:text-espresso"
                }`}
              >
                {pick("팔로잉", "Following")} (
                {Object.values(followingIds).filter(Boolean).length})
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_METHODS.map((tab) => {
              const active = selectedMethod === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setSelectedMethod(tab.value)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-espresso text-amber-50"
                      : "border border-border-subtle bg-surface text-[#5f5248] hover:bg-surface-muted"
                  }`}
                >
                  {pick(tab.labelKo, tab.labelEn)}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                if (showComposer) {
                  resetComposer();
                  setShowComposer(false);
                } else {
                  resetComposer();
                  setShowComposer(true);
                }
              }}
              className="ml-1 inline-flex items-center gap-1 rounded-full bg-caramel px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#9c4c13]"
            >
              {showComposer ? (
                <X className="h-3.5 w-3.5" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              {showComposer
                ? pick("닫기", "Close")
                : pick("레시피 작성", "Share Recipe")}
            </button>
          </div>
        </div>

        {postNotice && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>{postNotice}</span>
          </div>
        )}

        {/* Home Cafe Recipe Composer */}
        {showComposer && (
          <form
            id="homecafe-composer"
            onSubmit={handleCreatePost}
            className="rounded-3xl border border-border-subtle bg-surface p-6 shadow-sm space-y-4"
          >
            <h3 className="text-base font-bold text-espresso">
              {editingPostId
                ? pick("홈카페 레시피 수정", "Edit Brew Recipe")
                : pick("새 홈카페 브루잉 레시피 공유", "Share a New Brew Recipe")}
            </h3>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="sm:col-span-2 lg:col-span-1">
                <label className="mb-1 block text-xs font-semibold text-[#5f5248]">
                  {pick("제목 *", "Title *")}
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={pick(
                    "예: 에티오피아 예가체프 V60 클린 추출",
                    "e.g. Ethiopia Yirgacheffe V60 Clean Pour"
                  )}
                  className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 text-xs outline-none focus:border-caramel"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5f5248]">
                  {pick("추출 방식", "Brew Method")}
                </label>
                <select
                  value={brewMethod}
                  onChange={(e) => setBrewMethod(e.target.value as BrewMethod)}
                  className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 text-xs outline-none focus:border-caramel"
                >
                  {(Object.keys(BREW_METHOD_I18N) as BrewMethod[]).map(
                    (val) => (
                      <option key={val} value={val}>
                        {getBrewMethodLabel(val, locale)}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5f5248]">
                  {pick(
                    "사용한 원두 기록 연결 (선택)",
                    "Link Bean Tasting Log (Optional)"
                  )}
                </label>
                <select
                  value={beanLogId}
                  onChange={(e) => setBeanLogId(e.target.value)}
                  className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 text-xs outline-none focus:border-caramel"
                >
                  <option value="">{pick("연결 안 함", "None")}</option>
                  {beanLogs.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bean_name} ({b.roaster_name})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#5f5248]">
                  {pick("원두량 (g)", "Dose (g)")}
                </label>
                <input
                  type="number"
                  value={doseG}
                  onChange={(e) => setDoseG(e.target.value)}
                  className="w-full rounded-xl border border-border-subtle bg-background px-3 py-1.5 text-xs outline-none focus:border-caramel"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#5f5248]">
                  {pick("물량 (ml)", "Water (ml)")}
                </label>
                <input
                  type="number"
                  value={waterMl}
                  onChange={(e) => setWaterMl(e.target.value)}
                  className="w-full rounded-xl border border-border-subtle bg-background px-3 py-1.5 text-xs outline-none focus:border-caramel"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#5f5248]">
                  {pick("물 온도 (°C)", "Water Temp (°C)")}
                </label>
                <input
                  type="number"
                  value={waterTempC}
                  onChange={(e) => setWaterTempC(e.target.value)}
                  className="w-full rounded-xl border border-border-subtle bg-background px-3 py-1.5 text-xs outline-none focus:border-caramel"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#5f5248]">
                  {pick("추출 시간 (초)", "Total Time (sec)")}
                </label>
                <input
                  type="number"
                  value={totalTimeSec}
                  onChange={(e) => setTotalTimeSec(e.target.value)}
                  className="w-full rounded-xl border border-border-subtle bg-background px-3 py-1.5 text-xs outline-none focus:border-caramel"
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="mb-1 block text-[11px] font-semibold text-[#5f5248]">
                  {pick("분쇄도", "Grind Size")}
                </label>
                <input
                  type="text"
                  value={grindSize}
                  onChange={(e) => setGrindSize(e.target.value)}
                  placeholder={pick("C40 24클릭", "C40 24 clicks")}
                  className="w-full rounded-xl border border-border-subtle bg-background px-3 py-1.5 text-xs outline-none focus:border-caramel"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5f5248]">
                {pick("사용 장비 (쉼표로 구분)", "Brewing Gear (comma-separated)")}
              </label>
              <input
                type="text"
                value={gearInput}
                onChange={(e) => setGearInput(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 text-xs outline-none focus:border-caramel"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#5f5248]">
                {pick(
                  "홈카페 사진 (최대 3장 · 자동 WebP 압축)",
                  "Photos (up to 3 · auto WebP compression)"
                )}
              </label>
              <ImageUploader
                bucket="homecafe-photos"
                value={postPhotos}
                onChange={setPostPhotos}
                maxFiles={3}
                label={pick("사진 추가", "Add Photo")}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5f5248]">
                {pick("추출 노트 & 팁 *", "Brew Notes & Tips *")}
              </label>
              <textarea
                rows={3}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={pick(
                  "푸어링 패턴, 맛의 변화, 추천 팁을 공유해 보세요.",
                  "Share your pouring pattern, tasting impressions, and tips."
                )}
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 text-xs outline-none focus:border-caramel"
              />
            </div>

            {postError && (
              <p className="text-xs font-medium text-red-600">{postError}</p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  resetComposer();
                  setShowComposer(false);
                }}
                className="rounded-xl border border-border-subtle px-4 py-2 text-xs font-semibold text-[#5f5248]"
              >
                {pick("취소", "Cancel")}
              </button>
              <button
                type="submit"
                disabled={submittingPost}
                className="rounded-xl bg-espresso px-5 py-2 text-xs font-semibold text-amber-50 hover:bg-espresso/90 disabled:opacity-60"
              >
                {submittingPost
                  ? pick("저장 중...", "Saving...")
                  : editingPostId
                    ? pick("수정 저장", "Save Changes")
                    : pick("레시피 등록", "Publish Recipe")}
              </button>
            </div>
          </form>
        )}

        {/* Recipe Cards Grid */}
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {visiblePosts.map((rawPost) => {
            const post = localizeSamplePost(rawPost, locale);
            const liked = Boolean(likedIds[post.id]);
            const saved = Boolean(savedIds[post.id]);
            const commentsOpen = openCommentsPostId === post.id;
            const postComments = commentsByPost[post.id] ?? [];

            return (
              <article
                key={post.id}
                className="flex flex-col justify-between rounded-3xl border border-border-subtle bg-surface p-5 shadow-xs transition hover:shadow-md"
              >
                <div className="space-y-4">
                  {/* Author & Brew Method */}
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/users/${post.user_id}`}
                      className="group flex items-center gap-2.5 min-w-0"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-muted text-xs font-bold text-espresso group-hover:bg-caramel/15 group-hover:text-caramel transition">
                        {post.author_name.slice(0, 2)}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-espresso group-hover:text-caramel group-hover:underline">
                          {post.author_name}
                        </div>
                        <div className="truncate text-[11px] text-[#8a7c71]">
                          @{post.author_username}
                        </div>
                      </div>
                    </Link>
                    <div className="flex items-center gap-1.5">
                      {(!user || user.id !== post.user_id) && (
                        <button
                          type="button"
                          onClick={() => handleToggleFollow(post.user_id)}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                            followingIds[post.user_id]
                              ? "border border-origin/30 bg-origin/10 text-origin"
                              : "border border-border-subtle bg-background text-espresso hover:bg-surface-muted"
                          }`}
                        >
                          {followingIds[post.user_id] ? (
                            <>
                              <UserCheck className="h-3 w-3" />
                              {pick("팔로잉", "Following")}
                            </>
                          ) : (
                            <>
                              <UserPlus className="h-3 w-3" />
                              {pick("팔로우", "Follow")}
                            </>
                          )}
                        </button>
                      )}
                      <span className="rounded-full bg-caramel/10 px-2.5 py-1 text-[11px] font-semibold text-caramel">
                        {getBrewMethodLabel(post.brew_method, locale)}
                      </span>
                    </div>
                  </div>

                  {/* Title & Linked Bean */}
                  {post.photos.length > 0 && (
                    <div
                      className={`grid gap-1.5 overflow-hidden rounded-2xl ${
                        post.photos.length === 1
                          ? "grid-cols-1"
                          : post.photos.length === 2
                            ? "grid-cols-2"
                            : "grid-cols-3"
                      }`}
                    >
                      {post.photos.map((photoUrl, idx) => (
                        <div
                          key={`${photoUrl}-${idx}`}
                          className="h-36 overflow-hidden rounded-xl border border-border-subtle bg-surface-muted"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photoUrl}
                            alt={`${post.title} 사진 ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    {post.bean_summary && (
                      <div className="inline-flex items-center gap-1 rounded-lg bg-origin/10 px-2 py-0.5 text-[11px] font-medium text-origin">
                        <Flame className="h-3 w-3" />
                        {post.bean_summary}
                      </div>
                    )}
                    <h3 className="text-base font-bold leading-snug text-espresso">
                      {post.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#5f5248] line-clamp-3">
                      {post.content}
                    </p>
                  </div>

                  {/* Recipe Quick Metrics */}
                  <div className="grid grid-cols-3 gap-2 rounded-2xl bg-background p-3 text-center">
                    <div>
                      <div className="flex items-center justify-center gap-1 text-[10px] text-[#7c6d63]">
                        <Scale className="h-3 w-3" />
                        {pick("원두 / 물", "Dose / Water")}
                      </div>
                      <div className="mt-0.5 text-xs font-bold text-espresso">
                        {post.recipe.dose_g ?? "-"}g /{" "}
                        {post.recipe.water_ml ?? "-"}ml
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-center gap-1 text-[10px] text-[#7c6d63]">
                        <Thermometer className="h-3 w-3" />
                        {pick("물 온도", "Temp")}
                      </div>
                      <div className="mt-0.5 text-xs font-bold text-espresso">
                        {post.recipe.water_temp_c
                          ? `${post.recipe.water_temp_c}°C`
                          : "-"}
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-center gap-1 text-[10px] text-[#7c6d63]">
                        <Clock className="h-3 w-3" />
                        {pick("추출 시간", "Time")}
                      </div>
                      <div className="mt-0.5 text-xs font-bold text-espresso">
                        {formatSeconds(post.recipe.total_time_sec)}
                      </div>
                    </div>
                  </div>

                  {/* Pour Steps Preview */}
                  {post.recipe.steps && post.recipe.steps.length > 0 && (
                    <div className="space-y-1.5 border-l-2 border-border-subtle pl-3">
                      {post.recipe.steps.map((step, idx) => (
                        <div
                          key={idx}
                          className="flex items-baseline justify-between gap-2 text-[11px]"
                        >
                          <span className="font-mono font-semibold text-caramel">
                            {formatSeconds(step.at_sec)}
                          </span>
                          <span className="flex-1 text-[#5f5248]">
                            {step.note}
                          </span>
                          {step.pour_ml > 0 && (
                            <span className="font-semibold text-espresso">
                              +{step.pour_ml}ml
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Gear Tags */}
                  {post.gear_tags.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Wrench className="h-3 w-3 text-[#8a7c71]" />
                      {post.gear_tags.map((gear) => (
                        <span
                          key={gear}
                          className="rounded-md bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-[#5f5248]"
                        >
                          {gear}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Actions Footer + Inline Comments */}
                <div className="mt-4 border-t border-border-subtle pt-3 space-y-3">
                  <div className="flex items-center justify-between text-xs text-[#6e6056]">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleToggleLike(post.id)}
                        className={`inline-flex items-center gap-1 font-medium transition ${
                          liked ? "text-rose-600" : "hover:text-espresso"
                        }`}
                      >
                        <Heart
                          className={`h-4 w-4 ${liked ? "fill-rose-600" : ""}`}
                        />
                        <span>{post.like_count}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleComments(post.id)}
                        className={`inline-flex items-center gap-1 font-medium transition ${
                          commentsOpen ? "text-espresso" : "hover:text-espresso"
                        }`}
                      >
                        <MessageCircle className="h-4 w-4" />
                        <span>{post.comment_count}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setTimerPost({
                            key: post.id,
                            title: post.title,
                            brewMethod: post.brew_method,
                            recipe: post.recipe,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-full bg-caramel/12 px-2.5 py-1 text-[11px] font-semibold text-caramel transition hover:bg-caramel/20"
                      >
                        <Timer className="h-3.5 w-3.5" />
                        {pick("타이머", "Timer")}
                      </button>
                    </div>

                    <div className="flex items-center gap-2.5">
                      {user && user.id === post.user_id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleStartEditPost(post)}
                            aria-label={pick("레시피 수정", "Edit recipe")}
                            title={pick("수정", "Edit")}
                            className="text-[#8a7c71] transition hover:text-espresso"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeletePost(post.id)}
                            aria-label={pick("레시피 삭제", "Delete recipe")}
                            title={pick("삭제", "Delete")}
                            className="text-[#8a7c71] transition hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      ) : (
                        <ReportButton targetType="post" targetId={post.id} label="" />
                      )}
                      <button
                        type="button"
                        onClick={() => handleToggleSave(post.id)}
                        aria-label={pick("레시피 저장", "Save recipe")}
                        className={`inline-flex items-center gap-1 font-medium transition ${
                          saved ? "text-caramel" : "hover:text-espresso"
                        }`}
                      >
                        <Bookmark
                          className={`h-4 w-4 ${saved ? "fill-caramel" : ""}`}
                        />
                        <span>
                          {saved
                            ? pick("저장됨", "Saved")
                            : pick("저장", "Save")}
                        </span>
                      </button>
                    </div>
                  </div>

                  {commentsOpen && (
                    <div className="space-y-2 rounded-2xl bg-background p-3">
                      {postComments.length === 0 ? (
                        <p className="text-[11px] text-[#8a7c71]">
                          {pick("첫 번째 댓글을 남겨보세요.", "Be the first to comment.")}
                        </p>
                      ) : (
                        <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                          {postComments.map((c) => (
                            <div key={c.id} className="text-xs">
                              <span className="font-semibold text-espresso mr-1.5">
                                {c.author_name}
                              </span>
                              <span className="text-[#5f5248]">{c.content}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      <form
                        onSubmit={(e) => handleAddComment(e, post.id)}
                        className="flex items-center gap-1.5"
                      >
                        <input
                          type="text"
                          value={commentDraft}
                          onChange={(e) => setCommentDraft(e.target.value)}
                          placeholder={pick("댓글 입력...", "Write a comment...")}
                          className="flex-1 rounded-full border border-border-subtle bg-surface px-3 py-1.5 text-xs outline-none focus:border-caramel"
                        />
                        <button
                          type="submit"
                          disabled={submittingComment}
                          aria-label={pick("댓글 등록", "Post comment")}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-espresso text-amber-50 hover:bg-espresso/90 disabled:opacity-60"
                        >
                          <Send className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
        {visiblePosts.length === 0 && (
          <div className="rounded-3xl border border-dashed border-border-subtle bg-surface p-10 text-center text-xs text-[#7c6d63]">
            {feedScope === "following"
              ? pick(
                  "아직 팔로우한 브루어의 레시피가 없습니다. 전체 피드에서 마음에 드는 브루어를 팔로우해 보세요!",
                  "No recipes from brewers you follow yet. Follow your favorite brewers in All Posts!"
                )
              : pick(
                  "선택한 추출 방식에 등록된 레시피가 아직 없습니다.",
                  "No recipes found for this brew method yet."
                )}
          </div>
        )}
      </section>

      {timerPost && (
        <BrewTimerModal
          key={timerPost.key}
          open={Boolean(timerPost)}
          title={timerPost.title}
          brewMethod={timerPost.brewMethod}
          recipe={timerPost.recipe}
          onClose={() => setTimerPost(null)}
        />
      )}
    </div>
  );
}
