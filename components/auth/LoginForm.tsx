"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Coffee } from "lucide-react";
import { AuthCardContent, type AuthMode } from "@/components/auth/AuthCardContent";
import type { RegionSource } from "@/lib/geo/region";
import { useLocale } from "@/lib/i18n/LocaleContext";

interface LoginFormProps {
  isConfigured: boolean;
  isDomesticUser?: boolean;
  regionSource?: RegionSource;
  nextPath?: string;
  initialMode?: AuthMode;
  initialErrorCode?: string | null;
}

export function LoginForm({
  isConfigured,
  isDomesticUser = true,
  regionSource = "accept_language",
  nextPath = "/",
  initialMode = "signin",
  initialErrorCode = null,
}: LoginFormProps) {
  const router = useRouter();
  const { locale, setLocale, pick } = useLocale();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-border-subtle bg-surface p-7 sm:p-8 shadow-sm">
        <div className="mb-6 flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7c6d63] hover:text-espresso"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {pick("BrewAtlas 홈으로 돌아가기", "Back to BrewAtlas")}
          </Link>

          <div
            role="group"
            aria-label={pick("언어 선택", "Language switcher")}
            className="inline-flex items-center rounded-full border border-border-subtle bg-background p-0.5 text-[11px] font-bold"
          >
            <button
              type="button"
              onClick={() => setLocale("ko")}
              className={`rounded-full px-2 py-0.5 transition ${
                locale === "ko"
                  ? "bg-espresso text-amber-50"
                  : "text-[#6e6056] hover:text-espresso"
              }`}
            >
              KR
            </button>
            <button
              type="button"
              onClick={() => setLocale("en")}
              className={`rounded-full px-2 py-0.5 transition ${
                locale === "en"
                  ? "bg-espresso text-amber-50"
                  : "text-[#6e6056] hover:text-espresso"
              }`}
            >
              EN
            </button>
          </div>
        </div>

        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-espresso text-amber-50">
            <Coffee className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-espresso">
              {pick("BrewAtlas 시작하기", "Welcome to BrewAtlas")}
            </h1>
            <p className="text-xs text-[#7c6d63]">
              {pick(
                "원두 도감·전 세계 카페 지도·홈카페 레시피를 저장하세요",
                "Save your bean atlas, cafe pins, and home-brewing recipes"
              )}
            </p>
          </div>
        </div>

        <AuthCardContent
          isConfigured={isConfigured}
          isDomesticUser={isDomesticUser}
          regionSource={regionSource}
          redirectPath={nextPath}
          initialMode={initialMode}
          initialErrorCode={initialErrorCode}
          idPrefix="page"
          onSuccess={() => {
            router.push(nextPath);
            router.refresh();
          }}
        />
      </div>
    </div>
  );
}
