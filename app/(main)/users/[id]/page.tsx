import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { PublicProfileView } from "@/components/profile/PublicProfileView";
import { getPublicUserProfile } from "@/lib/domain/queries";

interface UserProfilePageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: UserProfilePageProps): Promise<Metadata> {
  const { id } = await params;
  const profile = await getPublicUserProfile(id);
  if (!profile) {
    return { title: "브루어 프로필" };
  }
  return {
    title: `${profile.display_name} (@${profile.username})`,
    description:
      profile.bio ||
      `${profile.display_name}님의 홈카페 레시피 ${profile.posts.length}건과 원두 테이스팅 노트 ${profile.beanLogs.length}건`,
  };
}

async function UserProfileContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getPublicUserProfile(id);

  if (!data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center space-y-4">
        <h1 className="text-xl font-bold text-espresso">
          브루어 프로필을 찾을 수 없습니다
        </h1>
        <p className="text-xs text-[#7c6d63]">
          탈퇴했거나 존재하지 않는 사용자입니다.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full bg-espresso px-4 py-2 text-xs font-semibold text-amber-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          홈카페 피드로 돌아가기
        </Link>
      </div>
    );
  }

  return <PublicProfileView data={data} />;
}

export default function UserProfilePage({ params }: UserProfilePageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 text-xs text-[#7c6d63]">
          프로필을 불러오는 중...
        </div>
      }
    >
      <UserProfileContent params={params} />
    </Suspense>
  );
}
