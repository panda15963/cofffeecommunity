"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("BrewAtlas runtime error:", error);
  }, [error]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 py-16 text-center">
      <div className="max-w-md space-y-5 rounded-3xl border border-border-subtle bg-surface p-8 shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-900">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-bold text-espresso">
            일시적인 오류가 발생했습니다
          </h1>
          <p className="text-xs leading-relaxed text-[#7c6d63]">
            잠시 후 다시 시도하거나 홈 화면으로 이동해 주세요. 문제가 계속되면
            seok7521@gmail.com으로 알려주시면 빠르게 확인하겠습니다.
          </p>
        </div>

        <div className="flex items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-1.5 rounded-full bg-espresso px-4 py-2 text-xs font-semibold text-amber-50 hover:bg-espresso/90"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            다시 시도
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-background px-4 py-2 text-xs font-semibold text-espresso hover:bg-surface-muted"
          >
            <Home className="h-3.5 w-3.5" />
            홈으로
          </Link>
        </div>
      </div>
    </div>
  );
}
