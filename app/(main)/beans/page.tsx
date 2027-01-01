import type { Metadata } from "next";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BeanLogWorkbench } from "@/components/beans/BeanLogWorkbench";
import { getBeanLogs, getCoffeeOrigins } from "@/lib/domain/queries";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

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
  const [supabase, params] = await Promise.all([
    createSupabaseServerClient(),
    searchParams,
  ]);
  const authRes = supabase ? await supabase.auth.getUser() : null;
  const user = authRes?.data.user ?? null;

  if (!supabase || !user) {
    const qs = new URLSearchParams();
    if (params.originId) qs.set("originId", params.originId);
    if (params.country) qs.set("country", params.country);
    if (params.farm) qs.set("farm", params.farm);
    if (params.variety) qs.set("variety", params.variety);
    const target = qs.toString() ? `/beans?${qs.toString()}` : "/beans";
    redirect(`/login?next=${encodeURIComponent(target)}`);
  }

  const [logsRes, originsRes] = await Promise.all([
    getBeanLogs(),
    getCoffeeOrigins(),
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
