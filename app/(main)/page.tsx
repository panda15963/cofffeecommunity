import { Suspense } from "react";
import { HomeCafeFeed } from "@/components/homecafe/HomeCafeFeed";
import {
  getBeanLogs,
  getCafeCount,
  getCoffeeOrigins,
  getHomeCafePosts,
  getUserInteractions,
} from "@/lib/domain/queries";

async function HomeCafeContent() {
  const [postsRes, beansRes, originsRes, cafeCount, interactions] =
    await Promise.all([
      getHomeCafePosts(),
      getBeanLogs(),
      getCoffeeOrigins(),
      getCafeCount(),
      getUserInteractions(),
    ]);

  return (
    <HomeCafeFeed
      initialPosts={postsRes.data}
      beanLogs={beansRes.data}
      initialLikedPostIds={interactions.likedPostIds}
      initialSavedPostIds={interactions.savedPostIds}
      initialFollowingUserIds={interactions.followingUserIds}
      stats={{
        beanCount: beansRes.data.length,
        originCount: originsRes.data.length,
        cafeCount,
      }}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-[#7c6d63]">
          커피 커뮤니티 게시판을 불러오는 중...
        </div>
      }
    >
      <HomeCafeContent />
    </Suspense>
  );
}
