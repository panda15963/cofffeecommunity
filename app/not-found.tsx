import Link from "next/link";
import { Coffee, Globe2, Home, MapPin } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 py-16 text-center">
      <div className="max-w-md space-y-5 rounded-3xl border border-border-subtle bg-surface p-8 shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-espresso text-amber-300">
          <Coffee className="h-7 w-7" />
        </div>
        <div className="space-y-1.5">
          <div className="font-mono text-xs font-bold text-caramel">
            404 · PAGE NOT FOUND
          </div>
          <h1 className="text-xl font-bold text-espresso">
            찾으시는 페이지를 발견하지 못했어요
          </h1>
          <p className="text-xs leading-relaxed text-[#7c6d63]">
            주소가 변경되었거나 삭제된 페이지입니다. 아래 메뉴에서 홈카페 피드나
            전 세계 지도로 바로 이동해 보세요.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-espresso px-4 py-2 text-xs font-semibold text-amber-50 hover:bg-espresso/90"
          >
            <Home className="h-3.5 w-3.5" />
            홈으로
          </Link>
          <Link
            href="/cafe-map"
            className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-background px-4 py-2 text-xs font-semibold text-espresso hover:bg-surface-muted"
          >
            <MapPin className="h-3.5 w-3.5 text-caramel" />
            카페 지도
          </Link>
          <Link
            href="/bean-map"
            className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-background px-4 py-2 text-xs font-semibold text-espresso hover:bg-surface-muted"
          >
            <Globe2 className="h-3.5 w-3.5 text-origin" />
            원두 지도
          </Link>
        </div>
      </div>
    </div>
  );
}
