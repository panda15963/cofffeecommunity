"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Coffee,
  MapPin,
  MessageSquare,
  Search,
  ShieldCheck,
  Store,
  Trash2,
  Users,
} from "lucide-react";
import {
  adminDeleteBeanLogAction,
  adminDeleteCafeAction,
  adminDeleteCafeReviewAction,
  adminDeleteCommentAction,
  adminDeletePostAction,
  adminToggleCafeRoasteryAction,
  adminUpdateUserRoleAction,
} from "@/app/actions/admin";
import {
  adminDeleteReportedContentAction,
  adminUpdateReportStatusAction,
  type ReportTargetType,
} from "@/app/actions/reports";
import { CountryFlag } from "@/components/ui/CountryFlag";
import { useLocale } from "@/lib/i18n/LocaleContext";

export interface AdminPostRow {
  id: string;
  title: string;
  author_name: string;
  brew_method: string;
  like_count: number;
  comment_count: number;
  created_at: string;
}

export interface AdminBeanRow {
  id: string;
  bean_name: string;
  roaster_name: string;
  author_name: string;
  rating: number;
  tasted_at: string;
}

export interface AdminCafeRow {
  id: string;
  name: string;
  country_code: string;
  city: string;
  address: string;
  is_roastery: boolean;
  review_count: number;
  avg_rating: number;
}

export interface AdminCommentRow {
  id: string;
  content: string;
  author_name: string;
  created_at: string;
}

export interface AdminReviewRow {
  id: string;
  cafe_name: string;
  author_name: string;
  rating: number;
  content: string;
  visited_at: string;
}

export interface AdminUserRow {
  id: string;
  display_name: string;
  username: string;
  role: "admin" | "user";
  created_at: string;
}

export interface AdminReportRow {
  id: string;
  target_type: ReportTargetType;
  target_id: string;
  reason: string;
  details: string;
  status: "open" | "resolved" | "dismissed";
  reporter_name: string;
  created_at: string;
}

export interface AdminDashboardProps {
  adminEmail: string;
  currentUserId: string;
  stats: {
    users: number;
    posts: number;
    beans: number;
    cafes: number;
    reviews: number;
    comments: number;
  };
  initialPosts: AdminPostRow[];
  initialBeans: AdminBeanRow[];
  initialCafes: AdminCafeRow[];
  initialComments: AdminCommentRow[];
  initialReviews: AdminReviewRow[];
  initialUsers: AdminUserRow[];
  initialReports: AdminReportRow[];
}

type AdminTab = "reports" | "posts" | "beans" | "cafes" | "moderation" | "users";

