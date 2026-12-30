import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { BeanLogWorkbench } from "@/components/beans/BeanLogWorkbench";
import { getBeanLogs, getCoffeeOrigins } from "@/lib/domain/queries";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "원두 기록",
};

interface BeansPageProps {
  searchParams: Promise<{
    originId?: string;
    country?: string;
    farm?: string;
    variety?: string;
  }>;
}

async function BeansContent({ searchParams }: BeansPageProps) {
  await io();
  const [logsRes, originsRes, params] = await Promise.all([
    getBeanLogs(),
    getCoffeeOrigins(),
    searchParams,
  ]);

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <BeanLogWorkbench
      initialLogs={logsRes.data}
      origins={originsRes.data}
      isDemoMode={!isSupabaseConfigured()}
      todayIso={todayIso}
      prefill={{
        originId: params.originId,
        countryCode: params.country,
        farmName: params.farm,
        variety: params.variety,
      }}
    />
  );
}

export default function BeansPage(props: BeansPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-[#7c6d63]">
          원두 기록을 불러오는 중...
        </div>
      }
    >
      <BeansContent searchParams={props.searchParams} />
    </Suspense>
  );
}
