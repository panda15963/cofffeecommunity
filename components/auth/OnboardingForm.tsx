"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AtSign,
  Coffee,
  Loader2,
  User as UserIcon,
  UserPlus,
} from "lucide-react";
import {
  cancelOnboardingAction,
  completeOnboardingAction,
} from "@/app/actions/onboarding";
import { useLocale } from "@/lib/i18n/LocaleContext";

interface OnboardingFormProps {
  initialDisplayName: string;
  initialUsername: string;
  email: string | null;
  providerLabel: string;
  nextPath: string;
}

export function OnboardingForm({
  initialDisplayName,
  initialUsername,
  email,
  providerLabel,
  nextPath,
}: OnboardingFormProps) {
  const router = useRouter();
  const { locale, setLocale, pick } = useLocale();

  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [username, setUsername] = useState(initialUsername);
  const [bio, setBio] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!agreeTerms) {
      setError(
        pick(
          "이용약관 및 개인정보처리방침에 동의해 주세요.",
          "Please agree to the Terms of Service and Privacy Policy."
        )
      );
      return;
    }

    setSubmitting(true);
    const res = await completeOnboardingAction({
      display_name: displayName,
      username,
      bio,
      agree_terms: agreeTerms,
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(
        res.error ??
          pick(
            "회원가입 완료 처리에 실패했습니다.",
            "Could not complete sign-up."
          )
      );
      return;
    }

    router.replace(nextPath);
    router.refresh();
  }

  async function handleCancel() {
    setCancelling(true);
    setError(null);
    await cancelOnboardingAction();
    router.replace("/");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-border-subtle bg-surface p-7 sm:p-8 shadow-sm space-y-5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-caramel/12 px-3 py-1 text-[11px] font-bold text-caramel">
            {providerLabel} {pick("회원가입 마무리", "Sign-Up Setup")}
          </span>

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

        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-espresso text-amber-50">
            <Coffee className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-lg font-extrabold text-espresso">
              {pick("BrewAtlas 회원가입 완료하기", "Finish Creating Your Account")}
            </h1>
            <p className="text-xs text-[#7c6d63]">
              {email
                ? `${email} · ${pick("활동할 닉네임과 약관 동의가 필요합니다.", "Choose your profile name and accept terms.")}`
                : pick(
                    "커뮤니티에서 사용할 닉네임을 정하고 약관에 동의해 주세요.",
                    "Set your display name and agree to our terms to continue."
                  )}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="onboarding-display-name"
              className="mb-1 block text-xs font-semibold text-[#5f5248]"
            >
              {pick("닉네임 (활동명) *", "Display Name *")}
            </label>
            <div className="relative">
              <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a7c71]" />
              <input
                id="onboarding-display-name"
                type="text"
                required
                minLength={2}
                maxLength={24}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={pick("예: 성수동바리스타", "e.g. CoffeeBrewer")}
                className="w-full rounded-xl border border-border-subtle bg-background py-2.5 pl-9 pr-3.5 text-sm outline-none focus:border-caramel"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="onboarding-username"
              className="mb-1 block text-xs font-semibold text-[#5f5248]"
            >
              {pick("아이디 (@username) *", "Username (@handle) *")}
            </label>
            <div className="relative">
              <AtSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a7c71]" />
              <input
                id="onboarding-username"
                type="text"
                required
                minLength={2}
                maxLength={30}
                pattern="[a-zA-Z0-9_]{2,30}"
                value={username}
                onChange={(e) =>
                  setUsername(
                    e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "")
                  )
                }
                placeholder="coffee_lover"
                className="w-full rounded-xl border border-border-subtle bg-background py-2.5 pl-9 pr-3.5 text-sm outline-none focus:border-caramel"
              />
            </div>
            <p className="mt-1 text-[11px] text-[#8a7c71]">
              {pick(
                "영문 소문자, 숫자, 밑줄(_) 2~30자",
                "2-30 lowercase letters, numbers, or underscores"
              )}
            </p>
          </div>

          <div>
            <label
              htmlFor="onboarding-bio"
              className="mb-1 block text-xs font-semibold text-[#5f5248]"
            >
              {pick("한 줄 소개 (선택)", "Short Bio (Optional)")}
            </label>
            <input
              id="onboarding-bio"
              type="text"
              maxLength={240}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={pick(
                "예: 산미 있는 에티오피아 핸드드립을 좋아해요",
                "e.g. Fan of floral Ethiopian pour-overs"
              )}
              className="w-full rounded-xl border border-border-subtle bg-background px-3.5 py-2.5 text-sm outline-none focus:border-caramel"
            />
          </div>

          <label className="flex items-start gap-2.5 rounded-2xl border border-border-subtle bg-background p-3 text-xs text-[#5f5248] cursor-pointer">
            <input
              type="checkbox"
              checked={agreeTerms}
              onChange={(e) => setAgreeTerms(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded accent-caramel"
            />
            <span className="leading-relaxed">
              <Link
                href="/terms"
                target="_blank"
                className="font-bold text-espresso underline"
              >
                {pick("이용약관", "Terms of Service")}
              </Link>{" "}
              {pick("및 ", "and ")}
              <Link
                href="/privacy"
                target="_blank"
                className="font-bold text-espresso underline"
              >
                {pick("개인정보처리방침", "Privacy Policy")}
              </Link>
              {pick("에 동의합니다. (필수)", " (Required)")}
            </span>
          </label>

          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || cancelling}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-caramel px-4 py-3 text-sm font-bold text-white transition hover:bg-[#9c4c13] disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            {submitting
              ? pick("가입 처리 중...", "Completing sign-up...")
              : pick("회원가입 완료하고 시작하기", "Complete Sign-Up")}
          </button>

          <button
            type="button"
            disabled={submitting || cancelling}
            onClick={() => void handleCancel()}
            className="w-full py-1.5 text-center text-xs font-medium text-[#7c6d63] hover:text-espresso hover:underline disabled:opacity-50"
          >
            {cancelling
              ? pick("취소 처리 중...", "Cancelling...")
              : pick("가입 취소하고 나가기", "Cancel sign-up & sign out")}
          </button>
        </form>
      </div>
    </div>
  );
}
