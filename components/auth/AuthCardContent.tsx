"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  UserPlus,
} from "lucide-react";
import {
  registerEmailAccountAction,
  resetPasswordWithRecoveryCodeAction,
} from "@/app/actions/passwordRecovery";
import type { RegionSource } from "@/lib/geo/region";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { resolveCanonicalAuthOrigin } from "@/lib/security/url";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export type AuthMode = "signin" | "signup" | "reset";

interface BrewAtlasNativeWindow extends Window {
  BrewAtlasNative?: {
    openAuthTab?: (url: string) => void;
  };
}

interface AuthCardContentProps {
  isConfigured: boolean;
  isDomesticUser?: boolean;
  regionSource?: RegionSource;
  redirectPath?: string;
  initialMode?: AuthMode;
  initialErrorCode?: string | null;
  idPrefix?: string;
  onSuccess?: () => void;
  onCloseNotConfigured?: () => void;
}

function translateAuthError(raw: string, isEn: boolean): string {
  const msg = raw.toLowerCase();
  if (msg.includes("invalid login credentials")) {
    return isEn
      ? "Invalid email or password."
      : "이메일 또는 비밀번호가 올바르지 않습니다.";
  }
  if (msg.includes("email not confirmed")) {
    return isEn
      ? "Please verify your email address from your inbox first."
      : "이메일 인증이 아직 완료되지 않았습니다. 메일함의 인증 링크를 먼저 눌러주세요.";
  }
  if (
    msg.includes("user already registered") ||
    msg.includes("already been registered")
  ) {
    return isEn
      ? "This email is already registered. Please sign in instead."
      : "이미 가입된 이메일입니다. 로그인 탭에서 로그인해 주세요.";
  }
  if (msg.includes("password should be at least")) {
    return isEn
      ? "Password must be at least 8 characters."
      : "비밀번호는 8자 이상으로 입력해 주세요.";
  }
  if (msg.includes("error sending confirmation email")) {
    return isEn
      ? "Email delivery is currently unavailable. Please use social sign-in or try again."
      : "인증 메일 발송 서버가 응답하지 않습니다. 소셜 로그인을 이용하거나 다시 시도해 주세요.";
  }
  if (msg.includes("rate limit") || msg.includes("too many requests")) {
    return isEn
      ? "Too many attempts. Please try again in a moment."
      : "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.";
  }
  return raw;
}

