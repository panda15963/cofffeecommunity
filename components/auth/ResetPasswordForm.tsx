"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Coffee,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
} from "lucide-react";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface ResetPasswordFormProps {
  initialHasSession: boolean;
  initialEmail: string | null;
}

export function ResetPasswordForm({
  initialHasSession,
  initialEmail,
}: ResetPasswordFormProps) {
  const router = useRouter();
  const { pick } = useLocale();
  const [hasSession, setHasSession] = useState(initialHasSession);
  const [email, setEmail] = useState<string | null>(initialEmail);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">(
    "idle"
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Also listen for client-side PASSWORD_RECOVERY hash sessions (implicit fallback)
  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (
          (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") &&
          session?.user
        ) {
          setHasSession(true);
          setEmail(session.user.email ?? null);
        }
      }
    );

    if (!initialHasSession) {
      supabase.auth.getUser().then(({ data }) => {
        if (data.user) {
          setHasSession(true);
          setEmail(data.user.email ?? null);
        }
      });
    }

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [initialHasSession]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (password.length < 8) {
      setStatus("error");
      setErrorMsg(
        pick(
          "새 비밀번호는 최소 8자 이상으로 입력해 주세요.",
          "New password must be at least 8 characters long."
        )
      );
      return;
    }

    if (password !== confirmPassword) {
      setStatus("error");
      setErrorMsg(
        pick(
          "비밀번호 확인이 일치하지 않습니다.",
          "Passwords do not match."
        )
      );
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setStatus("error");
      setErrorMsg(
        pick(
          "인증 서버에 연결할 수 없습니다.",
          "Could not connect to authentication service."
        )
      );
      return;
    }

    setStatus("loading");
    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      setStatus("error");
      setErrorMsg(
        error.message.includes("different from the old password")
          ? pick(
              "이전 비밀번호와 다른 새 비밀번호를 입력해 주세요.",
              "Please choose a password different from your previous one."
            )
          : error.message
      );
      return;
    }

    setStatus("done");
    window.setTimeout(() => {
      router.replace("/profile");
      router.refresh();
    }, 1500);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-border-subtle bg-surface p-6 sm:p-8 shadow-xl space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <Link
            href="/"
            className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-espresso text-amber-100 shadow-xs"
          >
            <Coffee className="h-6 w-6" />
          </Link>
          <h1 className="text-xl font-extrabold text-espresso">
            {pick("새 비밀번호 설정", "Set a New Password")}
          </h1>
          <p className="text-xs text-[#7c6d63]">
            {email
              ? pick(
                  `${email} 계정의 새 비밀번호를 입력해 주세요.`,
                  `Enter a new password for ${email}.`
                )
              : pick(
                  "이메일 재설정 링크를 통해 안전하게 비밀번호를 변경할 수 있습니다.",
                  "Use the reset link from your email to set a new password."
                )}
          </p>
        </div>

        {!hasSession ? (
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <div className="space-y-1">
                <p className="font-bold">
                  {pick(
                    "재설정 링크가 만료되었거나 유효하지 않습니다",
                    "Reset link expired or invalid"
                  )}
                </p>
                <p className="leading-relaxed text-amber-900">
                  {pick(
                    "비밀번호 재설정 메일은 보안상 일정 시간 후 만료됩니다. 로그인 화면에서 '비밀번호 찾기'로 새 메일을 다시 요청해 주세요.",
                    "Password reset links expire for security. Please request a fresh link from the sign-in page."
                  )}
                </p>
              </div>
            </div>

            <Link
              href="/login"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-espresso py-3 text-xs font-bold text-amber-50 transition hover:bg-espresso/90"
            >
              <KeyRound className="h-4 w-4" />
              {pick("로그인 화면으로 이동", "Go to Sign In")}
            </Link>
          </div>
        ) : status === "done" ? (
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-extrabold text-espresso">
                {pick("비밀번호가 변경되었습니다!", "Password Updated!")}
              </p>
              <p className="text-xs text-[#7c6d63]">
                {pick(
                  "잠시 후 마이페이지로 이동합니다...",
                  "Redirecting to your profile..."
                )}
              </p>
            </div>
            <Link
              href="/profile"
              className="inline-flex w-full items-center justify-center rounded-xl bg-espresso py-2.5 text-xs font-bold text-amber-50 hover:bg-espresso/90"
            >
              {pick("바로 이동하기", "Continue Now")}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#5f5248]">
                {pick("새 비밀번호 (8자 이상)", "New Password (8+ chars)")}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a7c71]" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder={pick(
                    "영문·숫자 조합 8자 이상",
                    "At least 8 characters"
                  )}
                  className="w-full rounded-xl border border-border-subtle bg-background py-2.5 pl-10 pr-10 text-sm outline-none focus:border-caramel"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={
                    showPassword
                      ? pick("비밀번호 숨기기", "Hide password")
                      : pick("비밀번호 보기", "Show password")
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8a7c71] hover:text-espresso"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#5f5248]">
                {pick("새 비밀번호 확인", "Confirm New Password")}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a7c71]" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder={pick(
                    "새 비밀번호를 한 번 더 입력",
                    "Re-enter your new password"
                  )}
                  className="w-full rounded-xl border border-border-subtle bg-background py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-caramel"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={status === "loading"}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-espresso py-3 text-xs font-bold text-amber-50 shadow-xs transition hover:bg-espresso/90 disabled:opacity-60"
            >
              {status === "loading" ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {pick("비밀번호 변경 중...", "Updating Password...")}
                </>
              ) : (
                <>
                  <KeyRound className="h-4 w-4" />
                  {pick("새 비밀번호 저장", "Save New Password")}
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
