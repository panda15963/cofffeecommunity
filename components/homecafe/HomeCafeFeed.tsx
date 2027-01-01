"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Award,
  BookOpen,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Coffee,
  Coins,
  Flame,
  Globe2,
  Heart,
  HelpCircle,
  Image as ImageIcon,
  LayoutGrid,
  List,
  MapPin,
  Megaphone,
  MessageCircle,
  MessageSquare,
  Pencil,
  PenSquare,
  Scale,
  Search,
  Send,
  Share2,
  Sparkles,
  Thermometer,
  Timer,
  Trash2,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Wrench,
  X,
} from "lucide-react";
import {
  acceptQaAnswerAction,
  tipPostAuthorAction,
} from "@/app/actions/economy";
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
import { DailyCheckinCard } from "@/components/economy/DailyCheckinCard";
import { BrewTimerModal } from "@/components/homecafe/BrewTimerModal";
import { ImageUploader } from "@/components/ui/ImageUploader";
import { ReportButton } from "@/components/ui/ReportButton";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { formatSeconds } from "@/lib/domain/constants";
import {
  BEAN_REWARD_RULES,
  resolveBrewerTier,
  type BeanEconomySnapshot,
  type LeaderboardBrewer,
} from "@/lib/economy/beansEconomy";
import { useLocale } from "@/lib/i18n/LocaleContext";
import {
  BREW_METHOD_I18N,
  getBrewMethodLabel,
  localizeSamplePost,
} from "@/lib/i18n/translations";
import type {
  BeanLog,
  BrewMethod,
  BrewRecipe,
  CommunityBoardCategory,
  HomeCafePost,
} from "@/lib/domain/types";

interface HomeCafeFeedProps {
  initialPosts: HomeCafePost[];
  beanLogs: BeanLog[];
  initialLikedPostIds?: string[];
  initialSavedPostIds?: string[];
  initialFollowingUserIds?: string[];
  economySnapshot?: BeanEconomySnapshot | null;
  leaderboard?: LeaderboardBrewer[];
  stats: {
    beanCount: number;
    originCount: number;
    cafeCount: number;
  };
}

type BoardFilter = "all" | "popular" | "following" | CommunityBoardCategory;
type SortMode = "latest" | "popular" | "comments";
type ViewMode = "list" | "album";

interface BoardMeta {
  id: CommunityBoardCategory;
  labelKo: string;
  labelEn: string;
  shortKo: string;
  shortEn: string;
  descKo: string;
  descEn: string;
  placeholderTitleKo: string;
  placeholderTitleEn: string;
  placeholderBodyKo: string;
  placeholderBodyEn: string;
  badgeClass: string;
  icon: typeof MessageSquare;
}

const COMMUNITY_BOARDS: BoardMeta[] = [
  {
    id: "free",
    labelKo: "자유수다 · 오늘의 커피",
    labelEn: "Coffee Lounge",
    shortKo: "자유수다",
    shortEn: "Lounge",
    descKo: "오늘 마신 커피 한 잔, 일상 커피 이야기를 편하게 나눠요.",
    descEn: "Chat casually about today's cup and daily coffee moments.",
    placeholderTitleKo: "예: 오늘 아침 첫 잔, 다들 어떤 커피 드셨나요?",
    placeholderTitleEn: "e.g. What's in your cup this morning?",
    placeholderBodyKo:
      "오늘 마신 커피 맛, 기분, 가벼운 커피 수다를 편하게 적어 보세요.",
    placeholderBodyEn: "Share today's coffee story or casual thoughts...",
    badgeClass:
      "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200",
    icon: MessageSquare,
  },
  {
    id: "question",
    labelKo: "질문 · 입문 Q&A",
    labelEn: "Questions & Q&A",
    shortKo: "질문/Q&A",
    shortEn: "Q&A",
    descKo: "원두 고르기, 추출 고민, 장비 추천 등 궁금한 점을 물어보세요.",
    descEn: "Ask anything about beans, brewing troubles, or beginner gear.",
    placeholderTitleKo: "예: 핸드드립 입문용 그라인더 추천 부탁드려요!",
    placeholderTitleEn: "e.g. Any beginner grinder recommendations?",
    placeholderBodyKo:
      "평소 즐기는 커피 스타일이나 궁금한 점을 편하게 적어 주시면 카페 회원들이 답해 드려요.",
    placeholderBodyEn: "Describe your taste or question for the community...",
    badgeClass:
      "border-sky-500/30 bg-sky-500/10 text-sky-800 dark:text-sky-200",
    icon: HelpCircle,
  },
  {
    id: "review",
    labelKo: "원두 · 카페 추천",
    labelEn: "Beans & Cafes",
    shortKo: "원두·카페",
    shortEn: "Picks",
    descKo: "맛있게 마신 원두, 분위기 좋은 동네 카페·로스터리를 공유해요.",
    descEn: "Recommend favorite roasters, beans, and neighborhood cafes.",
    placeholderTitleKo: "예: 성수동 조용히 필터커피 마시기 좋은 로스터리 후기",
    placeholderTitleEn: "e.g. Cozy specialty roastery recommendation",
    placeholderBodyKo:
      "방문한 카페 분위기나 추천 메뉴, 맛있게 마신 원두 후기를 들려주세요.",
    placeholderBodyEn: "Share what stood out about the cafe or beans...",
    badgeClass:
      "border-origin/30 bg-origin/10 text-origin",
    icon: MapPin,
  },
  {
    id: "gear",
    labelKo: "장비 · 셋업 자랑",
    labelEn: "Gear & Setups",
    shortKo: "장비·셋업",
    shortEn: "Gear",
    descKo: "내 홈카페 공간, 드리퍼·그라인더·머신 사용 후기를 나눠요.",
    descEn: "Show off your coffee bar setup, grinders, drippers, and machines.",
    placeholderTitleKo: "예: 주말에 정리한 작은 홈카페 커피바 공유해요",
    placeholderTitleEn: "e.g. My compact weekend home coffee bar setup",
    placeholderBodyKo:
      "사용 중인 장비 조합이나 장단점, 공간 꾸미기 팁을 자유롭게 나눠보세요.",
    placeholderBodyEn: "Tell us about your setup or gear impressions...",
    badgeClass:
      "border-purple-500/30 bg-purple-500/10 text-purple-800 dark:text-purple-200",
    icon: Wrench,
  },
  {
    id: "recipe",
    labelKo: "추출 레시피",
    labelEn: "Brew Recipes",
    shortKo: "레시피",
    shortEn: "Recipe",
    descKo: "나만의 브루잉 비율·온도·푸어링 레시피를 공유하고 타이머로 따라 내려요.",
    descEn: "Share brewing ratios, temperatures, and follow along with the timer.",
    placeholderTitleKo: "예: 에티오피아 게뎁 V60 3단 추출 레시피",
    placeholderTitleEn: "e.g. Ethiopia Gedeb V60 3-pour recipe",
    placeholderBodyKo:
      "추출 포인트나 맛의 특징을 적어 주세요. 아래에서 원두량·물량·온도도 함께 첨부할 수 있어요.",
    placeholderBodyEn: "Share your brewing notes and pouring tips...",
    badgeClass:
      "border-caramel/30 bg-caramel/10 text-caramel",
    icon: Coffee,
  },
];

function hasBrewSpecs(recipe: BrewRecipe | undefined | null): boolean {
  if (!recipe) return false;
  return Boolean(
    recipe.dose_g ||
      recipe.water_ml ||
      recipe.water_temp_c ||
      recipe.total_time_sec ||
      recipe.grind_size
  );
}

function resolvePostCategory(post: HomeCafePost): CommunityBoardCategory {
  if (post.recipe?.category) {
    return post.recipe.category;
  }
  return hasBrewSpecs(post.recipe) ? "recipe" : "free";
}

function getBoardMeta(category: CommunityBoardCategory): BoardMeta {
  return (
    COMMUNITY_BOARDS.find((b) => b.id === category) ?? COMMUNITY_BOARDS[0]
  );
}

function formatBoardDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (match) {
    return `${match[2]}.${match[3]}`;
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  return `${mm}.${dd}`;
}