export function AuthCardContent({
  isConfigured,
  isDomesticUser = true,
  regionSource = "accept_language",
  redirectPath = "/",
  initialMode = "signin",
  initialErrorCode = null,
  idPrefix = "auth",
  onSuccess,
  onCloseNotConfigured,
}: AuthCardContentProps) {
  const { locale, isEn, pick } = useLocale();
  const [mode, setMode] = useState<AuthMode>(initialMode);

  // In production with Vercel/Cloudflare Geo-IP headers, show Kakao only for KR visitors.
  // In local dev without Geo-IP headers, mirror the KR/EN toggle so both views can be tested easily.
  const showKakao =
    regionSource === "geo_header" ? isDomesticUser : locale === "ko";

  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [issuedRecoveryCode, setIssuedRecoveryCode] = useState<string | null>(
    null
  );
  const [recoveryContext, setRecoveryContext] = useState<
    "signup" | "reset" | null
  >(null);
  const [pendingSignIn, setPendingSignIn] = useState<{
    email: string;
    password: string;
  } | null>(null);
  const [copiedRecoveryCode, setCopiedRecoveryCode] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const initialBannerMessage =
    initialErrorCode === "not_registered"
      ? pick(
          "가입되지 않은 소셜 계정입니다. 아래 회원가입 탭에서 먼저 회원가입을 진행해 주세요.",
          "This social account is not registered yet. Please sign up first below."
        )
      : initialErrorCode === "auth_callback_failed"
        ? pick(
            "소셜 인증 처리 중 오류가 발생했습니다. 다시 시도해 주세요.",
            "Social sign-in could not be completed. Please try again."
          )
        : "";

  const [status, setStatus] = useState<"idle" | "loading" | "error">(
    initialBannerMessage ? "error" : "idle"
  );
  const [message, setMessage] = useState(initialBannerMessage);

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setStatus("idle");
    setMessage("");
    setIssuedRecoveryCode(null);
    setRecoveryContext(null);
    setPendingSignIn(null);
    setCopiedRecoveryCode(false);
  }

  async function handleCopyIssuedCode() {
    if (!issuedRecoveryCode) return;
    try {
      await navigator.clipboard.writeText(issuedRecoveryCode);
      setCopiedRecoveryCode(true);
      window.setTimeout(() => setCopiedRecoveryCode(false), 2200);
    } catch {
      // Ignore clipboard failure
    }
  }

  async function handleOAuth(provider: "google" | "kakao") {
    if (mode === "signup" && !agreeTerms) {
      setStatus("error");
      setMessage(
        pick(
          "회원가입을 진행하려면 이용약관 및 개인정보처리방침에 동의해 주세요.",
          "Please agree to the Terms of Service and Privacy Policy to sign up."
        )
      );
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setStatus("loading");
    setMessage("");
    const redirectNext = encodeURIComponent(redirectPath || "/");
    const intent = mode === "signup" ? "signup" : "signin";
    const nativeBridge = (window as BrewAtlasNativeWindow).BrewAtlasNative;

    if (typeof nativeBridge?.openAuthTab === "function") {
      // Inside BrewAtlas Android APK: use Chrome Custom Tab + com.brewatlas.app:// deep-link
      // so Google OAuth never blocks WebView (400 error) and returns directly into the app!
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `com.brewatlas.app://auth/callback?next=${redirectNext}&intent=${intent}`,
          skipBrowserRedirect: true,
        },
      });
      if (error || !data?.url) {
        setStatus("error");
        setMessage(
          error
            ? translateAuthError(error.message, isEn)
            : pick("소셜 로그인 URL 생성에 실패했습니다.", "Failed to start social login.")
        );
        return;
      }
      setStatus("idle");
      nativeBridge.openAuthTab(data.url);
      return;
    }

    const authOrigin = resolveCanonicalAuthOrigin(window.location.origin);
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${authOrigin}/auth/callback?next=${redirectNext}&intent=${intent}`,
      },
    });
    if (error) {
      setStatus("error");
      setMessage(translateAuthError(error.message, isEn));
    }
  }

  async function handlePasswordSignIn(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setStatus("loading");
    setMessage("");

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      setStatus("error");
      setMessage(translateAuthError(error.message, isEn));
      return;
    }

    setStatus("idle");
    onSuccess?.();
  }

  async function handlePasswordSignUp(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");

    const trimmedNickname = nickname.trim();
    const trimmedEmail = email.trim();

    if (trimmedNickname.length < 2 || trimmedNickname.length > 24) {
      setStatus("error");
      setMessage(
        pick(
          "닉네임은 2~24자로 입력해 주세요.",
          "Nickname must be 2 to 24 characters."
        )
      );
      return;
    }

    if (password.length < 8) {
      setStatus("error");
      setMessage(
        pick(
          "비밀번호는 8자 이상으로 입력해 주세요.",
          "Password must be at least 8 characters."
        )
      );
      return;
    }

    if (password !== confirmPassword) {
      setStatus("error");
      setMessage(
        pick(
          "비밀번호와 비밀번호 확인이 일치하지 않습니다.",
          "Passwords do not match."
        )
      );
      return;
    }

    if (!agreeTerms) {
      setStatus("error");
      setMessage(
        pick(
          "이용약관 및 개인정보처리방침에 동의해 주세요.",
          "Please agree to the Terms of Service and Privacy Policy."
        )
      );
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setStatus("loading");

    // Register via server action (no SMTP confirmation email needed; issues one-time recovery code atomically)
    const regRes = await registerEmailAccountAction({
      nickname: trimmedNickname,
      email: trimmedEmail,
      password,
      agreeTerms: true,
    });

    if (!regRes.ok || !regRes.data) {
      setStatus("error");
      setMessage(
        regRes.error ??
          pick("회원가입 처리 중 오류가 발생했습니다.", "Failed to create account.")
      );
      return;
    }

    // Show the 1-time recovery code BEFORE signing in so the login modal never auto-closes prematurely
    setStatus("idle");
    setPendingSignIn({ email: trimmedEmail, password });
    setPassword("");
    setConfirmPassword("");
    setIssuedRecoveryCode(regRes.data.recoveryCode);
    setRecoveryContext("signup");
  }

  async function handleCompleteRecoveryStep() {
    if (recoveryContext === "reset") {
      switchMode("signin");
      return;
    }

    const creds = pendingSignIn;
    if (!creds) {
      setIssuedRecoveryCode(null);
      setRecoveryContext(null);
      onSuccess?.();
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setIssuedRecoveryCode(null);
      setRecoveryContext(null);
      setPendingSignIn(null);
      onSuccess?.();
      return;
    }

    setStatus("loading");
    setMessage("");
    const { error } = await supabase.auth.signInWithPassword({
      email: creds.email,
      password: creds.password,
    });

    if (error) {
      setStatus("error");
      setMessage(translateAuthError(error.message, isEn));
      return;
    }

    setStatus("idle");
    setPendingSignIn(null);
    setIssuedRecoveryCode(null);
    setRecoveryContext(null);
    onSuccess?.();
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");

    if (password.length < 8) {
      setStatus("error");
      setMessage(
        pick(
          "새 비밀번호는 8자 이상으로 입력해 주세요.",
          "New password must be at least 8 characters."
        )
      );
      return;
    }

    if (password !== confirmPassword) {
      setStatus("error");
      setMessage(
        pick(
          "새 비밀번호와 확인 비밀번호가 일치하지 않습니다.",
          "Passwords do not match."
        )
      );
      return;
    }

    setStatus("loading");
    const res = await resetPasswordWithRecoveryCodeAction({
      email: email.trim(),
      recoveryCode: recoveryCode.trim(),
      newPassword: password,
    });

    if (!res.ok || !res.data) {
      setStatus("error");
      setMessage(
        res.error ??
          pick(
            "이메일 또는 보안 복구 코드가 올바르지 않습니다.",
            "Invalid email or recovery code."
          )
      );
      return;
    }

    setStatus("idle");
    setPassword("");
    setConfirmPassword("");
    setRecoveryCode("");
    setIssuedRecoveryCode(res.data.nextRecoveryCode);
    setRecoveryContext("reset");
  }

  if (!isConfigured) {
    return (
      <div className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
        <div className="flex items-center gap-2 font-semibold">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {pick(
            "Supabase 환경변수 연결이 필요합니다",
            "Supabase configuration required"
          )}
        </div>
        <p className="leading-relaxed text-amber-900">
          <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
            .env.local
          </code>
          {pick(
            "에 Supabase URL과 Key를 입력한 뒤 개발 서버를 재시작하면 소셜 로그인과 이메일 회원가입이 활성화됩니다.",
            " needs your Supabase URL and Anon Key to enable sign-in and sign-up."
          )}
        </p>
        {onCloseNotConfigured ? (
          <button
            type="button"
            onClick={onCloseNotConfigured}
            className="w-full rounded-xl bg-espresso py-2.5 text-xs font-semibold text-amber-50 hover:bg-espresso/90"
          >
            {pick("확인", "OK")}
          </button>
        ) : (
          <Link
            href="/"
            className="mt-2 inline-flex w-full items-center justify-center rounded-xl bg-espresso px-4 py-2.5 text-xs font-semibold text-amber-50 hover:bg-espresso/90"
          >
            {pick("샘플 프리뷰로 먼저 둘러보기", "Explore Preview First")}
          </Link>
        )}
      </div>
    );
  }

  // One-time Recovery Code Reveal Step (shown after email sign-up or recovery-code password reset)
  if (issuedRecoveryCode) {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-origin/35 bg-origin/10 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-extrabold text-origin">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            {recoveryContext === "reset"
              ? pick(
                  "비밀번호가 변경되었습니다! 새 복구 코드를 보관하세요",
                  "Password Reset! Save Your New Recovery Code"
                )
              : pick(
                  "가입 완료! 1회용 보안 복구 코드가 발급되었습니다",
                  "Account Created! Save Your Recovery Code"
                )}
          </div>
          <p className="text-[11px] leading-relaxed text-[#5f5248]">
            {pick(
              "이메일 발송 없이 비밀번호를 즉시 복구할 때 사용하는 전용 코드입니다. 이 창을 닫으면 다시 확인할 수 없으니 메모장에 안전하게 복사해 두세요.",
              "Use this code to reset your password anytime without emails. It is shown only once—copy and store it safely now."
            )}
          </p>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5">
            <code className="font-mono text-sm font-extrabold tracking-wider text-espresso">
              {issuedRecoveryCode}
            </code>
            <button
              type="button"
              onClick={() => void handleCopyIssuedCode()}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-espresso px-2.5 py-1 text-[11px] font-bold text-amber-50 hover:bg-espresso/90"
            >
              {copiedRecoveryCode ? (
                <>
                  <Check className="h-3 w-3 text-emerald-300" />
                  {pick("복사됨", "Copied")}
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  {pick("복사", "Copy")}
                </>
              )}
            </button>
          </div>
        </div>

        {status === "error" && message && (
          <div className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        <button
          type="button"
          disabled={status === "loading"}
          onClick={() => void handleCompleteRecoveryStep()}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-espresso px-4 py-3 text-xs font-bold text-amber-50 transition hover:bg-espresso/90 disabled:opacity-60"
        >
          <CheckCircle2 className="h-4 w-4" />
          {status === "loading"
            ? pick("로그인 중...", "Signing in...")
            : recoveryContext === "reset"
              ? pick("복구 코드 보관 완료 · 새 비밀번호로 로그인", "Saved · Sign In Now")
              : pick("복구 코드 보관 완료 · BrewAtlas 시작하기", "Saved · Enter BrewAtlas")}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Primary Tabs: Sign In / Sign Up */}
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-surface-muted p-1 text-xs font-bold">
        <button
          type="button"
          onClick={() => switchMode("signin")}
          className={`rounded-xl py-2 transition ${
            mode === "signin" || mode === "reset"
              ? "bg-surface text-espresso shadow-xs"
              : "text-[#6e6056] hover:text-espresso"
          }`}
        >
          {pick("로그인", "Sign In")}
        </button>
        <button
          type="button"
          onClick={() => switchMode("signup")}
          className={`rounded-xl py-2 transition ${
            mode === "signup"
              ? "bg-surface text-espresso shadow-xs"
              : "text-[#6e6056] hover:text-espresso"
          }`}
        >
          {pick("회원가입", "Sign Up")}
        </button>
      </div>

      {/* Social OAuth Buttons (Recommended primary entry — no password to forget!) */}
      {(mode === "signin" || mode === "signup") && (
        <>
          <div className="rounded-2xl border border-caramel/25 bg-caramel/6 p-3 space-y-2.5">
            <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-caramel">
              <Sparkles className="h-3 w-3" />
              <span>
                {pick(
                  "추천 · 비밀번호 분실 걱정 없는 소셜 간편 시작",
                  "Recommended · Instant sign-in with no password to forget"
                )}
              </span>
            </div>

            <div
              className={
                showKakao ? "grid grid-cols-2 gap-2" : "grid grid-cols-1"
              }
            >
              <button
                type="button"
                onClick={() => handleOAuth("google")}
                disabled={status === "loading"}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-white px-3 py-2.5 text-xs font-semibold text-espresso shadow-2xs transition hover:bg-surface-muted disabled:opacity-60"
              >
                {mode === "signup"
                  ? pick(
                      showKakao ? "Google로 가입" : "Google 계정으로 가입",
                      "Sign up with Google"
                    )
                  : pick(
                      showKakao ? "Google 로그인" : "Google 계정으로 로그인",
                      "Continue with Google"
                    )}
              </button>

              {showKakao && (
                <button
                  type="button"
                  onClick={() => handleOAuth("kakao")}
                  disabled={status === "loading"}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-[#FEE500] px-3 py-2.5 text-xs font-semibold text-[#191919] shadow-2xs transition hover:brightness-95 disabled:opacity-60"
                >
                  {mode === "signup"
                    ? pick("카카오로 가입", "Sign up · Kakao")
                    : pick("카카오 로그인", "Kakao")}
                </button>
              )}
            </div>

            <p className="text-center text-[10px] text-[#7c6d63]">
              {mode === "signup"
                ? pick(
                    "소셜 인증 후 닉네임 설정과 약관 동의를 거쳐 가입이 완료됩니다.",
                    "After social auth, you'll choose a nickname & confirm terms."
                  )
                : pick(
                    "가입된 소셜 계정만 로그인됩니다. 처음이라면 회원가입 탭을 이용해 주세요.",
                    "Existing members only. New users please use the Sign Up tab."
                  )}
            </p>
          </div>

          <div className="relative py-0.5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border-subtle" />
            </div>
            <div className="relative flex justify-center text-[11px]">
              <span className="bg-surface px-3 text-[#8a7c71]">
                {mode === "signup"
                  ? pick("또는 일반 이메일 회원가입", "Or sign up with email")
                  : pick("또는 일반 이메일 로그인", "Or sign in with email")}
              </span>
            </div>
          </div>
        </>
      )}

      {/* MODE 1: Email + Password Sign In */}
      {mode === "signin" && (
        <form onSubmit={handlePasswordSignIn} className="space-y-3">
          <div>
            <label
              htmlFor={`${idPrefix}-signin-email`}
              className="mb-1 block text-xs font-medium text-[#5f5248]"
            >
              {pick("이메일 주소", "Email Address")}
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a7c71]" />
              <input
                id={`${idPrefix}-signin-email`}
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="brewer@example.com"
                className="w-full rounded-xl border border-border-subtle bg-background py-2.5 pl-9 pr-3.5 text-sm outline-none focus:border-caramel"
              />
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor={`${idPrefix}-signin-password`}
                className="block text-xs font-medium text-[#5f5248]"
              >
                {pick("비밀번호", "Password")}
              </label>
              <button
                type="button"
                onClick={() => switchMode("reset")}
                className="text-[11px] font-medium text-[#7c6d63] hover:text-caramel hover:underline"
              >
                {pick("비밀번호를 잊으셨나요?", "Forgot password?")}
              </button>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a7c71]" />
              <input
                id={`${idPrefix}-signin-password`}
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-border-subtle bg-background py-2.5 pl-9 pr-10 text-sm outline-none focus:border-caramel"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={pick("비밀번호 표시 전환", "Toggle password visibility")}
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

          <button
            type="submit"
            disabled={status === "loading"}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-espresso px-4 py-3 text-sm font-semibold text-amber-50 transition hover:bg-espresso/90 disabled:opacity-60"
          >
            {status === "loading"
              ? pick("로그인 중...", "Signing in...")
              : pick("이메일로 로그인", "Sign In with Email")}
          </button>

          <p className="pt-0.5 text-center text-[11px] text-[#7c6d63]">
            {pick("아직 계정이 없으신가요? ", "Don't have an account? ")}
            <button
              type="button"
              onClick={() => switchMode("signup")}
              className="font-semibold text-caramel hover:underline"
            >
              {pick("직접 회원가입", "Create account")}
            </button>
          </p>
        </form>
      )}

      {/* MODE 2: Direct Email + Password Sign Up */}
      {mode === "signup" && (
        <form onSubmit={handlePasswordSignUp} className="space-y-3">
          <div>
            <label
              htmlFor={`${idPrefix}-signup-nickname`}
              className="mb-1 block text-xs font-medium text-[#5f5248]"
            >
              {pick("닉네임 (활동명) *", "Nickname *")}
            </label>
            <div className="relative">
              <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a7c71]" />
              <input
                id={`${idPrefix}-signup-nickname`}
                type="text"
                required
                minLength={2}
                maxLength={24}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder={pick("예: 성수동바리스타", "e.g. CoffeeBrewer")}
                className="w-full rounded-xl border border-border-subtle bg-background py-2.5 pl-9 pr-3.5 text-sm outline-none focus:border-caramel"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}-signup-email`}
              className="mb-1 block text-xs font-medium text-[#5f5248]"
            >
              {pick("이메일 주소 *", "Email Address *")}
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a7c71]" />
              <input
                id={`${idPrefix}-signup-email`}
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="brewer@example.com"
                className="w-full rounded-xl border border-border-subtle bg-background py-2.5 pl-9 pr-3.5 text-sm outline-none focus:border-caramel"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor={`${idPrefix}-signup-password`}
                className="mb-1 block text-xs font-medium text-[#5f5248]"
              >
                {pick("비밀번호 (8자 이상) *", "Password (8+ chars) *")}
              </label>
              <div className="relative">
                <input
                  id={`${idPrefix}-signup-password`}
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-border-subtle bg-background py-2.5 pl-3 pr-9 text-sm outline-none focus:border-caramel"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={pick("비밀번호 표시 전환", "Toggle password visibility")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8a7c71] hover:text-espresso"
                >
                  {showPassword ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-signup-confirm`}
                className="mb-1 block text-xs font-medium text-[#5f5248]"
              >
                {pick("비밀번호 확인 *", "Confirm Password *")}
              </label>
              <input
                id={`${idPrefix}-signup-confirm`}
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm outline-none focus:border-caramel"
              />
            </div>
          </div>

          <label className="flex items-start gap-2 text-[11px] text-[#6e6056] cursor-pointer">
            <input
              type="checkbox"
              checked={agreeTerms}
              onChange={(e) => setAgreeTerms(e.target.checked)}
              className="mt-0.5 rounded accent-caramel"
            />
            <span>
              <Link
                href="/terms"
                target="_blank"
                className="font-semibold text-espresso underline"
              >
                {pick("이용약관", "Terms of Service")}
              </Link>{" "}
              {pick("및 ", "and ")}
              <Link
                href="/privacy"
                target="_blank"
                className="font-semibold text-espresso underline"
              >
                {pick("개인정보처리방침", "Privacy Policy")}
              </Link>
              {pick("에 동의합니다.", " agreed.")}
            </span>
          </label>

          <button
            type="submit"
            disabled={status === "loading"}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-caramel px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#9c4c13] disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" />
            {status === "loading"
              ? pick("가입 처리 중...", "Creating account...")
              : pick("회원가입 완료", "Create Account")}
          </button>

          <p className="text-center text-[11px] text-[#7c6d63]">
            {pick("이미 계정이 있으신가요? ", "Already have an account? ")}
            <button
              type="button"
              onClick={() => switchMode("signin")}
              className="font-semibold text-espresso underline"
            >
              {pick("로그인", "Sign In")}
            </button>
          </p>
        </form>
      )}

      {/* MODE 3: Email-Free Password Recovery (Social Login OR One-Time Recovery Code) */}
      {mode === "reset" && (
        <div className="space-y-4">
          {/* Option 1: Same-email Social Login */}
          <div className="rounded-2xl border border-caramel/25 bg-caramel/6 p-3.5 space-y-2.5">
            <div className="text-xs font-bold text-espresso">
              {pick(
                "방법 1. 같은 이메일의 소셜 계정으로 바로 로그인",
                "Option 1. Sign in via same-email social account"
              )}
            </div>
            <p className="text-[11px] leading-relaxed text-[#6e6056]">
              {pick(
                "가입 이메일과 동일한 소셜 계정으로 로그인하면 마이페이지에서 비밀번호를 바로 재설정할 수 있습니다.",
                "If your social account uses the same email, sign in below and change your password in Profile."
              )}
            </p>
            <div
              className={
                showKakao ? "grid grid-cols-2 gap-2" : "grid grid-cols-1"
              }
            >
              <button
                type="button"
                onClick={() => handleOAuth("google")}
                disabled={status === "loading"}
                className="flex items-center justify-center rounded-xl border border-border-subtle bg-white px-3 py-2 text-xs font-semibold text-espresso hover:bg-surface-muted disabled:opacity-60"
              >
                {pick("Google로 로그인", "Continue with Google")}
              </button>
              {showKakao && (
                <button
                  type="button"
                  onClick={() => handleOAuth("kakao")}
                  disabled={status === "loading"}
                  className="flex items-center justify-center rounded-xl bg-[#FEE500] px-3 py-2 text-xs font-semibold text-[#191919] hover:brightness-95 disabled:opacity-60"
                >
                  {pick("카카오로 로그인", "Kakao")}
                </button>
              )}
            </div>
          </div>

          {/* Option 2: One-Time Recovery Code (No Email Needed!) */}
          <form onSubmit={handleResetPassword} className="space-y-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-espresso">
                <KeyRound className="h-3.5 w-3.5 text-origin" />
                {pick(
                  "방법 2. 1회용 보안 복구 코드로 즉시 재설정",
                  "Option 2. Instant Reset with Recovery Code"
                )}
              </div>
              <p className="text-[11px] text-[#7c6d63]">
                {pick(
                  "이메일 발송 없이 가입 시 또는 마이페이지에서 발급한 복구 코드로 바로 비밀번호를 바꿉니다.",
                  "Reset instantly without email using the recovery code from sign-up or Profile."
                )}
              </p>
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-reset-email`}
                className="mb-1 block text-xs font-medium text-[#5f5248]"
              >
                {pick("가입 이메일 주소", "Registered Email")}
              </label>
              <input
                id={`${idPrefix}-reset-email`}
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="brewer@example.com"
                className="w-full rounded-xl border border-border-subtle bg-background px-3.5 py-2.5 text-sm outline-none focus:border-caramel"
              />
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-reset-code`}
                className="mb-1 block text-xs font-medium text-[#5f5248]"
              >
                {pick("보안 복구 코드", "Security Recovery Code")}
              </label>
              <input
                id={`${idPrefix}-reset-code`}
                type="text"
                required
                value={recoveryCode}
                onChange={(e) => setRecoveryCode(e.target.value.toUpperCase())}
                placeholder="BREW-XXXX-XXXX-XXXX"
                className="w-full rounded-xl border border-border-subtle bg-background px-3.5 py-2.5 font-mono text-sm uppercase tracking-wider outline-none focus:border-origin"
              />
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={`${idPrefix}-reset-newpw`}
                  className="mb-1 block text-xs font-medium text-[#5f5248]"
                >
                  {pick("새 비밀번호 (8자 이상)", "New Password (8+)")}
                </label>
                <input
                  id={`${idPrefix}-reset-newpw`}
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm outline-none focus:border-caramel"
                />
              </div>

              <div>
                <label
                  htmlFor={`${idPrefix}-reset-confirmpw`}
                  className="mb-1 block text-xs font-medium text-[#5f5248]"
                >
                  {pick("새 비밀번호 확인", "Confirm Password")}
                </label>
                <input
                  id={`${idPrefix}-reset-confirmpw`}
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm outline-none focus:border-caramel"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={status === "loading"}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-espresso px-4 py-3 text-sm font-semibold text-amber-50 transition hover:bg-espresso/90 disabled:opacity-60"
            >
              <KeyRound className="h-4 w-4" />
              {status === "loading"
                ? pick("비밀번호 재설정 중...", "Resetting Password...")
                : pick("복구 코드로 비밀번호 재설정", "Reset Password Now")}
            </button>
            <button
              type="button"
              onClick={() => switchMode("signin")}
              className="w-full text-center text-[11px] font-medium text-[#7c6d63] hover:text-espresso hover:underline"
            >
              {pick("로그인으로 돌아가기", "Back to sign-in")}
            </button>
          </form>
        </div>
      )}

      {status === "error" && (
        <div className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}
    </div>
  );
}