export function AdminDashboard({
  adminEmail,
  currentUserId,
  stats,
  initialPosts,
  initialBeans,
  initialCafes,
  initialComments,
  initialReviews,
  initialUsers,
  initialReports,
}: AdminDashboardProps) {
  const { pick } = useLocale();
  const openReportCount = initialReports.filter((r) => r.status === "open").length;
  const [tab, setTab] = useState<AdminTab>(
    openReportCount > 0 ? "reports" : "posts"
  );
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [posts, setPosts] = useState(initialPosts);
  const [beans, setBeans] = useState(initialBeans);
  const [cafes, setCafes] = useState(initialCafes);
  const [comments, setComments] = useState(initialComments);
  const [reviews, setReviews] = useState(initialReviews);
  const [users, setUsers] = useState(initialUsers);
  const [reports, setReports] = useState(initialReports);
  const currentOpenReports = reports.filter((r) => r.status === "open").length;

  const q = search.trim().toLowerCase();

  const filteredPosts = useMemo(
    () =>
      posts.filter(
        (p) =>
          !q ||
          p.title.toLowerCase().includes(q) ||
          p.author_name.toLowerCase().includes(q)
      ),
    [posts, q]
  );

  const filteredBeans = useMemo(
    () =>
      beans.filter(
        (b) =>
          !q ||
          b.bean_name.toLowerCase().includes(q) ||
          b.roaster_name.toLowerCase().includes(q) ||
          b.author_name.toLowerCase().includes(q)
      ),
    [beans, q]
  );

  const filteredCafes = useMemo(
    () =>
      cafes.filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q) ||
          c.address.toLowerCase().includes(q)
      ),
    [cafes, q]
  );

  const filteredUsers = useMemo(
    () =>
      users.filter(
        (u) =>
          !q ||
          u.display_name.toLowerCase().includes(q) ||
          u.username.toLowerCase().includes(q)
      ),
    [users, q]
  );

  async function runAction(
    id: string,
    fn: () => Promise<{ ok: boolean; error?: string }>,
    onSuccess: () => void,
    successMsg: string
  ) {
    setBusyId(id);
    setNotice(null);
    const res = await fn();
    setBusyId(null);
    if (!res.ok) {
      setNotice({ type: "err", text: res.error ?? "작업에 실패했습니다." });
      return;
    }
    onSuccess();
    setNotice({ type: "ok", text: successMsg });
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col gap-3 rounded-3xl border border-caramel/30 bg-gradient-to-r from-[#2c1a11] to-[#4a2c1d] p-6 text-amber-50 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-0.5 text-[11px] font-bold text-amber-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            {pick("관리자 전용 콘솔", "Admin Console")} · {adminEmail}
          </span>
          <h1 className="text-2xl font-bold tracking-tight">
            {pick("BrewAtlas 운영 관리자", "BrewAtlas Moderation & Admin")}
          </h1>
          <p className="text-xs text-amber-100/80">
            {pick(
              "홈카페 게시글·댓글·원두 기록·커뮤니티 카페 핀·회원 역할(admin/user)을 한곳에서 관리합니다.",
              "Moderate posts, comments, bean logs, community cafes, and member roles in one console."
            )}
          </p>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: pick("총 회원", "Members"), value: stats.users, icon: Users },
          {
            label: pick("홈카페 글", "Posts"),
            value: stats.posts,
            icon: Coffee,
          },
          {
            label: pick("원두 기록", "Bean Logs"),
            value: stats.beans,
            icon: BookOpen,
          },
          {
            label: pick("등록 카페", "Cafes"),
            value: stats.cafes,
            icon: MapPin,
          },
          {
            label: pick("방문 리뷰", "Reviews"),
            value: stats.reviews,
            icon: Store,
          },
          {
            label: pick("댓글", "Comments"),
            value: stats.comments,
            icon: MessageSquare,
          },
        ].map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="rounded-2xl border border-border-subtle bg-surface p-4 shadow-xs"
          >
            <Icon className="h-4 w-4 text-caramel" />
            <div className="mt-2 text-2xl font-bold text-espresso">
              {value.toLocaleString()}
            </div>
            <div className="text-xs text-[#7c6d63]">{label}</div>
          </div>
        ))}
      </div>

      {notice && (
        <div
          className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold ${
            notice.type === "ok"
              ? "border border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border border-red-200 bg-red-50 text-red-900"
          }`}
        >
          {notice.type === "ok" && <CheckCircle2 className="h-4 w-4 shrink-0" />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Tabs + Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              [
                "reports",
                pick(
                  `신고함 (${currentOpenReports})`,
                  `Reports (${currentOpenReports})`
                ),
              ],
              ["posts", pick(`홈카페 글 (${posts.length})`, `Posts (${posts.length})`)],
              ["beans", pick(`원두 기록 (${beans.length})`, `Beans (${beans.length})`)],
              ["cafes", pick(`카페 (${cafes.length})`, `Cafes (${cafes.length})`)],
              [
                "moderation",
                pick(
                  `댓글·리뷰 (${comments.length + reviews.length})`,
                  `Comments & Reviews (${comments.length + reviews.length})`
                ),
              ],
              ["users", pick(`회원·권한 (${users.length})`, `Members (${users.length})`)],
            ] as [AdminTab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setTab(key);
                setSearch("");
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === key
                  ? "bg-espresso text-amber-50"
                  : "border border-border-subtle bg-surface text-[#5f5248] hover:bg-surface-muted"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a7c71]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={pick("목록 내 검색...", "Filter items...")}
            className="w-full rounded-full border border-border-subtle bg-surface py-1.5 pl-8 pr-3 text-xs outline-none focus:border-caramel"
          />
        </div>
      </div>

      {/* Tab Content */}
      <div className="rounded-3xl border border-border-subtle bg-surface p-5 shadow-xs">
        {tab === "reports" && (
          <div className="divide-y divide-border-subtle">
            {reports.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#7c6d63]">
                {pick("접수된 신고가 없습니다.", "No reports submitted yet.")}
              </p>
            ) : (
              reports.map((rep) => (
                <div
                  key={rep.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5 font-bold text-espresso">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          rep.status === "open"
                            ? "bg-red-50 text-red-600"
                            : "bg-emerald-50 text-emerald-800"
                        }`}
                      >
                        {rep.status === "open"
                          ? pick("미처리", "Open")
                          : rep.status === "resolved"
                            ? pick("처리완료", "Resolved")
                            : pick("기각", "Dismissed")}
                      </span>
                      <span>[{rep.target_type}]</span>
                      <span>{rep.reason}</span>
                    </div>
                    {rep.details && (
                      <p className="text-[#5f5248]">{rep.details}</p>
                    )}
                    <div className="text-[11px] text-[#7c6d63]">
                      {pick("신고자", "Reporter")}: {rep.reporter_name} ·{" "}
                      {rep.created_at.slice(0, 10)}
                    </div>
                  </div>

                  {rep.status === "open" && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === rep.id}
                        onClick={() =>
                          void runAction(
                            rep.id,
                            () =>
                              adminDeleteReportedContentAction(
                                rep.id,
                                rep.target_type,
                                rep.target_id
                              ),
                            () =>
                              setReports((prev) =>
                                prev.map((x) =>
                                  x.id === rep.id
                                    ? { ...x, status: "resolved" }
                                    : x
                                )
                              ),
                            pick(
                              "신고된 콘텐츠를 삭제하고 처리 완료했습니다.",
                              "Reported content deleted and resolved."
                            )
                          )
                        }
                        className="rounded-lg bg-red-50 px-3 py-1.5 font-semibold text-red-600 hover:opacity-85 disabled:opacity-50"
                      >
                        {pick("콘텐츠 삭제", "Delete Content")}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === rep.id}
                        onClick={() =>
                          void runAction(
                            rep.id,
                            () =>
                              adminUpdateReportStatusAction(
                                rep.id,
                                "dismissed"
                              ),
                            () =>
                              setReports((prev) =>
                                prev.map((x) =>
                                  x.id === rep.id
                                    ? { ...x, status: "dismissed" }
                                    : x
                                )
                              ),
                            pick("신고를 기각 처리했습니다.", "Report dismissed.")
                          )
                        }
                        className="rounded-lg border border-border-subtle bg-background px-3 py-1.5 font-semibold text-espresso hover:bg-surface-muted disabled:opacity-50"
                      >
                        {pick("기각", "Dismiss")}
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === "posts" && (
          <div className="divide-y divide-border-subtle">
            {filteredPosts.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#7c6d63]">
                {pick("표시할 홈카페 게시글이 없습니다.", "No posts found.")}
              </p>
            ) : (
              filteredPosts.map((post) => (
                <div
                  key={post.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-espresso">{post.title}</div>
                    <div className="text-[11px] text-[#7c6d63]">
                      {post.author_name} · {post.brew_method} ·{" "}
                      {pick("좋아요", "Likes")} {post.like_count} ·{" "}
                      {pick("댓글", "Comments")} {post.comment_count} ·{" "}
                      {post.created_at.slice(0, 10)}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === post.id}
                    onClick={() =>
                      void runAction(
                        post.id,
                        () => adminDeletePostAction(post.id),
                        () => setPosts((p) => p.filter((x) => x.id !== post.id)),
                        pick("게시글을 삭제했습니다.", "Post deleted.")
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-red-300/60 bg-red-50 px-3 py-1.5 font-semibold text-red-600 hover:opacity-85 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {pick("삭제", "Delete")}
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "beans" && (
          <div className="divide-y divide-border-subtle">
            {filteredBeans.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#7c6d63]">
                {pick("표시할 원두 기록이 없습니다.", "No bean logs found.")}
              </p>
            ) : (
              filteredBeans.map((bean) => (
                <div
                  key={bean.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-espresso">
                      {bean.bean_name}{" "}
                      <span className="font-normal text-[#7c6d63]">
                        ({bean.roaster_name})
                      </span>
                    </div>
                    <div className="text-[11px] text-[#7c6d63]">
                      {bean.author_name} · ★ {bean.rating.toFixed(1)} ·{" "}
                      {bean.tasted_at}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === bean.id}
                    onClick={() =>
                      void runAction(
                        bean.id,
                        () => adminDeleteBeanLogAction(bean.id),
                        () => setBeans((b) => b.filter((x) => x.id !== bean.id)),
                        pick("원두 기록을 삭제했습니다.", "Bean log deleted.")
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-red-300/60 bg-red-50 px-3 py-1.5 font-semibold text-red-600 hover:opacity-85 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {pick("삭제", "Delete")}
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "cafes" && (
          <div className="divide-y divide-border-subtle">
            {filteredCafes.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#7c6d63]">
                {pick("표시할 카페가 없습니다.", "No cafes found.")}
              </p>
            ) : (
              filteredCafes.map((cafe) => (
                <div
                  key={cafe.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 font-bold text-espresso">
                      <CountryFlag code={cafe.country_code} size="xs" />
                      <span>{cafe.name}</span>
                      {cafe.is_roastery && (
                        <span className="rounded-full bg-caramel/15 px-2 py-0.5 text-[10px] text-caramel">
                          {pick("로스터리", "Roastery")}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#7c6d63]">
                      {cafe.city} · {cafe.address} · ★{" "}
                      {cafe.avg_rating.toFixed(1)} ({cafe.review_count})
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === cafe.id}
                      onClick={() =>
                        void runAction(
                          cafe.id,
                          () =>
                            adminToggleCafeRoasteryAction(
                              cafe.id,
                              !cafe.is_roastery
                            ),
                          () =>
                            setCafes((prev) =>
                              prev.map((x) =>
                                x.id === cafe.id
                                  ? { ...x, is_roastery: !x.is_roastery }
                                  : x
                              )
                            ),
                          pick(
                            "로스터리 상태를 변경했습니다.",
                            "Updated roastery status."
                          )
                        )
                      }
                      className="rounded-lg border border-border-subtle bg-background px-2.5 py-1.5 font-semibold text-espresso hover:bg-surface-muted disabled:opacity-50"
                    >
                      {cafe.is_roastery
                        ? pick("로스터리 해제", "Unset Roastery")
                        : pick("로스터리 지정", "Mark Roastery")}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === cafe.id}
                      onClick={() =>
                        void runAction(
                          cafe.id,
                          () => adminDeleteCafeAction(cafe.id),
                          () =>
                            setCafes((prev) =>
                              prev.filter((x) => x.id !== cafe.id)
                            ),
                          pick("카페를 삭제했습니다.", "Cafe deleted.")
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-red-300/60 bg-red-50 px-3 py-1.5 font-semibold text-red-600 hover:opacity-85 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {pick("삭제", "Delete")}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "moderation" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-espresso">
                {pick("최근 홈카페 댓글", "Recent Comments")} ({comments.length})
              </h3>
              <div className="divide-y divide-border-subtle">
                {comments.length === 0 ? (
                  <p className="py-4 text-xs text-[#7c6d63]">
                    {pick("댓글이 없습니다.", "No comments.")}
                  </p>
                ) : (
                  comments.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-start justify-between gap-2 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-espresso">
                          {c.author_name}{" "}
                          <span className="font-normal text-[10px] text-[#7c6d63]">
                            {c.created_at.slice(0, 10)}
                          </span>
                        </div>
                        <p className="text-[#5f5248]">{c.content}</p>
                      </div>
                      <button
                        type="button"
                        disabled={busyId === c.id}
                        onClick={() =>
                          void runAction(
                            c.id,
                            () => adminDeleteCommentAction(c.id),
                            () =>
                              setComments((prev) =>
                                prev.filter((x) => x.id !== c.id)
                              ),
                            pick("댓글을 삭제했습니다.", "Comment deleted.")
                          )
                        }
                        className="shrink-0 rounded-lg bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-600"
                      >
                        {pick("삭제", "Delete")}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold text-espresso">
                {pick("최근 카페 방문 리뷰", "Recent Cafe Reviews")} (
                {reviews.length})
              </h3>
              <div className="divide-y divide-border-subtle">
                {reviews.length === 0 ? (
                  <p className="py-4 text-xs text-[#7c6d63]">
                    {pick("방문 리뷰가 없습니다.", "No reviews.")}
                  </p>
                ) : (
                  reviews.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-start justify-between gap-2 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-espresso">
                          {r.cafe_name} · ★ {r.rating} ({r.author_name})
                        </div>
                        <p className="text-[#5f5248]">{r.content}</p>
                      </div>
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() =>
                          void runAction(
                            r.id,
                            () => adminDeleteCafeReviewAction(r.id),
                            () =>
                              setReviews((prev) =>
                                prev.filter((x) => x.id !== r.id)
                              ),
                            pick("리뷰를 삭제했습니다.", "Review deleted.")
                          )
                        }
                        className="shrink-0 rounded-lg bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-600"
                      >
                        {pick("삭제", "Delete")}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {tab === "users" && (
          <div className="divide-y divide-border-subtle">
            {filteredUsers.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#7c6d63]">
                {pick("등록된 회원이 없습니다.", "No members found.")}
              </p>
            ) : (
              filteredUsers.map((member) => {
                const isSelf = member.id === currentUserId;
                return (
                  <div
                    key={member.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2 font-bold text-espresso">
                        <span>{member.display_name}</span>
                        <span className="text-[11px] font-normal text-[#7c6d63]">
                          @{member.username}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            member.role === "admin"
                              ? "bg-amber-100 text-amber-900"
                              : "bg-surface-muted text-[#6e6056]"
                          }`}
                        >
                          {member.role}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#7c6d63]">
                        {pick("가입일", "Joined")}: {member.created_at.slice(0, 10)}
                      </div>
                    </div>

                    {!isSelf && (
                      <button
                        type="button"
                        disabled={busyId === member.id}
                        onClick={() => {
                          const nextRole =
                            member.role === "admin" ? "user" : "admin";
                          void runAction(
                            member.id,
                            () => adminUpdateUserRoleAction(member.id, nextRole),
                            () =>
                              setUsers((prev) =>
                                prev.map((x) =>
                                  x.id === member.id
                                    ? { ...x, role: nextRole }
                                    : x
                                )
                              ),
                            pick(
                              `권한을 ${nextRole}로 변경했습니다.`,
                              `Role updated to ${nextRole}.`
                            )
                          );
                        }}
                        className="rounded-lg border border-border-subtle bg-background px-3 py-1.5 font-semibold text-espresso hover:bg-surface-muted disabled:opacity-50"
                      >
                        {member.role === "admin"
                          ? pick("일반 회원으로 변경", "Set as User")
                          : pick("관리자 지정", "Make Admin")}
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
