import type { Metadata } from "next";
import { Suspense } from "react";
import { CafeWorldMap } from "@/components/maps/CafeWorldMap";
import {
  getUserCafeCollections,
  getUserInteractions,
} from "@/lib/domain/queries";
import { getAllWorldCountries } from "@/lib/domain/world-countries-server";
import { getGoogleMapsApiKey, getMapStyleUrl } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "전 세계 카페 지도",
};

async function CafeMapContent() {
  const [interactions, countries, collections] = await Promise.all([
    getUserInteractions(),
    Promise.resolve(getAllWorldCountries()),
    getUserCafeCollections(),
  ]);

  return (
    <CafeWorldMap
      countries={countries}
      initialSavedCafeIds={interactions.savedCafeIds}
      initialCollections={collections}
      googleMapsApiKey={getGoogleMapsApiKey()}
      mapStyleUrl={getMapStyleUrl()}
    />
  );
}

export default function CafeMapPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-[#7c6d63]">
          전 세계 카페 지도를 불러오는 중...
        </div>
      }
    >
      <CafeMapContent />
    </Suspense>
  );
}