export function HomeCafeFeed({
  initialPosts,
  beanLogs,
  initialLikedPostIds = [],
  initialSavedPostIds = [],
  initialFollowingUserIds = [],
  economySnapshot = null,
  leaderboard = [],
  stats,
}: HomeCafeFeedProps) {
  const router = useRouter();
  const { user, openLoginModal } = useLoginModal();
  const { locale, isEn, pick } = useLocale();

  const [posts, setPosts] = useState<HomeCafePost[]>(initialPosts);
  const [activeBoard, setActiveBoard] = useState<BoardFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("latest");
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [showWelcomeNotice, setShowWelcomeNotice] = useState(true);

  const [likedIds, setLikedIds] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(initialLikedPostIds.map((id) => [id, true]))
  );
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(initialSavedPostIds.map((id) => [id, true]))
  );
  const [followingIds, setFollowingIds] = useState<Record<string, boolean>>(
    () => Object.fromEntries(initialFollowingUserIds.map((id) => [id, true]))
  );

  // Active Article Reader Modal state (Naver Cafe post reading experience)
  const [readingPostId, setReadingPostId] = useState<string | null>(null);

  // Interactive Brew Timer & Ratio Calculator Modal state
  const [timerPost, setTimerPost] = useState<{
    key: string;
    title: string;
    brewMethod: BrewMethod;
    recipe: HomeCafePost["recipe"];
  } | null>(null);

  // Comments state per post
  const [commentsByPost, setCommentsByPost] = useState<
    Record<string, PostCommentItem[]>
  >({});
  const [loadingCommentsPostId, setLoadingCommentsPostId] = useState<
    string | null
  >(null);
  const [commentDraft, setCommentDraft] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);

  // Composer Modal state
  const [showComposer, setShowComposer] = useState(false);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [boardCategory, setBoardCategory] =
    useState<CommunityBoardCategory>("free");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [attachRecipe, setAttachRecipe] = useState(false);
  const [brewMethod, setBrewMethod] = useState<BrewMethod>("pour_over");
  const [beanLogId, setBeanLogId] = useState("");
  const [doseG, setDoseG] = useState("");
  const [waterMl, setWaterMl] = useState("");
  const [waterTempC, setWaterTempC] = useState("");
  const [totalTimeSec, setTotalTimeSec] = useState("");
  const [grindSize, setGrindSize] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [postPhotos, setPostPhotos] = useState<string[]>([]);
  const [submittingPost, setSubmittingPost] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);
  const [boardError, setBoardError] = useState<string | null>(null);
  const [postNotice, setPostNotice] = useState<string | null>(null);
  const [tippedPostIds, setTippedPostIds] = useState<Record<string, boolean>>(
    () =>
      Object.fromEntries(
        (economySnapshot?.tippedPostIds ?? []).map((id) => [id, true])
      )
  );
  const [tippingPostId, setTippingPostId] = useState<string | null>(null);
  const [acceptingCommentId, setAcceptingCommentId] = useState<string | null>(
    null
  );
  const [copiedPostId, setCopiedPostId] = useState<string | null>(null);
  const [readerFeedback, setReaderFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const deepLinkCheckedRef = useRef(false);

  const displayLeaderboard = useMemo<LeaderboardBrewer[]>(() => {
    if (leaderboard.length > 0) return leaderboard;
    const map = new Map<
      string,
      {
        displayName: string;
        username: string;
        avatarUrl: string | null;
        posts: number;
        points: number;
      }
    >();
    for (const p of posts) {
      const cur = map.get(p.user_id) ?? {
        displayName: p.author_name,
        username: p.author_username,
        avatarUrl: p.author_avatar_url ?? null,
        posts: 0,
        points: 0,
      };
      cur.posts += 1;
      cur.points += BEAN_REWARD_RULES.post + p.like_count * 5;
      map.set(p.user_id, cur);
    }
    return Array.from(map.entries())
      .map(([userId, item]) => ({
        userId,
        displayName: item.displayName,
        username: item.username,
        avatarUrl: item.avatarUrl,
        points: item.points,
        postsCount: item.posts,
        beanLogsCount: 0,
        commentsCount: 0,
        tier: resolveBrewerTier(item.points).tier,
      }))
      .sort((a, b) => b.points - a.points)
      .slice(0, 5);
  }, [leaderboard, posts]);

  function handleSelectBoard(next: BoardFilter) {
    setActiveBoard(next);
    if (next === "popular") {
      setSortMode("popular");
    } else if (activeBoard === "popular") {
      setSortMode("latest");
    }
  }

  const syncPostQueryParam = useCallback((postId: string | null) => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (postId) {
      url.searchParams.set("post", postId);
    } else {
      url.searchParams.delete("post");
    }
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  }, []);

  const closePostReader = useCallback(() => {
    setReadingPostId(null);
    setReaderFeedback(null);
    syncPostQueryParam(null);
  }, [syncPostQueryParam]);

  // Close topmost open modal on Escape
  useEffect(() => {
    if (!timerPost && !readingPostId && !showComposer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (timerPost) {
          setTimerPost(null);
        } else if (showComposer) {
          setShowComposer(false);
          setEditingPostId(null);
        } else if (readingPostId) {
          closePostReader();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [timerPost, readingPostId, showComposer, closePostReader]);

  const boardCounts = useMemo(() => {
    const counts: Record<CommunityBoardCategory, number> = {
      free: 0,
      question: 0,
      review: 0,
      gear: 0,
      recipe: 0,
    };
    for (const p of posts) {
      counts[resolvePostCategory(p)] += 1;
    }
    return counts;
  }, [posts]);

  const visiblePosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = posts.filter((rawPost) => {
      const post = localizeSamplePost(rawPost, locale);
      if (activeBoard === "following" && !followingIds[post.user_id]) {
        return false;
      }
      if (
        activeBoard !== "all" &&
        activeBoard !== "popular" &&
        activeBoard !== "following" &&
        resolvePostCategory(post) !== activeBoard
      ) {
        return false;
      }
      if (q) {
        const haystack = [
          post.title,
          post.content,
          post.author_name,
          post.author_username,
          post.bean_summary ?? "",
          ...post.gear_tags,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...filtered];
    if (sortMode === "popular") {
      sorted.sort(
        (a, b) =>
          b.like_count * 2 +
          b.comment_count -
          (a.like_count * 2 + a.comment_count)
      );
    } else if (sortMode === "comments") {
      sorted.sort((a, b) => b.comment_count - a.comment_count);
    } else {
      sorted.sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }

    return sorted;
  }, [posts, locale, activeBoard, followingIds, searchQuery, sortMode]);

  const readingPost = useMemo(() => {
    if (!readingPostId) return null;
    const found = posts.find((p) => p.id === readingPostId);
    return found ? localizeSamplePost(found, locale) : null;
  }, [posts, readingPostId, locale]);

  const openPostReader = useCallback(
    async (postId: string) => {
      setReadingPostId(postId);
      setCommentDraft("");
      setReaderFeedback(null);
      syncPostQueryParam(postId);

      if (commentsByPost[postId]) return;

      setLoadingCommentsPostId(postId);
      const res = await getPostCommentsAction(postId);
      setLoadingCommentsPostId((cur) => (cur === postId ? null : cur));
      if (res.ok && res.data) {
        setCommentsByPost((prev) => ({ ...prev, [postId]: res.data ?? [] }));
      }
    },
    [commentsByPost, syncPostQueryParam]
  );

  // Auto-open shared deep-link `/?post=<id>` on initial page load
  useEffect(() => {
    if (deepLinkCheckedRef.current || typeof window === "undefined") return;
    deepLinkCheckedRef.current = true;
    const sharedPostId = new URLSearchParams(window.location.search).get("post");
    if (!sharedPostId) return;
    if (initialPosts.some((p) => p.id === sharedPostId)) {
      queueMicrotask(() => {
        void openPostReader(sharedPostId);
      });
    }
  }, [initialPosts, openPostReader]);

  async function handleSharePost(post: HomeCafePost) {
    if (typeof window === "undefined") return;
    const shareUrl = `${window.location.origin}/?post=${encodeURIComponent(post.id)}`;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: post.title,
          text: post.content.slice(0, 90),
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedPostId(post.id);
      setReaderFeedback({
        type: "ok",
        text: pick(
          "게시글 공유 링크를 복사했습니다!",
          "Shareable post link copied!"
        ),
      });
      window.setTimeout(() => {
        setCopiedPostId((cur) => (cur === post.id ? null : cur));
      }, 2400);
    } catch {
      setReaderFeedback({
        type: "err",
        text: pick(
          "링크 복사에 실패했습니다. 주소창의 URL을 복사해 주세요.",
          "Could not copy link. Copy the URL from your address bar."
        ),
      });
    }
  }

  async function handleTipPost(postId: string) {
    if (!user) {
      openLoginModal();
      return;
    }
    setTippingPostId(postId);
    setReaderFeedback(null);
    const res = await tipPostAuthorAction(postId);
    setTippingPostId(null);

    if (res.requiresAuth) {
      openLoginModal();
      return;
    }
    if (!res.ok || !res.data) {
      setReaderFeedback({
        type: "err",
        text: res.error ?? pick("원두 선물에 실패했습니다.", "Failed to send tip."),
      });
      return;
    }

    const nextTipTotal = res.data.postTipTotal;
    setTippedPostIds((prev) => ({ ...prev, [postId]: true }));
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, recipe: { ...p.recipe, tip_beans: nextTipTotal } }
          : p
      )
    );
    setReaderFeedback({
      type: "ok",
      text: pick(
        `작성자에게 ${BEAN_REWARD_RULES.postTipAmount} 원두를 응원 선물했습니다!`,
        `Sent ${BEAN_REWARD_RULES.postTipAmount} Beans to the author!`
      ),
    });
    router.refresh();
  }

  async function handleAcceptQaAnswer(postId: string, commentId: string) {
    if (!user) {
      openLoginModal();
      return;
    }
    setAcceptingCommentId(commentId);
    setReaderFeedback(null);
    const res = await acceptQaAnswerAction(postId, commentId);
    setAcceptingCommentId(null);

    if (res.requiresAuth) {
      openLoginModal();
      return;
    }
    if (!res.ok || !res.data) {
      setReaderFeedback({
        type: "err",
        text:
          res.error ??
          pick("답변 채택에 실패했습니다.", "Failed to accept answer."),
      });
      return;
    }

    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              recipe: {
                ...p.recipe,
                accepted_comment_id: res.data?.acceptedCommentId ?? commentId,
              },
            }
          : p
      )
    );
    setReaderFeedback({
      type: "ok",
      text: pick(
        `답변을 채택했습니다! 답변자에게 +${BEAN_REWARD_RULES.qaAccepted} 원두, 작성자에게 +${BEAN_REWARD_RULES.qaAuthorThankYou} 원두가 적립되었습니다.`,
        `Answer accepted! +${BEAN_REWARD_RULES.qaAccepted} Beans awarded to the helper and +${BEAN_REWARD_RULES.qaAuthorThankYou} to you.`
      ),
    });
    router.refresh();
  }

  function handleOpenStandaloneCalculator() {
    setTimerPost({
      key: `standalone-calc-${Date.now()}`,
      title: pick("나만의 추출 비율 계산기", "Brew Ratio Calculator"),
      brewMethod: "pour_over",
      recipe: {
        dose_g: 15,
        water_ml: 240,
        water_temp_c: 92,
        total_time_sec: 150,
      },
    });
  }

  async function handleToggleFollow(targetUserId: string) {
    const currentlyFollowing = Boolean(followingIds[targetUserId]);
    setFollowingIds((prev) => ({
      ...prev,
      [targetUserId]: !currentlyFollowing,
    }));

    const res = await toggleFollowUserAction(targetUserId, currentlyFollowing);
    if (res.requiresAuth || !res.ok) {
      setFollowingIds((prev) => ({
        ...prev,
        [targetUserId]: currentlyFollowing,
      }));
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
      if (res.requiresAuth) {
        openLoginModal();
      }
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
    if (res.requiresAuth || !res.ok) {
      setSavedIds((prev) => ({ ...prev, [postId]: currentlySaved }));
      if (res.requiresAuth) {
        openLoginModal();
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

    if (!res.ok) return;

    const newComment: PostCommentItem = res.data ?? {
      id: `local-comment-${commentDraft.length}-${postId}`,
      post_id: postId,
      user_id: user?.id ?? "demo-user",
      author_name:
        (user?.user_metadata?.full_name as string | undefined) ??
        user?.email?.split("@")[0] ??
        pick("내 댓글", "Me"),
      author_avatar_url:
        (user?.user_metadata?.avatar_url as string | undefined) ?? null,
      content: commentDraft.trim(),
      created_at: new Date().toISOString(),
    };

    setCommentsByPost((prev) => ({
      ...prev,
      [postId]: [...(prev[postId] ?? []), newComment],
    }));
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, comment_count: p.comment_count + 1 } : p
      )
    );
    setCommentDraft("");
  }

  function resetComposerForm(defaultCategory: CommunityBoardCategory = "free") {
    setEditingPostId(null);
    setBoardCategory(defaultCategory);
    setTitle("");
    setContent("");
    setAttachRecipe(defaultCategory === "recipe");
    setBrewMethod("pour_over");
    setBeanLogId("");
    setDoseG(defaultCategory === "recipe" ? "15" : "");
    setWaterMl(defaultCategory === "recipe" ? "240" : "");
    setWaterTempC(defaultCategory === "recipe" ? "92" : "");
    setTotalTimeSec(defaultCategory === "recipe" ? "150" : "");
    setGrindSize("");
    setTagInput("");
    setPostPhotos([]);
    setPostError(null);
  }

  function handleOpenNewPost() {
    if (!user) {
      openLoginModal();
      return;
    }
    const defaultCat: CommunityBoardCategory =
      activeBoard === "free" ||
      activeBoard === "question" ||
      activeBoard === "review" ||
      activeBoard === "gear" ||
      activeBoard === "recipe"
        ? activeBoard
        : "free";
    resetComposerForm(defaultCat);
    setShowComposer(true);
  }

  function handleStartEditPost(post: HomeCafePost) {
    const cat = resolvePostCategory(post);
    const hasSpecs = hasBrewSpecs(post.recipe);
    setReadingPostId(null);
    setEditingPostId(post.id);
    setBoardCategory(cat);
    setTitle(post.title);
    setContent(post.content);
    setAttachRecipe(hasSpecs || Boolean(post.bean_log_id));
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
    setTagInput(post.gear_tags.join(", "));
    setPostPhotos(post.photos);
    setPostError(null);
    setShowComposer(true);
  }

  async function handleDeletePost(postId: string) {
    if (
      !window.confirm(
        pick("이 게시글을 정말 삭제할까요?", "Delete this post?")
      )
    ) {
      return;
    }
    const res = await deleteHomeCafePostAction(postId);
    if (res.requiresAuth) {
      openLoginModal();
      return;
    }
    if (!res.ok) {
      setBoardError(
        res.error ?? pick("삭제에 실패했습니다.", "Failed to delete.")
      );
      return;
    }
    setBoardError(null);
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    if (readingPostId === postId) {
      setReadingPostId(null);
    }
    if (editingPostId === postId) {
      resetComposerForm();
      setShowComposer(false);
    }
    setPostNotice(pick("게시글을 삭제했습니다.", "Post deleted."));
  }

  async function handleSubmitPost(e: React.FormEvent) {
    e.preventDefault();
    setPostError(null);
    setPostNotice(null);
    setSubmittingPost(true);

    const parsedTags = tagInput
      .split(",")
      .map((s) => s.replace(/^#/, "").trim())
      .filter(Boolean)
      .slice(0, 8);

    const recipePayload: BrewRecipe = {
      category: boardCategory,
      ...(attachRecipe
        ? {
            dose_g: doseG ? Number(doseG) : undefined,
            water_ml: waterMl ? Number(waterMl) : undefined,
            water_temp_c: waterTempC ? Number(waterTempC) : undefined,
            total_time_sec: totalTimeSec ? Number(totalTimeSec) : undefined,
            grind_size: grindSize.trim() || undefined,
          }
        : {}),
    };

    const payload = {
      title: title.trim(),
      content: content.trim(),
      brew_method: brewMethod,
      bean_log_id: attachRecipe ? beanLogId || null : null,
      gear_tags: parsedTags,
      photos: postPhotos,
      recipe: recipePayload,
    };

    const res = editingPostId
      ? await updateHomeCafePostAction(editingPostId, payload)
      : await createHomeCafePostAction(payload);

    setSubmittingPost(false);

    if (res.requiresAuth) {
      openLoginModal();
      return;
    }

    if (!res.ok) {
      setPostError(
        res.error ?? pick("게시글 저장에 실패했습니다.", "Failed to save post.")
      );
      return;
    }

    const linkedBean = beanLogs.find((b) => b.id === payload.bean_log_id);

    if (editingPostId) {
      const updatedPost: HomeCafePost = res.data ?? {
        ...(posts.find((p) => p.id === editingPostId) as HomeCafePost),
        title: payload.title,
        content: payload.content,
        brew_method: payload.brew_method,
        bean_log_id: payload.bean_log_id,
        bean_summary: linkedBean
          ? `${linkedBean.bean_name} · ${linkedBean.roaster_name}`
          : undefined,
        recipe: payload.recipe,
        gear_tags: payload.gear_tags,
        photos: payload.photos,
      };
      setPosts((prev) =>
        prev.map((p) => (p.id === editingPostId ? updatedPost : p))
      );
      setPostNotice(
        res.demoOnly
          ? pick("프리뷰 화면에서 게시글을 수정했습니다.", "Updated in preview.")
          : pick("게시글이 수정되었습니다!", "Post updated!")
      );
    } else {
      const createdPost: HomeCafePost = res.data ?? {
        id: `local-post-${posts.length + 1}`,
        user_id: user?.id ?? "demo-user",
        author_name:
          (user?.user_metadata?.full_name as string | undefined) ??
          user?.email?.split("@")[0] ??
          pick("카페 회원", "Member"),
        author_username: user?.email?.split("@")[0] ?? "brewer",
        author_avatar_url:
          (user?.user_metadata?.avatar_url as string | undefined) ?? null,
        bean_log_id: payload.bean_log_id,
        bean_summary: linkedBean
          ? `${linkedBean.bean_name} · ${linkedBean.roaster_name}`
          : undefined,
        title: payload.title,
        content: payload.content,
        brew_method: payload.brew_method,
        recipe: payload.recipe,
        gear_tags: payload.gear_tags,
        photos: payload.photos,
        like_count: 0,
        comment_count: 0,
        created_at: new Date().toISOString(),
      };

      setPosts((prev) => [createdPost, ...prev]);
      setPostNotice(
        res.demoOnly
          ? pick("프리뷰 게시판에 글이 등록되었습니다.", "Posted in preview.")
          : pick("카페에 새 글이 등록되었습니다!", "Your post is live!")
      );
    }

    resetComposerForm(boardCategory);
    setShowComposer(false);
  }

  const currentBoardTitle =
    activeBoard === "all"
      ? pick("전체글 보기", "All Posts")
      : activeBoard === "popular"
        ? pick("인기글 베스트", "Popular Posts")
        : activeBoard === "following"
          ? pick("팔로잉 새 글", "Following Feed")
          : isEn
            ? getBoardMeta(activeBoard).labelEn
            : getBoardMeta(activeBoard).labelKo;

  const currentBoardDesc =
    activeBoard === "all"
      ? pick(
          "자유수다부터 원두·카페 추천, 질문, 레시피까지 모든 커피 이야기를 한눈에 보세요.",
          "Browse every conversation across lounge chats, Q&A, picks, gear, and recipes."
        )
      : activeBoard === "popular"
        ? pick(
            "회원들이 가장 많이 공감하고 댓글을 나눈 인기 게시글입니다.",
            "Most loved and discussed posts in the BrewAtlas coffee cafe."
          )
        : activeBoard === "following"
          ? pick(
              "내가 팔로우한 브루어들의 최신 게시글만 모아봅니다.",
              "Latest posts from brewers you follow."
            )
          : isEn
            ? getBoardMeta(activeBoard).descEn
            : getBoardMeta(activeBoard).descKo;

  const activeComposerBoard = getBoardMeta(boardCategory);

  return (
    <div className="w-full px-4 py-5 sm:px-6 lg:px-8">
      <div className="grid items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* LEFT SIDEBAR — Classic Naver Cafe Directory */}
        <aside className="hidden lg:block sticky top-20 space-y-4">
          {/* Cafe Info & Write CTA Card */}
          <div className="rounded-2xl border border-border-subtle bg-surface p-4 shadow-xs space-y-3.5">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-espresso text-amber-100 shadow-xs">
                <Coffee className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h1 className="truncate text-sm font-extrabold text-espresso">
                  {pick("BrewAtlas 커피 카페", "BrewAtlas Cafe")}
                </h1>
                <p className="text-[11px] text-[#7c6d63]">
                  {pick("편안한 커피 사랑방", "Cozy Coffee Community")}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-background p-2.5 text-[11px]">
              <div className="flex items-center justify-between px-1">
                <span className="text-[#7c6d63]">{pick("게시글", "Posts")}</span>
                <span className="font-bold text-espresso">{posts.length}</span>
              </div>
              <div className="flex items-center justify-between px-1">
                <span className="text-[#7c6d63]">{pick("원두", "Beans")}</span>
                <span className="font-bold text-espresso">{stats.beanCount}</span>
              </div>
              <div className="flex items-center justify-between px-1">
                <span className="text-[#7c6d63]">{pick("산지", "Origins")}</span>
                <span className="font-bold text-espresso">{stats.originCount}</span>
              </div>
              <div className="flex items-center justify-between px-1">
                <span className="text-[#7c6d63]">{pick("카페", "Cafes")}</span>
                <span className="font-bold text-espresso">
                  {stats.cafeCount.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={handleOpenNewPost}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-espresso py-2.5 text-xs font-bold text-amber-50 shadow-xs transition hover:bg-espresso/90"
              >
                <PenSquare className="h-4 w-4" />
                {pick("카페 글쓰기", "Write a Post")}
              </button>
              <button
                type="button"
                onClick={handleOpenStandaloneCalculator}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-caramel/35 bg-caramel/10 py-2 text-xs font-bold text-caramel transition hover:bg-caramel/20"
              >
                <Scale className="h-3.5 w-3.5" />
                {pick("추출 비율 계산기 · 타이머", "Brew Ratio Calculator")}
              </button>
            </div>
          </div>

          {/* Coffee Bean Wallet & Daily Check-In Widget */}
          <DailyCheckinCard initialSnapshot={economySnapshot} />

          {/* Board List Navigation */}
          <nav
            aria-label={pick("카페 게시판 목록", "Cafe Boards")}
            className="rounded-2xl border border-border-subtle bg-surface p-2.5 shadow-xs space-y-1"
          >
            <button
              type="button"
              onClick={() => handleSelectBoard("all")}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${
                activeBoard === "all"
                  ? "bg-caramel/12 text-caramel"
                  : "text-[#5f5248] hover:bg-surface-muted hover:text-espresso"
              }`}
            >
              <span className="flex items-center gap-2">
                <List className="h-3.5 w-3.5" />
                {pick("전체글 보기", "All Posts")}
              </span>
              <span className="text-[11px] opacity-75">{posts.length}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectBoard("popular")}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${
                activeBoard === "popular"
                  ? "bg-caramel/12 text-caramel"
                  : "text-[#5f5248] hover:bg-surface-muted hover:text-espresso"
              }`}
            >
              <span className="flex items-center gap-2">
                <Flame className="h-3.5 w-3.5 text-caramel" />
                {pick("인기글 베스트", "Popular Best")}
              </span>
            </button>

            <div className="my-2 border-t border-border-subtle pt-2 px-2 text-[10px] font-bold uppercase tracking-wider text-[#8a7c71]">
              {pick("이야기 게시판", "Boards")}
            </div>

            {COMMUNITY_BOARDS.map((board) => {
              const Icon = board.icon;
              const active = activeBoard === board.id;
              return (
                <button
                  key={board.id}
                  type="button"
                  onClick={() => handleSelectBoard(board.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                    active
                      ? "bg-espresso text-amber-50 font-semibold"
                      : "text-[#5f5248] hover:bg-surface-muted hover:text-espresso"
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {isEn ? board.labelEn : board.labelKo}
                    </span>
                  </span>
                  <span className="ml-2 text-[11px] opacity-75">
                    {boardCounts[board.id]}
                  </span>
                </button>
              );
            })}

            {user && (
              <>
                <div className="my-2 border-t border-border-subtle pt-2 px-2 text-[10px] font-bold uppercase tracking-wider text-[#8a7c71]">
                  {pick("내 활동", "My Feed")}
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectBoard("following")}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                    activeBoard === "following"
                      ? "bg-espresso text-amber-50 font-semibold"
                      : "text-[#5f5248] hover:bg-surface-muted hover:text-espresso"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Users className="h-3.5 w-3.5" />
                    {pick("팔로잉 새 글", "Following")}
                  </span>
                </button>
              </>
            )}

            <div className="my-2 border-t border-border-subtle pt-2 px-2 text-[10px] font-bold uppercase tracking-wider text-[#8a7c71]">
              {pick("바로가기", "Explore")}
            </div>
            {user && (
              <Link
                href="/beans"
                className="flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-[#6e6056] hover:bg-surface-muted hover:text-espresso"
              >
                <BookOpen className="h-3.5 w-3.5 text-caramel" />
                {pick("원두 테이스팅 노트", "Bean Tasting Logs")}
              </Link>
            )}
            <Link
              href="/bean-map"
              className="flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-[#6e6056] hover:bg-surface-muted hover:text-espresso"
            >
              <Globe2 className="h-3.5 w-3.5 text-origin" />
              {pick("전 세계 원두 지도", "World Bean Map")}
            </Link>
            <Link
              href="/cafe-map"
              className="flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-[#6e6056] hover:bg-surface-muted hover:text-espresso"
            >
              <MapPin className="h-3.5 w-3.5 text-caramel" />
              {pick("전 세계 카페 지도", "Global Cafe Map")}
            </Link>
          </nav>

          {/* Monthly Active Baristas Leaderboard */}
          {displayLeaderboard.length > 0 && (
            <div className="rounded-2xl border border-border-subtle bg-surface p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-espresso">
                  <Trophy className="h-3.5 w-3.5 text-amber-500" />
                  {pick("이달의 바리스타 TOP 5", "Top Brewers")}
                </span>
                <span className="text-[10px] font-semibold text-[#8a7c71]">
                  {pick("활동 원두 기준", "By Beans")}
                </span>
              </div>
              <div className="space-y-2">
                {displayLeaderboard.map((brewer, idx) => (
                  <Link
                    key={brewer.userId}
                    href={`/users/${brewer.userId}`}
                    className="group flex items-center justify-between gap-2 rounded-xl bg-background/70 px-2.5 py-2 transition hover:bg-surface-muted"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold ${
                          idx === 0
                            ? "bg-amber-400 text-amber-950"
                            : idx === 1
                              ? "bg-stone-300 text-stone-800"
                              : idx === 2
                                ? "bg-orange-300 text-orange-950"
                                : "bg-surface text-[#7c6d63] border border-border-subtle"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <UserAvatar
                        src={brewer.avatarUrl}
                        name={brewer.displayName}
                        size="xs"
                        tone="muted"
                        chars={1}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-espresso group-hover:text-caramel">
                          {brewer.displayName}
                        </div>
                        <div className="truncate text-[10px] text-[#8a7c71]">
                          {brewer.tier.emoji}{" "}
                          {isEn ? brewer.tier.nameEn : brewer.tier.nameKo}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 text-[11px] font-extrabold tabular-nums text-caramel">
                      {brewer.points.toLocaleString()}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* RIGHT MAIN CONTENT — Naver Cafe Board */}
        <section className="min-w-0 space-y-4">
          {/* Mobile Compact Cafe Header & Board Chips */}
          <div className="space-y-3 lg:hidden">
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-border-subtle bg-surface px-4 py-3 shadow-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-espresso text-amber-100">
                  <Coffee className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <h1 className="truncate text-sm font-extrabold text-espresso">
                    {pick("BrewAtlas 커피 카페", "BrewAtlas Cafe")}
                  </h1>
                  <p className="truncate text-[11px] text-[#7c6d63]">
                    {pick("누구나 편하게 나누는 커피 게시판", "Cozy coffee boards")}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleOpenStandaloneCalculator}
                  title={pick("추출 비율 계산기", "Brew Ratio Calculator")}
                  className="inline-flex items-center gap-1 rounded-xl border border-caramel/35 bg-caramel/10 px-2.5 py-2 text-xs font-bold text-caramel"
                >
                  <Scale className="h-3.5 w-3.5" />
                  <span>{pick("계산기", "Ratio")}</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenNewPost}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-espresso px-3.5 py-2 text-xs font-bold text-amber-50"
                >
                  <PenSquare className="h-3.5 w-3.5" />
                  {pick("글쓰기", "Write")}
                </button>
              </div>
            </div>

            <DailyCheckinCard initialSnapshot={economySnapshot} />

            {/* Mobile Compact Top Brewers Strip */}
            {displayLeaderboard.length > 0 && (
              <div className="rounded-2xl border border-border-subtle bg-surface px-3.5 py-2.5 shadow-xs space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="inline-flex items-center gap-1 font-extrabold text-espresso">
                    <Trophy className="h-3.5 w-3.5 text-amber-500" />
                    {pick("이달의 바리스타 TOP 5", "Top Brewers")}
                  </span>
                  <span className="text-[10px] text-[#8a7c71]">
                    {pick("활동 원두 기준", "By Beans")}
                  </span>
                </div>
                <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                  {displayLeaderboard.map((brewer, idx) => (
                    <Link
                      key={brewer.userId}
                      href={`/users/${brewer.userId}`}
                      className="flex shrink-0 items-center gap-1.5 rounded-full border border-border-subtle bg-background px-2.5 py-1 text-[11px] transition hover:border-caramel/40"
                    >
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-extrabold ${
                          idx === 0
                            ? "bg-amber-400 text-amber-950"
                            : idx === 1
                              ? "bg-stone-300 text-stone-800"
                              : idx === 2
                                ? "bg-orange-300 text-orange-950"
                                : "bg-surface text-[#7c6d63]"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <UserAvatar
                        src={brewer.avatarUrl}
                        name={brewer.displayName}
                        size="xs"
                        tone="muted"
                        chars={1}
                      />
                      <span className="max-w-[72px] truncate font-bold text-espresso">
                        {brewer.displayName}
                      </span>
                      <span className="font-extrabold tabular-nums text-caramel">
                        {brewer.points}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {(
                [
                  { id: "all", ko: "전체글", en: "All" },
                  { id: "popular", ko: "인기글", en: "Best" },
                  ...COMMUNITY_BOARDS.map((b) => ({
                    id: b.id,
                    ko: b.shortKo,
                    en: b.shortEn,
                  })),
                  ...(user ? [{ id: "following", ko: "팔로잉", en: "Following" }] : []),
                ] as Array<{ id: BoardFilter; ko: string; en: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectBoard(tab.id)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    activeBoard === tab.id
                      ? "bg-espresso text-amber-50"
                      : "border border-border-subtle bg-surface text-[#5f5248]"
                  }`}
                >
                  {pick(tab.ko, tab.en)}
                </button>
              ))}
            </div>
          </div>

          {/* Feedback Notices */}
          {boardError && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-900">
              <span>{boardError}</span>
              <button
                type="button"
                onClick={() => setBoardError(null)}
                aria-label={pick("오류 닫기", "Dismiss error")}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {postNotice && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                {postNotice}
              </span>
              <button
                type="button"
                onClick={() => setPostNotice(null)}
                aria-label={pick("알림 닫기", "Dismiss")}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Board Header + Search + Sort + List/Album Switcher */}
          <div className="rounded-2xl border border-border-subtle bg-surface p-4 sm:p-5 shadow-xs space-y-3.5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-extrabold text-espresso">
                    {currentBoardTitle}
                  </h2>
                  <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-bold text-[#6e6056]">
                    {visiblePosts.length}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#7c6d63]">
                  {currentBoardDesc}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                {/* Sort Selector */}
                <select
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  aria-label={pick("정렬 기준", "Sort posts")}
                  className="rounded-xl border border-border-subtle bg-background px-2.5 py-1.5 text-xs font-semibold text-espresso outline-none focus:border-caramel"
                >
                  <option value="latest">{pick("최신순", "Latest")}</option>
                  <option value="popular">{pick("인기순", "Popular")}</option>
                  <option value="comments">
                    {pick("댓글 많은순", "Most Discussed")}
                  </option>
                </select>

                {/* List vs Album View Toggle */}
                <div
                  role="group"
                  aria-label={pick("보기 방식", "View mode")}
                  className="inline-flex rounded-xl border border-border-subtle bg-background p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    title={pick("게시판 리스트형", "Board List View")}
                    aria-label={pick("게시판 리스트형", "Board List View")}
                    className={`rounded-lg p-1.5 transition ${
                      viewMode === "list"
                        ? "bg-espresso text-amber-50"
                        : "text-[#6e6056] hover:text-espresso"
                    }`}
                  >
                    <List className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("album")}
                    title={pick("앨범 카드형", "Album Card View")}
                    aria-label={pick("앨범 카드형", "Album Card View")}
                    className={`rounded-lg p-1.5 transition ${
                      viewMode === "album"
                        ? "bg-espresso text-amber-50"
                        : "text-[#6e6056] hover:text-espresso"
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Search Bar */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a7c71]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={pick(
                  "제목, 내용, 작성자, 태그로 편하게 검색해 보세요...",
                  "Search by title, content, author, or tag..."
                )}
                className="w-full rounded-xl border border-border-subtle bg-background py-2 pl-10 pr-9 text-xs text-espresso outline-none focus:border-caramel"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label={pick("검색어 지우기", "Clear search")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8a7c71] hover:text-espresso"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* BOARD CONTENT */}
          {viewMode === "list" ? (
            <div className="overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-xs">
              {/* Desktop Column Header (Naver Cafe Board Table Header) */}
              <div className="hidden sm:grid sm:grid-cols-[92px_minmax(0,1fr)_130px_64px_56px] items-center gap-3 border-b border-border-subtle bg-background/80 px-4 py-2.5 text-[11px] font-bold text-[#7c6d63]">
                <span>{pick("말머리", "Board")}</span>
                <span>{pick("제목", "Title")}</span>
                <span>{pick("작성자", "Author")}</span>
                <span className="text-center">{pick("작성일", "Date")}</span>
                <span className="text-center">{pick("공감", "Likes")}</span>
              </div>

              {/* Pinned Cafe Welcome Notice Row */}
              {showWelcomeNotice && activeBoard === "all" && !searchQuery && (
                <div className="flex items-center justify-between gap-3 border-b border-border-subtle bg-amber-50/70 px-4 py-2.5 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-caramel px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                      <Megaphone className="h-2.5 w-2.5" />
                      {pick("공지", "Notice")}
                    </span>
                    <span className="truncate font-semibold text-espresso">
                      {pick(
                        "BrewAtlas 커피 카페에 오신 걸 환영해요! 오늘 마신 커피, 입문 질문, 카페 추천 무엇이든 편하게 나눠보세요.",
                        "Welcome to BrewAtlas Coffee Cafe! Feel free to share today's cup, beginner questions, or favorite cafes."
                      )}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowWelcomeNotice(false)}
                    aria-label={pick("공지 숨기기", "Hide notice")}
                    className="shrink-0 text-[#8a7c71] hover:text-espresso"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* Post Rows */}
              {visiblePosts.length === 0 ? (
                <div className="px-6 py-14 text-center space-y-2">
                  <p className="text-sm font-semibold text-espresso">
                    {pick(
                      "아직 이 게시판에 등록된 글이 없어요.",
                      "No posts in this board yet."
                    )}
                  </p>
                  <p className="text-xs text-[#7c6d63]">
                    {pick(
                      "첫 번째 이야기를 편하게 남겨 보세요!",
                      "Be the first to start a coffee conversation!"
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenNewPost}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-espresso px-4 py-2 text-xs font-bold text-amber-50 hover:bg-espresso/90"
                  >
                    <PenSquare className="h-3.5 w-3.5" />
                    {pick("첫 글 작성하기", "Write the First Post")}
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-border-subtle">
                  {visiblePosts.map((rawPost) => {
                    const post = localizeSamplePost(rawPost, locale);
                    const category = resolvePostCategory(post);
                    const boardMeta = getBoardMeta(category);
                    const showRecipeIcon = hasBrewSpecs(post.recipe);
                    const liked = Boolean(likedIds[post.id]);

                    return (
                      <div
                        key={post.id}
                        onClick={() => void openPostReader(post.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            void openPostReader(post.id);
                          }
                        }}
                        className="group grid cursor-pointer grid-cols-1 gap-1.5 px-4 py-3 transition hover:bg-surface-muted/60 sm:grid-cols-[92px_minmax(0,1fr)_130px_64px_56px] sm:items-center sm:gap-3"
                      >
                        {/* Board Badge */}
                        <div className="flex items-center justify-between sm:block">
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold ${boardMeta.badgeClass}`}
                          >
                            {isEn ? boardMeta.shortEn : boardMeta.shortKo}
                          </span>
                          <span className="text-[11px] text-[#8a7c71] sm:hidden">
                            {formatBoardDate(post.created_at)}
                          </span>
                        </div>

                        {/* Title + Indicators + Comment Count */}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-semibold text-espresso group-hover:text-caramel group-hover:underline">
                              {post.title}
                            </span>
                            {post.photos.length > 0 && (
                              <ImageIcon
                                className="h-3.5 w-3.5 shrink-0 text-[#8a7c71]"
                                aria-label={pick("사진 첨부", "Has photo")}
                              />
                            )}
                            {showRecipeIcon && (
                              <Timer
                                className="h-3.5 w-3.5 shrink-0 text-caramel"
                                aria-label={pick("레시피 포함", "Includes recipe")}
                              />
                            )}
                            {post.recipe?.accepted_comment_id && (
                              <span className="shrink-0 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                                {pick("해결됨", "Solved")}
                              </span>
                            )}
                            {Number(post.recipe?.tip_beans) > 0 && (
                              <span className="shrink-0 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                                🫘 {post.recipe.tip_beans}
                              </span>
                            )}
                            {post.comment_count > 0 && (
                              <span className="shrink-0 text-xs font-extrabold text-caramel">
                                [{post.comment_count}]
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-xs text-[#7c6d63] sm:hidden">
                            {post.content}
                          </p>
                        </div>

                        {/* Author */}
                        <div className="flex items-center justify-between gap-2 sm:justify-start">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <UserAvatar
                              src={post.author_avatar_url}
                              name={post.author_name}
                              size="xs"
                              tone="muted"
                              chars={1}
                            />
                            <span className="truncate text-xs text-[#5f5248]">
                              {post.author_name}
                            </span>
                          </div>

                          {/* Mobile Likes & Comments */}
                          <div className="flex items-center gap-2.5 text-[11px] text-[#8a7c71] sm:hidden">
                            <span
                              className={`inline-flex items-center gap-0.5 ${
                                liked ? "font-bold text-red-500" : ""
                              }`}
                            >
                              <Heart
                                className={`h-3 w-3 ${
                                  liked ? "fill-red-500 text-red-500" : ""
                                }`}
                              />
                              {post.like_count}
                            </span>
                            <span className="inline-flex items-center gap-0.5">
                              <MessageCircle className="h-3 w-3" />
                              {post.comment_count}
                            </span>
                          </div>
                        </div>

                        {/* Desktop Date */}
                        <div className="hidden text-center text-xs tabular-nums text-[#8a7c71] sm:block">
                          {formatBoardDate(post.created_at)}
                        </div>

                        {/* Desktop Likes */}
                        <div className="hidden items-center justify-center gap-1 text-xs tabular-nums text-[#6e6056] sm:flex">
                          <Heart
                            className={`h-3.5 w-3.5 ${
                              liked ? "fill-red-500 text-red-500" : "text-[#9c8e83]"
                            }`}
                          />
                          <span className={liked ? "font-bold text-red-500" : ""}>
                            {post.like_count}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            /* ALBUM / CARD GRID VIEW */
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visiblePosts.length === 0 ? (
                <div className="col-span-full rounded-2xl border border-dashed border-border-subtle bg-surface p-10 text-center text-xs text-[#7c6d63]">
                  {pick("조건에 맞는 게시글이 없습니다.", "No matching posts found.")}
                </div>
              ) : (
                visiblePosts.map((rawPost) => {
                  const post = localizeSamplePost(rawPost, locale);
                  const category = resolvePostCategory(post);
                  const boardMeta = getBoardMeta(category);
                  const liked = Boolean(likedIds[post.id]);
                  const showRecipe = hasBrewSpecs(post.recipe);

                  return (
                    <article
                      key={post.id}
                      onClick={() => void openPostReader(post.id)}
                      className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-border-subtle bg-surface p-4 shadow-xs transition hover:border-caramel/40 hover:shadow-md"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold ${boardMeta.badgeClass}`}
                            >
                              {isEn ? boardMeta.shortEn : boardMeta.shortKo}
                            </span>
                            {post.recipe?.accepted_comment_id && (
                              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                                {pick("해결됨", "Solved")}
                              </span>
                            )}
                            {Number(post.recipe?.tip_beans) > 0 && (
                              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                                🫘 {post.recipe.tip_beans}
                              </span>
                            )}
                          </div>
                          <span className="shrink-0 text-[11px] text-[#8a7c71]">
                            {formatBoardDate(post.created_at)}
                          </span>
                        </div>

                        {post.photos.length > 0 && (
                          <div className="overflow-hidden rounded-xl bg-surface-muted">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={post.photos[0]}
                              alt={post.title}
                              loading="lazy"
                              className="h-44 w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                            />
                          </div>
                        )}

                        <div>
                          <h3 className="line-clamp-2 text-sm font-bold text-espresso group-hover:text-caramel">
                            {post.title}
                          </h3>
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#5f5248]">
                            {post.content}
                          </p>
                        </div>

                        {showRecipe && (
                          <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold text-caramel">
                            {post.recipe.dose_g && (
                              <span className="rounded-lg bg-caramel/10 px-2 py-0.5">
                                {post.recipe.dose_g}g
                              </span>
                            )}
                            {post.recipe.water_ml && (
                              <span className="rounded-lg bg-caramel/10 px-2 py-0.5">
                                {post.recipe.water_ml}ml
                              </span>
                            )}
                            {post.recipe.water_temp_c && (
                              <span className="rounded-lg bg-caramel/10 px-2 py-0.5">
                                {post.recipe.water_temp_c}°C
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-border-subtle pt-3 text-xs text-[#6e6056]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <UserAvatar
                            src={post.author_avatar_url}
                            name={post.author_name}
                            size="xs"
                            tone="muted"
                            chars={1}
                          />
                          <span className="truncate font-medium">
                            {post.author_name}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-[11px]">
                          <span
                            className={`inline-flex items-center gap-1 ${
                              liked ? "font-bold text-red-500" : ""
                            }`}
                          >
                            <Heart
                              className={`h-3.5 w-3.5 ${
                                liked ? "fill-red-500 text-red-500" : ""
                              }`}
                            />
                            {post.like_count}
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-caramel">
                            <MessageCircle className="h-3.5 w-3.5" />
                            {post.comment_count}
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          )}
        </section>
      </div>

      {/* ARTICLE READER MODAL (Naver Cafe Post Detail + Comments) */}
      {readingPost && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={readingPost.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-6 backdrop-blur-xs overflow-y-auto"
          onClick={closePostReader}
        >
          <article
            className="relative my-auto w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl border border-border-subtle bg-surface shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Bar */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border-subtle bg-surface/95 px-5 py-3.5 backdrop-blur-md">
              <button
                type="button"
                onClick={closePostReader}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6e6056] hover:text-espresso"
              >
                <ArrowLeft className="h-4 w-4" />
                {pick("목록으로", "Back to Board")}
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleSharePost(readingPost)}
                  className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-background px-3 py-1 text-[11px] font-semibold text-espresso hover:bg-surface-muted"
                >
                  {copiedPostId === readingPost.id ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-600" />
                      {pick("복사됨", "Copied")}
                    </>
                  ) : (
                    <>
                      <Share2 className="h-3 w-3" />
                      {pick("공유", "Share")}
                    </>
                  )}
                </button>
                {user && user.id === readingPost.user_id && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleStartEditPost(readingPost)}
                      className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-background px-3 py-1 text-[11px] font-semibold text-espresso hover:bg-surface-muted"
                    >
                      <Pencil className="h-3 w-3" />
                      {pick("수정", "Edit")}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeletePost(readingPost.id)}
                      className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-3 w-3" />
                      {pick("삭제", "Delete")}
                    </button>
                  </>
                )}
                {(!user || user.id !== readingPost.user_id) && (
                  <ReportButton
                    targetType="post"
                    targetId={readingPost.id}
                    label={pick("신고", "Report")}
                  />
                )}
                <button
                  type="button"
                  onClick={closePostReader}
                  aria-label={pick("닫기", "Close")}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#7c6d63] hover:bg-surface-muted hover:text-espresso"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-7 space-y-5">
              {/* Board Tag + Title */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-[11px] font-bold ${
                      getBoardMeta(resolvePostCategory(readingPost)).badgeClass
                    }`}
                  >
                    {isEn
                      ? getBoardMeta(resolvePostCategory(readingPost)).labelEn
                      : getBoardMeta(resolvePostCategory(readingPost)).labelKo}
                  </span>
                  {hasBrewSpecs(readingPost.recipe) && (
                    <span className="rounded-md bg-caramel/10 px-2 py-0.5 text-[11px] font-semibold text-caramel">
                      {getBrewMethodLabel(readingPost.brew_method, locale)}
                    </span>
                  )}
                </div>

                <h2 className="text-xl font-extrabold leading-snug text-espresso">
                  {readingPost.title}
                </h2>

                {/* Author Row */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
                  <Link
                    href={`/users/${readingPost.user_id}`}
                    className="group flex items-center gap-2.5"
                  >
                    <UserAvatar
                      src={readingPost.author_avatar_url}
                      name={readingPost.author_name}
                      size="md"
                      tone="muted"
                    />
                    <div>
                      <div className="text-sm font-bold text-espresso group-hover:text-caramel group-hover:underline">
                        {readingPost.author_name}
                      </div>
                      <div className="text-[11px] text-[#8a7c71]">
                        @{readingPost.author_username} ·{" "}
                        {new Date(readingPost.created_at).toLocaleDateString(
                          isEn ? "en-US" : "ko-KR"
                        )}
                      </div>
                    </div>
                  </Link>

                  {(!user || user.id !== readingPost.user_id) && (
                    <button
                      type="button"
                      onClick={() => void handleToggleFollow(readingPost.user_id)}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        followingIds[readingPost.user_id]
                          ? "border border-origin/30 bg-origin/10 text-origin"
                          : "border border-border-subtle bg-background text-espresso hover:bg-surface-muted"
                      }`}
                    >
                      {followingIds[readingPost.user_id] ? (
                        <>
                          <UserCheck className="h-3.5 w-3.5" />
                          {pick("팔로잉", "Following")}
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-3.5 w-3.5" />
                          {pick("팔로우", "Follow")}
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Linked Bean Badge */}
              {readingPost.bean_summary && (
                <div className="inline-flex items-center gap-1.5 rounded-xl bg-origin/10 px-3 py-1.5 text-xs font-semibold text-origin">
                  <Sparkles className="h-3.5 w-3.5" />
                  {pick("연결된 원두:", "Linked Bean:")}{" "}
                  {readingPost.bean_summary}
                </div>
              )}

              {/* Post Body */}
              <div className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                {readingPost.content}
              </div>

              {/* Photos */}
              {readingPost.photos.length > 0 && (
                <div
                  className={`grid gap-2 ${
                    readingPost.photos.length === 1
                      ? "grid-cols-1"
                      : "grid-cols-2"
                  }`}
                >
                  {readingPost.photos.map((photo, idx) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={`${photo}-${idx}`}
                      src={photo}
                      alt={`${readingPost.title} ${idx + 1}`}
                      className="max-h-96 w-full rounded-2xl border border-border-subtle object-cover"
                    />
                  ))}
                </div>
              )}

              {/* Optional Brewing Recipe Spec Card + Timer */}
              {hasBrewSpecs(readingPost.recipe) && (
                <div className="rounded-2xl border border-border-subtle bg-background p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-espresso">
                      {pick("첨부된 추출 레시피", "Attached Brew Recipe")}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setTimerPost({
                          key: `${readingPost.id}-${Date.now()}`,
                          title: readingPost.title,
                          brewMethod: readingPost.brew_method,
                          recipe: readingPost.recipe,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-full bg-caramel px-3 py-1 text-[11px] font-bold text-white hover:bg-[#9c4c13]"
                    >
                      <Timer className="h-3.5 w-3.5" />
                      {pick("브루잉 타이머 열기", "Open Brew Timer")}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-center">
                    {readingPost.recipe.dose_g && (
                      <div className="rounded-xl bg-surface p-2.5 border border-border-subtle">
                        <Scale className="mx-auto h-3.5 w-3.5 text-caramel" />
                        <div className="mt-1 text-xs font-bold text-espresso">
                          {readingPost.recipe.dose_g}g
                        </div>
                        <div className="text-[10px] text-[#8a7c71]">
                          {pick("원두", "Dose")}
                        </div>
                      </div>
                    )}
                    {readingPost.recipe.water_ml && (
                      <div className="rounded-xl bg-surface p-2.5 border border-border-subtle">
                        <Coffee className="mx-auto h-3.5 w-3.5 text-caramel" />
                        <div className="mt-1 text-xs font-bold text-espresso">
                          {readingPost.recipe.water_ml}ml
                        </div>
                        <div className="text-[10px] text-[#8a7c71]">
                          {pick("물량", "Water")}
                        </div>
                      </div>
                    )}
                    {readingPost.recipe.water_temp_c && (
                      <div className="rounded-xl bg-surface p-2.5 border border-border-subtle">
                        <Thermometer className="mx-auto h-3.5 w-3.5 text-caramel" />
                        <div className="mt-1 text-xs font-bold text-espresso">
                          {readingPost.recipe.water_temp_c}°C
                        </div>
                        <div className="text-[10px] text-[#8a7c71]">
                          {pick("온도", "Temp")}
                        </div>
                      </div>
                    )}
                    {readingPost.recipe.total_time_sec && (
                      <div className="rounded-xl bg-surface p-2.5 border border-border-subtle">
                        <Clock className="mx-auto h-3.5 w-3.5 text-caramel" />
                        <div className="mt-1 text-xs font-bold text-espresso">
                          {formatSeconds(readingPost.recipe.total_time_sec)}
                        </div>
                        <div className="text-[10px] text-[#8a7c71]">
                          {pick("시간", "Time")}
                        </div>
                      </div>
                    )}
                  </div>

                  {readingPost.recipe.grind_size && (
                    <p className="text-xs text-[#6e6056]">
                      <span className="font-semibold text-espresso">
                        {pick("분쇄도:", "Grind:")}
                      </span>{" "}
                      {readingPost.recipe.grind_size}
                    </p>
                  )}
                </div>
              )}

              {/* Tags */}
              {readingPost.gear_tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {readingPost.gear_tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-border-subtle bg-background px-2.5 py-1 text-[11px] font-medium text-[#6e6056]"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Like, Bean Tip & Save Bar */}
              <div className="space-y-2.5 border-y border-border-subtle py-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleToggleLike(readingPost.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-semibold transition ${
                        likedIds[readingPost.id]
                          ? "border-red-200 bg-red-50 text-red-600"
                          : "border-border-subtle bg-background text-espresso hover:bg-surface-muted"
                      }`}
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${
                          likedIds[readingPost.id]
                            ? "fill-red-500 text-red-500"
                            : ""
                        }`}
                      />
                      {pick("공감", "Like")} {readingPost.like_count}
                    </button>

                    {(!user || user.id !== readingPost.user_id) && (
                      <button
                        type="button"
                        disabled={
                          tippingPostId === readingPost.id ||
                          Boolean(tippedPostIds[readingPost.id])
                        }
                        onClick={() => void handleTipPost(readingPost.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-semibold transition ${
                          tippedPostIds[readingPost.id]
                            ? "border-amber-400/50 bg-amber-500/15 text-amber-800 dark:text-amber-300"
                            : "border-amber-500/40 bg-amber-500/10 text-amber-900 hover:bg-amber-500/20 dark:text-amber-200"
                        } disabled:opacity-70`}
                      >
                        <Coins className="h-3.5 w-3.5 text-amber-600" />
                        {tippedPostIds[readingPost.id]
                          ? pick("원두 응원 완료", "Tipped")
                          : tippingPostId === readingPost.id
                            ? pick("전달 중...", "Sending...")
                            : pick(
                                `원두 응원 (${BEAN_REWARD_RULES.postTipAmount})`,
                                `Tip ${BEAN_REWARD_RULES.postTipAmount}B`
                              )}
                        {Number(readingPost.recipe?.tip_beans) > 0 && (
                          <span className="ml-0.5 text-[10px] opacity-80">
                            · 🫘 {readingPost.recipe.tip_beans}
                          </span>
                        )}
                      </button>
                    )}

                    {user &&
                      user.id === readingPost.user_id &&
                      Number(readingPost.recipe?.tip_beans) > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-3 py-1.5 font-semibold text-amber-800 dark:text-amber-300">
                          <Coins className="h-3.5 w-3.5" />
                          {pick(
                            `받은 응원 ${readingPost.recipe.tip_beans} 원두`,
                            `Received ${readingPost.recipe.tip_beans} Beans`
                          )}
                        </span>
                      )}

                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#6e6056]">
                      <MessageCircle className="h-3.5 w-3.5 text-caramel" />
                      {pick("댓글", "Comments")} {readingPost.comment_count}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleToggleSave(readingPost.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-semibold transition ${
                      savedIds[readingPost.id]
                        ? "border-caramel/40 bg-caramel/10 text-caramel"
                        : "border-border-subtle bg-background text-espresso hover:bg-surface-muted"
                    }`}
                  >
                    <Bookmark
                      className={`h-3.5 w-3.5 ${
                        savedIds[readingPost.id] ? "fill-caramel" : ""
                      }`}
                    />
                    {savedIds[readingPost.id]
                      ? pick("저장됨", "Saved")
                      : pick("스크랩", "Save")}
                  </button>
                </div>

                {readerFeedback && (
                  <p
                    className={`rounded-xl px-3 py-2 text-[11px] font-semibold ${
                      readerFeedback.type === "ok"
                        ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
                        : "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-200"
                    }`}
                  >
                    {readerFeedback.text}
                  </p>
                )}
              </div>

              {/* Comments Thread (Always visible right below the article like Naver Cafe!) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-espresso">
                    {pick("댓글", "Comments")} ({readingPost.comment_count})
                  </h3>
                  {resolvePostCategory(readingPost) === "question" &&
                    !readingPost.recipe?.accepted_comment_id &&
                    user?.id === readingPost.user_id && (
                      <span className="text-[11px] font-medium text-origin">
                        {pick(
                          `도움 된 답변을 채택하면 답변자에게 +${BEAN_REWARD_RULES.qaAccepted} 원두 지급!`,
                          `Accept a helpful reply to award +${BEAN_REWARD_RULES.qaAccepted} Beans!`
                        )}
                      </span>
                    )}
                </div>

                {loadingCommentsPostId === readingPost.id ? (
                  <p className="text-xs text-[#8a7c71]">
                    {pick("댓글을 불러오는 중...", "Loading comments...")}
                  </p>
                ) : (commentsByPost[readingPost.id] ?? []).length === 0 ? (
                  <p className="rounded-2xl bg-background p-4 text-center text-xs text-[#8a7c71]">
                    {pick(
                      "아직 댓글이 없습니다. 따뜻한 첫 댓글을 남겨 보세요!",
                      "No comments yet. Leave the first reply!"
                    )}
                  </p>
                ) : (
                  <div className="divide-y divide-border-subtle rounded-2xl border border-border-subtle bg-background/60">
                    {(commentsByPost[readingPost.id] ?? []).map((c) => {
                      const isAccepted =
                        readingPost.recipe?.accepted_comment_id === c.id;
                      const canAccept =
                        resolvePostCategory(readingPost) === "question" &&
                        !readingPost.recipe?.accepted_comment_id &&
                        user?.id === readingPost.user_id &&
                        c.user_id !== readingPost.user_id;

                      return (
                        <div
                          key={c.id}
                          className={`flex items-start gap-2.5 px-4 py-3 text-xs ${
                            isAccepted
                              ? "bg-emerald-500/8"
                              : ""
                          }`}
                        >
                          <UserAvatar
                            src={c.author_avatar_url}
                            name={c.author_name}
                            size="sm"
                            tone="muted"
                            chars={1}
                          />
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-espresso">
                                  {c.author_name}
                                </span>
                                <span className="text-[10px] text-[#8a7c71]">
                                  {formatBoardDate(c.created_at)}
                                </span>
                                {isAccepted && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                    <Award className="h-3 w-3" />
                                    {pick(
                                      `채택된 답변 (+${BEAN_REWARD_RULES.qaAccepted} 원두)`,
                                      `Accepted (+${BEAN_REWARD_RULES.qaAccepted}B)`
                                    )}
                                  </span>
                                )}
                              </div>

                              {canAccept && (
                                <button
                                  type="button"
                                  disabled={acceptingCommentId === c.id}
                                  onClick={() =>
                                    void handleAcceptQaAnswer(
                                      readingPost.id,
                                      c.id
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 transition hover:bg-emerald-600 hover:text-white dark:text-emerald-300"
                                >
                                  <Award className="h-3 w-3" />
                                  {acceptingCommentId === c.id
                                    ? pick("채택 중...", "Saving...")
                                    : pick(
                                        `답변 채택 (+${BEAN_REWARD_RULES.qaAccepted} 원두)`,
                                        `Accept (+${BEAN_REWARD_RULES.qaAccepted}B)`
                                      )}
                                </button>
                              )}
                            </div>
                            <p className="whitespace-pre-line leading-relaxed text-[#4f433a]">
                              {c.content}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <form
                  onSubmit={(e) => void handleAddComment(e, readingPost.id)}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={commentDraft}
                    onChange={(e) => setCommentDraft(e.target.value)}
                    placeholder={pick(
                      "편하게 댓글을 남겨 보세요...",
                      "Write a friendly comment..."
                    )}
                    className="flex-1 rounded-2xl border border-border-subtle bg-background px-4 py-2.5 text-xs outline-none focus:border-caramel"
                  />
                  <button
                    type="submit"
                    disabled={submittingComment || !commentDraft.trim()}
                    className="inline-flex items-center gap-1.5 rounded-2xl bg-espresso px-4 py-2.5 text-xs font-bold text-amber-50 hover:bg-espresso/90 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {pick("등록", "Post")}
                  </button>
                </form>
              </div>
            </div>
          </article>
        </div>
      )}

      {/* CAFE COMPOSER MODAL (Comfortable Naver Cafe Write Form) */}
      {showComposer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={pick("카페 글쓰기", "Write a Cafe Post")}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-6 backdrop-blur-xs overflow-y-auto"
          onClick={() => {
            setShowComposer(false);
            setEditingPostId(null);
          }}
        >
          <form
            onSubmit={handleSubmitPost}
            onClick={(e) => e.stopPropagation()}
            className="relative my-auto w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-border-subtle bg-surface p-5 sm:p-7 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <div>
                <h2 className="text-base font-extrabold text-espresso">
                  {editingPostId
                    ? pick("게시글 수정하기", "Edit Post")
                    : pick("카페 글쓰기", "Write a Cafe Post")}
                </h2>
                <p className="text-[11px] text-[#7c6d63]">
                  {pick(
                    "게시판을 고르고 제목과 내용만 적어도 바로 올릴 수 있어요.",
                    "Pick a board and share freely — recipe fields are completely optional."
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowComposer(false);
                  setEditingPostId(null);
                }}
                aria-label={pick("닫기", "Close")}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#7c6d63] hover:bg-surface-muted hover:text-espresso"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 1. Board Category Picker */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#5f5248]">
                {pick("게시판 선택", "Choose Board")}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {COMMUNITY_BOARDS.map((b) => {
                  const selected = boardCategory === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setBoardCategory(b.id);
                        if (b.id === "recipe") {
                          setAttachRecipe(true);
                        }
                      }}
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                        selected
                          ? "border-espresso bg-espresso text-amber-50"
                          : "border-border-subtle bg-background text-[#5f5248] hover:bg-surface-muted"
                      }`}
                    >
                      {isEn ? b.shortEn : b.shortKo}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Title */}
            <div>
              <label className="mb-1 block text-xs font-bold text-[#5f5248]">
                {pick("제목 *", "Title *")}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  isEn
                    ? activeComposerBoard.placeholderTitleEn
                    : activeComposerBoard.placeholderTitleKo
                }
                className="w-full rounded-xl border border-border-subtle bg-background px-3.5 py-2.5 text-sm outline-none focus:border-caramel"
              />
            </div>

            {/* 3. Body */}
            <div>
              <label className="mb-1 block text-xs font-bold text-[#5f5248]">
                {pick("내용 *", "Content *")}
              </label>
              <textarea
                rows={5}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={
                  isEn
                    ? activeComposerBoard.placeholderBodyEn
                    : activeComposerBoard.placeholderBodyKo
                }
                className="w-full rounded-xl border border-border-subtle bg-background px-3.5 py-2.5 text-sm leading-relaxed outline-none focus:border-caramel"
              />
            </div>

            {/* 4. Photos & Tags (Optional) */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5f5248]">
                  {pick("사진 첨부 (선택, 최대 3장)", "Photos (Optional, up to 3)")}
                </label>
                <ImageUploader
                  bucket="homecafe-photos"
                  value={postPhotos}
                  onChange={setPostPhotos}
                  maxFiles={3}
                  label={pick("사진 추가", "Add Photo")}
                  compact
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5f5248]">
                  {pick("태그 (선택, 쉼표 구분)", "Tags (Optional, comma-separated)")}
                </label>
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  placeholder={pick(
                    "예: 오늘의커피, 성수카페, 핸드드립",
                    "e.g. morningcup, seoulcafe, v60"
                  )}
                  className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 text-xs outline-none focus:border-caramel"
                />
              </div>
            </div>

            {/* 5. Collapsible Optional Brewing Recipe / Bean Attachment */}
            <div className="rounded-2xl border border-border-subtle bg-background/70">
              <button
                type="button"
                onClick={() => setAttachRecipe((v) => !v)}
                className="flex w-full items-center justify-between px-4 py-2.5 text-xs font-semibold text-espresso"
              >
                <span className="flex items-center gap-2">
                  <Timer className="h-3.5 w-3.5 text-caramel" />
                  {pick(
                    "추출 레시피 · 원두 정보 함께 첨부하기 (선택)",
                    "Attach Brew Recipe & Bean Info (Optional)"
                  )}
                </span>
                {attachRecipe ? (
                  <ChevronUp className="h-4 w-4 text-[#7c6d63]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#7c6d63]" />
                )}
              </button>

              {attachRecipe && (
                <div className="space-y-3 border-t border-border-subtle p-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[#5f5248]">
                        {pick("추출 방식", "Brew Method")}
                      </label>
                      <select
                        value={brewMethod}
                        onChange={(e) =>
                          setBrewMethod(e.target.value as BrewMethod)
                        }
                        className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs outline-none focus:border-caramel"
                      >
                        {(
                          Object.keys(BREW_METHOD_I18N) as BrewMethod[]
                        ).map((key) => (
                          <option key={key} value={key}>
                            {getBrewMethodLabel(key, locale)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[#5f5248]">
                        {pick("내 원두 기록 연결", "Link Bean Log")}
                      </label>
                      <select
                        value={beanLogId}
                        onChange={(e) => setBeanLogId(e.target.value)}
                        className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs outline-none focus:border-caramel"
                      >
                        <option value="">{pick("선택 안 함", "None")}</option>
                        {beanLogs.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.bean_name} ({b.roaster_name})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#6e6056]">
                        {pick("원두 (g)", "Dose (g)")}
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={doseG}
                        onChange={(e) => setDoseG(e.target.value)}
                        placeholder="15"
                        className="w-full rounded-xl border border-border-subtle bg-surface px-2.5 py-1.5 text-xs outline-none focus:border-caramel"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#6e6056]">
                        {pick("물량 (ml)", "Water (ml)")}
                      </label>
                      <input
                        type="number"
                        value={waterMl}
                        onChange={(e) => setWaterMl(e.target.value)}
                        placeholder="240"
                        className="w-full rounded-xl border border-border-subtle bg-surface px-2.5 py-1.5 text-xs outline-none focus:border-caramel"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#6e6056]">
                        {pick("온도 (°C)", "Temp (°C)")}
                      </label>
                      <input
                        type="number"
                        value={waterTempC}
                        onChange={(e) => setWaterTempC(e.target.value)}
                        placeholder="92"
                        className="w-full rounded-xl border border-border-subtle bg-surface px-2.5 py-1.5 text-xs outline-none focus:border-caramel"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#6e6056]">
                        {pick("시간 (초)", "Time (s)")}
                      </label>
                      <input
                        type="number"
                        value={totalTimeSec}
                        onChange={(e) => setTotalTimeSec(e.target.value)}
                        placeholder="150"
                        className="w-full rounded-xl border border-border-subtle bg-surface px-2.5 py-1.5 text-xs outline-none focus:border-caramel"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="mb-1 block text-[11px] font-medium text-[#6e6056]">
                        {pick("분쇄도", "Grind")}
                      </label>
                      <input
                        type="text"
                        value={grindSize}
                        onChange={(e) => setGrindSize(e.target.value)}
                        placeholder="24클릭"
                        className="w-full rounded-xl border border-border-subtle bg-surface px-2.5 py-1.5 text-xs outline-none focus:border-caramel"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {postError && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {postError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setShowComposer(false);
                  setEditingPostId(null);
                }}
                className="rounded-xl border border-border-subtle bg-background px-4 py-2 text-xs font-semibold text-[#5f5248] hover:bg-surface-muted"
              >
                {pick("취소", "Cancel")}
              </button>
              <button
                type="submit"
                disabled={submittingPost}
                className="rounded-xl bg-espresso px-5 py-2 text-xs font-bold text-amber-50 hover:bg-espresso/90 disabled:opacity-60"
              >
                {submittingPost
                  ? pick("등록 중...", "Posting...")
                  : editingPostId
                    ? pick("수정 완료", "Save Changes")
                    : pick("글 등록하기", "Publish Post")}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Interactive Brew Timer Modal (for posts with attached recipes) */}
      {timerPost && (
        <BrewTimerModal
          key={timerPost.key}
          open={true}
          title={timerPost.title}
          brewMethod={timerPost.brewMethod}
          recipe={timerPost.recipe}
          onClose={() => setTimerPost(null)}
        />
      )}
    </div>
  );
}
