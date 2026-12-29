import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, ExternalLink, MapPin, Star } from "lucide-react";
import { CountryFlag } from "@/components/ui/CountryFlag";
import { getCafeCollectionBySlug } from "@/lib/domain/queries";

interface TourPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: TourPageProps): Promise<Metadata> {
  const { slug } = await params;
  const col = await getCafeCollectionBySlug(slug);
  if (!col) {
    return { title: "카페 투어 컬렉션" };
  }
  return {
    title: `${col.title} · 카페 투어`,
    description:
      col.description ||
      `${col.author_name ?? "브루어"}님이 큐레이션한 ${col.items.length}곳의 스페셜티 카페 투어 코스`,
  };
}

async function TourDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const collection = await getCafeCollectionBySlug(slug);

  if (!collection) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center space-y-4">
        <h1 className="text-xl font-bold text-espresso">
          카페 투어 컬렉션을 찾을 수 없습니다
        </h1>
        <p className="text-xs text-[#7c6d63]">
          삭제되었거나 비공개로 전환된 투어 링크입니다.
        </p>
        <Link
          href="/cafe-map"
          className="inline-flex items-center gap-1.5 rounded-full bg-espresso px-4 py-2 text-xs font-semibold text-amber-50"
        >
          <MapPin className="h-3.5 w-3.5" />
          전 세계 카페 지도로 돌아가기
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      <Link
        href="/cafe-map"
        className="inline-flex items-center gap-1 text-xs font-semibold text-[#6e6056] hover:text-espresso"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        전 세계 카페 지도로 돌아가기
      </Link>

      <div className="rounded-3xl border border-caramel/25 bg-gradient-to-r from-[#3a2216] to-[#68371c] p-6 text-amber-50 space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-xs text-amber-200">
          <span className="rounded-full bg-white/15 px-3 py-0.5 font-semibold">
            카페 투어 코스 · {collection.items.length}곳
          </span>
          {collection.city_tag && (
            <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 font-semibold">
              #{collection.city_tag}
            </span>
          )}
        </div>
        <h1 className="text-2xl font-bold">{collection.title}</h1>
        {collection.description && (
          <p className="text-xs text-amber-100/85">{collection.description}</p>
        )}
        <div className="pt-1 text-[11px] text-amber-200/80">
          큐레이터: {collection.author_name ?? "BrewAtlas 브루어"}
        </div>
      </div>

      {collection.items.length === 0 ? (
        <div className="rounded-3xl border border-border-subtle bg-surface p-8 text-center text-xs text-[#7c6d63]">
          아직 이 투어에 담긴 카페가 없습니다. 카페 지도에서 카페를 추가해
          보세요!
        </div>
      ) : (
        <div className="space-y-3">
          {collection.items.map((item, idx) => (
            <div
              key={item.id}
              className="flex flex-col gap-3 rounded-3xl border border-border-subtle bg-surface p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-espresso text-xs font-bold text-amber-50">
                  {idx + 1}
                </span>
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-caramel">
                    <CountryFlag code={item.cafe.country_code} size="xs" />
                    <span>{item.cafe.city}</span>
                    {item.cafe.is_roastery && <span>· 로스터리</span>}
                  </div>
                  <h2 className="text-base font-bold text-espresso">
                    {item.cafe.name}
                  </h2>
                  <p className="text-xs text-[#6e6056]">{item.cafe.address}</p>
                  {item.note && (
                    <p className="rounded-xl bg-background px-3 py-1.5 text-xs text-espresso">
                      메모: {item.note}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {item.cafe.avg_rating > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
                    <Star className="h-3.5 w-3.5 fill-amber-600 text-amber-600" />
                    {item.cafe.avg_rating.toFixed(1)}
                  </span>
                )}
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${item.cafe.name} ${item.cafe.city}`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-background px-3 py-1.5 text-xs font-semibold text-espresso hover:bg-surface-muted"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  지도 열기
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function SharedCafeTourPage({ params }: TourPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-[#7c6d63]">
          카페 투어 코스를 불러오는 중...
        </div>
      }
    >
      <TourDetailContent params={params} />
    </Suspense>
  );
}
