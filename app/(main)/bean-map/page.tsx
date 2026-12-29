import type { Metadata } from "next";
import { Suspense } from "react";
import { BeanOriginMap } from "@/components/maps/BeanOriginMap";
import { getBeanLogs, getBeanMapStats } from "@/lib/domain/queries";
import { getGoogleMapsApiKey, getMapStyleUrl } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "전 세계 원두 지도",
};

async function BeanMapContent() {
  const supabase = await createSupabaseServerClient();
  const userResult = supabase ? await supabase.auth.getUser() : null;
  const userId = userResult?.data.user?.id ?? null;

  const [communityStatsRes, personalStatsRes, logsRes] = await Promise.all([
    getBeanMapStats(null),
    getBeanMapStats(userId ?? "demo-user"),
    getBeanLogs(),
  ]);

  return (
    <BeanOriginMap
      communityStats={communityStatsRes.data}
      personalStats={personalStatsRes.data}
      beanLogs={logsRes.data}
      googleMapsApiKey={getGoogleMapsApiKey()}
      mapStyleUrl={getMapStyleUrl()}
      currentUserId={userId}
    />
  );
}

export default function BeanMapPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-[#7c6d63]">
          전 세계 원두 산지 지도를 불러오는 중...
        </div>
      }
    >
      <BeanMapContent />
    </Suspense>
  );
}
