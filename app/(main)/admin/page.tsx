import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ShieldAlert } from "lucide-react";
import {
  AdminDashboard,
  type AdminBeanRow,
  type AdminCafeRow,
  type AdminCommentRow,
  type AdminPostRow,
  type AdminReportRow,
  type AdminReviewRow,
  type AdminUserRow,
} from "@/components/admin/AdminDashboard";
import type { ReportTargetType } from "@/app/actions/reports";
import { LoginTriggerButton } from "@/components/auth/LoginTriggerButton";
import {
  createSupabaseServiceClient,
  getAdminAccess,
} from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "관리자 콘솔",
};

async function AdminPageContent() {
  const access = await getAdminAccess();

  if (!access.isAdmin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-espresso text-amber-300">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-bold text-espresso">
          관리자 전용 페이지입니다
        </h1>
        <p className="text-xs leading-relaxed text-[#7c6d63]">
          {access.isSignedIn
            ? `현재 로그인된 계정(${access.email ?? ""})에는 관리자 권한이 없습니다.`
            : "관리자 계정(seok7521@gmail.com)으로 로그인하면 커뮤니티 운영 콘솔에 접근할 수 있습니다."}
        </p>
        <div className="flex items-center justify-center gap-2 pt-2">
          {!access.isSignedIn && <LoginTriggerButton label="관리자 로그인" />}
          <Link
            href="/"
            className="rounded-full border border-border-subtle bg-surface px-4 py-2 text-xs font-semibold text-espresso hover:bg-surface-muted"
          >
            홈으로 돌아가기
          </Link>
        </div>
      </div>
    );
  }

  const client =
    createSupabaseServiceClient() ?? (await createSupabaseServerClient());

  if (!client) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center text-sm text-[#7c6d63]">
        Supabase 연결 설정이 필요합니다.
      </div>
    );
  }

  const [
    usersCountRes,
    postsCountRes,
    beansCountRes,
    cafesCountRes,
    reviewsCountRes,
    commentsCountRes,
    postsRes,
    beansRes,
    cafesRes,
    commentsRes,
    reviewsRes,
    profilesRes,
    reportsRes,
  ] = await Promise.all([
    client.from("profiles").select("id", { count: "exact", head: true }),
    client.from("homecafe_posts").select("id", { count: "exact", head: true }),
    client.from("bean_logs").select("id", { count: "exact", head: true }),
    client.from("cafes").select("id", { count: "exact", head: true }),
    client.from("cafe_reviews").select("id", { count: "exact", head: true }),
    client.from("post_comments").select("id", { count: "exact", head: true }),
    client
      .from("homecafe_posts")
      .select(
        "id, title, brew_method, like_count, comment_count, created_at, profiles:user_id(display_name)"
      )
      .order("created_at", { ascending: false })
      .limit(40),
    client
      .from("bean_logs")
      .select(
        "id, bean_name, roaster_name, rating, tasted_at, profiles:user_id(display_name)"
      )
      .order("tasted_at", { ascending: false })
      .limit(40),
    client
      .from("cafes")
      .select(
        "id, name, country_code, city, address, is_roastery, review_count, avg_rating"
      )
      .order("created_at", { ascending: false })
      .limit(50),
    client
      .from("post_comments")
      .select("id, content, created_at, profiles:user_id(display_name)")
      .order("created_at", { ascending: false })
      .limit(30),
    client
      .from("cafe_reviews")
      .select(
        "id, rating, content, visited_at, profiles:user_id(display_name), cafes:cafe_id(name)"
      )
      .order("visited_at", { ascending: false })
      .limit(30),
    client
      .from("profiles")
      .select("id, display_name, username, role, created_at")
      .order("created_at", { ascending: false })
      .limit(50),
    client
      .from("content_reports")
      .select(
        "id, target_type, target_id, reason, details, status, created_at, reporter:reporter_id(display_name)"
      )
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  // Fallback query for profiles if `role` migration hasn't been pushed yet
  let rawProfiles = (profilesRes.data ?? []) as Record<string, unknown>[];
  if (profilesRes.error && /role/i.test(profilesRes.error.message)) {
    const fb = await client
      .from("profiles")
      .select("id, display_name, username, created_at")
      .order("created_at", { ascending: false })
      .limit(50);
    rawProfiles = (fb.data ?? []).map((r) => ({ ...r, role: "user" }));
  }

  const initialPosts: AdminPostRow[] = (
    (postsRes.data ?? []) as Record<string, unknown>[]
  ).map((r) => {
    const prof = Array.isArray(r.profiles)
      ? (r.profiles[0] as { display_name?: string } | undefined)
      : (r.profiles as { display_name?: string } | null);
    return {
      id: String(r.id),
      title: String(r.title),
      author_name: prof?.display_name ?? "Brewer",
      brew_method: String(r.brew_method ?? ""),
      like_count: Number(r.like_count ?? 0),
      comment_count: Number(r.comment_count ?? 0),
      created_at: String(r.created_at ?? ""),
    };
  });

  const initialBeans: AdminBeanRow[] = (
    (beansRes.data ?? []) as Record<string, unknown>[]
  ).map((r) => {
    const prof = Array.isArray(r.profiles)
      ? (r.profiles[0] as { display_name?: string } | undefined)
      : (r.profiles as { display_name?: string } | null);
    return {
      id: String(r.id),
      bean_name: String(r.bean_name),
      roaster_name: String(r.roaster_name),
      author_name: prof?.display_name ?? "Brewer",
      rating: Number(r.rating ?? 0),
      tasted_at: String(r.tasted_at ?? ""),
    };
  });

  const initialCafes: AdminCafeRow[] = (
    (cafesRes.data ?? []) as Record<string, unknown>[]
  ).map((r) => ({
    id: String(r.id),
    name: String(r.name),
    country_code: String(r.country_code ?? "KR"),
    city: String(r.city ?? ""),
    address: String(r.address ?? ""),
    is_roastery: Boolean(r.is_roastery),
    review_count: Number(r.review_count ?? 0),
    avg_rating: Number(r.avg_rating ?? 0),
  }));

  const initialComments: AdminCommentRow[] = (
    (commentsRes.data ?? []) as Record<string, unknown>[]
  ).map((r) => {
    const prof = Array.isArray(r.profiles)
      ? (r.profiles[0] as { display_name?: string } | undefined)
      : (r.profiles as { display_name?: string } | null);
    return {
      id: String(r.id),
      content: String(r.content ?? ""),
      author_name: prof?.display_name ?? "Brewer",
      created_at: String(r.created_at ?? ""),
    };
  });

  const initialReviews: AdminReviewRow[] = (
    (reviewsRes.data ?? []) as Record<string, unknown>[]
  ).map((r) => {
    const prof = Array.isArray(r.profiles)
      ? (r.profiles[0] as { display_name?: string } | undefined)
      : (r.profiles as { display_name?: string } | null);
    const cafe = Array.isArray(r.cafes)
      ? (r.cafes[0] as { name?: string } | undefined)
      : (r.cafes as { name?: string } | null);
    return {
      id: String(r.id),
      cafe_name: cafe?.name ?? "Cafe",
      author_name: prof?.display_name ?? "Brewer",
      rating: Number(r.rating ?? 0),
      content: String(r.content ?? ""),
      visited_at: String(r.visited_at ?? ""),
    };
  });

  const initialUsers: AdminUserRow[] = rawProfiles.map((r) => ({
    id: String(r.id),
    display_name: String(r.display_name ?? "Brewer"),
    username: String(r.username ?? ""),
    role: r.role === "admin" || String(r.id) === access.userId ? "admin" : "user",
    created_at: String(r.created_at ?? ""),
  }));

  const initialReports: AdminReportRow[] = reportsRes.error
    ? []
    : ((reportsRes.data ?? []) as Record<string, unknown>[]).map((r) => {
        const rep = Array.isArray(r.reporter)
          ? (r.reporter[0] as { display_name?: string } | undefined)
          : (r.reporter as { display_name?: string } | null);
        return {
          id: String(r.id),
          target_type: String(r.target_type) as ReportTargetType,
          target_id: String(r.target_id),
          reason: String(r.reason ?? ""),
          details: String(r.details ?? ""),
          status:
            r.status === "resolved" || r.status === "dismissed"
              ? r.status
              : "open",
          reporter_name: rep?.display_name ?? "Member",
          created_at: String(r.created_at ?? ""),
        };
      });

  return (
    <AdminDashboard
      adminEmail={access.email ?? "admin"}
      currentUserId={access.userId ?? ""}
      stats={{
        users: usersCountRes.count ?? initialUsers.length,
        posts: postsCountRes.count ?? initialPosts.length,
        beans: beansCountRes.count ?? initialBeans.length,
        cafes: cafesCountRes.count ?? initialCafes.length,
        reviews: reviewsCountRes.count ?? initialReviews.length,
        comments: commentsCountRes.count ?? initialComments.length,
      }}
      initialPosts={initialPosts}
      initialBeans={initialBeans}
      initialCafes={initialCafes}
      initialComments={initialComments}
      initialReviews={initialReviews}
      initialUsers={initialUsers}
      initialReports={initialReports}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-[#7c6d63]">
          관리자 콘솔을 불러오는 중...
        </div>
      }
    >
      <AdminPageContent />
    </Suspense>
  );
}
