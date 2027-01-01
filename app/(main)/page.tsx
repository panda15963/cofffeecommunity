import { Suspense } from "react";
import { HomeCafeFeed } from "@/components/homecafe/HomeCafeFeed";
import {
  getBeanLogs,
  getCafeCount,
  getCoffeeOrigins,
  getHomeCafePosts,
  getUserInteractions,
} from "@/lib/domain/queries";
import {
  getCommunityLeaderboard,
  getUserBeanEconomySnapshot,
} from "@/lib/economy/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function HomeCafeContent() {
  const supabase = await createSupabaseServerClient();
  const authRes = supabase ? await supabase.auth.getUser() : null;
  const user = authRes?.data.user ?? null;

  const [
    postsRes,
    beansRes,
    originsRes,
    cafeCount,
    interactions,
    economySnapshot,
    leaderboard,
  ] = await Promise.all([
    getHomeCafePosts(),
    getBeanLogs(),
    getCoffeeOrigins(),
    getCafeCount(),
    getUserInteractions(),
    getUserBeanEconomySnapshot(supabase, user),
    getCommunityLeaderboard(supabase, 5),
  ]);

  return (
    <HomeCafeFeed
      initialPosts={postsRes.data}
      beanLogs={beansRes.data}
      initialLikedPostIds={interactions.likedPostIds}
      initialSavedPostIds={interactions.savedPostIds}
      initialFollowingUserIds={interactions.followingUserIds}
      economySnapshot={economySnapshot}
      leaderboard={leaderboard}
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
        <div className="w-full px-4 py-12 text-center text-sm text-[#7c6d63] sm:px-6 lg:px-8">
          커피 커뮤니티 게시판을 불러오는 중...
        </div>
      }
    >
      <HomeCafeContent />
    </Suspense>
  );
}
