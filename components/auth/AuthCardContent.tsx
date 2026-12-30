"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User as UserIcon,
  UserPlus,
} from "lucide-react";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export type AuthMode = "signin" | "signup" | "magic" | "reset";

interface AuthCardContentProps {
  isConfigured: boolean;
  redirectPath?: string;
  initialMode?: AuthMode;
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
      ? "Password must be at least 6 characters."
      : "비밀번호는 6자 이상으로 입력해 주세요.";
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
  redirectPath = "/",
  initialMode = "signin",
  idPrefix = "auth",
  onSuccess,
  onCloseNotConfigured,
}: AuthCardContentProps) {
  const { isEn, pick } = useLocale();
  const [mode, setMode] = useState<AuthMode>(initialMode);

  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [status, setStatus] = useState<"idle" | "loading" | "sent" | "error">(
    "idle"
  );
  const [message, setMessage] = useState("");

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setStatus("idle");
    setMessage("");
  }

  async function handleOAuth(provider: "google" | "kakao") {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setStatus("loading");
    setMessage("");
    const redirectNext = encodeURIComponent(redirectPath || "/");
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${redirectNext}`,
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

    if (password.length < 6) {
      setStatus("error");
      setMessage(
        pick(
          "비밀번호는 6자 이상으로 입력해 주세요.",
          "Password must be at least 6 characters."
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
    const redirectNext = encodeURIComponent(redirectPath || "/");
    const { data, error } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${redirectNext}`,
        data: {
          full_name: trimmedNickname,
          name: trimmedNickname,
        },
      },
    });

    if (error) {
      setStatus("error");
      setMessage(translateAuthError(error.message, isEn));
      return;
    }

    // Supabase returns empty identities array when email already exists (with confirmation enabled)
    if (data.user && data.user.identities && data.user.identities.length === 0) {
      setStatus("error");
      setMessage(
        pick(
          "이미 가입된 이메일입니다. 로그인 탭에서 로그인해 주세요.",
          "This email is already registered. Please sign in instead."
        )
      );
      return;
    }

    if (data.session) {
      setStatus("idle");
      onSuccess?.();
      return;
    }

    setStatus("sent");
    setMessage(
      pick(
        "회원가입이 완료되었습니다! 입력하신 이메일로 인증 메일을 보냈습니다. 메일의 확인 링크를 누르면 바로 로그인됩니다.",
        "Sign-up complete! Please check your email inbox and click the verification link to sign in."
      )
    );
  }

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setStatus("loading");
    setMessage("");
    const redirectNext = encodeURIComponent(redirectPath || "/");
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${redirectNext}`,
      },
    });

    if (error) {
      setStatus("error");
      setMessage(translateAuthError(error.message, isEn));
    } else {
      setStatus("sent");
      setMessage(
        pick(
          "입력하신 이메일로 로그인 링크를 보냈습니다. 메일함을 확인해 주세요.",
          "We sent a magic sign-in link to your email. Please check your inbox."
        )
      );
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setStatus("loading");
    setMessage("");
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/profile`,
    });

    if (error) {
      setStatus("error");
      setMessage(translateAuthError(error.message, isEn));
    } else {
      setStatus("sent");
      setMessage(
        pick(
          "비밀번호 재설정 링크를 이메일로 보냈습니다. 메일함을 확인해 주세요.",
          "Password reset instructions have been sent to your email."
        )
      );
    }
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

  return (
    <div className="space-y-4">
      {/* Primary Tabs: Sign In / Sign Up */}
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-surface-muted p-1 text-xs font-bold">
        <button
          type="button"
          onClick={() => switchMode("signin")}
          className={`rounded-xl py-2 transition ${
            mode === "signin" || mode === "magic" || mode === "reset"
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

      {/* Social OAuth Buttons (compact in signup, prominent in signin) */}
      {(mode === "signin" || mode === "signup") && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleOAuth("google")}
              disabled={status === "loading"}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-white px-3 py-2.5 text-xs font-semibold text-espresso transition hover:bg-surface-muted disabled:opacity-60"
            >
              {pick("Google 계속하기", "Google")}
            </button>

            <button
              type="button"
              onClick={() => handleOAuth("kakao")}
              disabled={status === "loading"}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-[#FEE500] px-3 py-2.5 text-xs font-semibold text-[#191919] transition hover:brightness-95 disabled:opacity-60"
            >
              {pick("카카오 계속하기", "Kakao")}
            </button>
          </div>

          <div className="relative py-0.5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border-subtle" />
            </div>
            <div className="relative flex justify-center text-[11px]">
              <span className="bg-surface px-3 text-[#8a7c71]">
                {mode === "signup"
                  ? pick("또는 이메일로 직접 회원가입", "Or sign up with email")
                  : pick("또는 이메일로 로그인", "Or sign in with email")}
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

          <div className="flex items-center justify-between pt-0.5 text-[11px] text-[#7c6d63]">
            <button
              type="button"
              onClick={() => switchMode("magic")}
              className="hover:text-espresso hover:underline"
            >
              {pick("비밀번호 없이 메일 링크로 로그인", "Use email magic link")}
            </button>
            <button
              type="button"
              onClick={() => switchMode("signup")}
              className="font-semibold text-caramel hover:underline"
            >
              {pick("직접 회원가입", "Create account")}
            </button>
          </div>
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
                {pick("비밀번호 (6자 이상) *", "Password (6+ chars) *")}
              </label>
              <div className="relative">
                <input
                  id={`${idPrefix}-signup-password`}
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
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
                minLength={6}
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

      {/* MODE 3: Passwordless Magic Link */}
      {mode === "magic" && (
        <form onSubmit={handleMagicLink} className="space-y-3">
          <p className="text-xs text-[#6e6056]">
            {pick(
              "이메일 주소를 입력하면 비밀번호 없이 로그인할 수 있는 1회용 링크를 보내드립니다.",
              "Enter your email to receive a one-time passwordless sign-in link."
            )}
          </p>
          <div>
            <label
              htmlFor={`${idPrefix}-magic-email`}
              className="mb-1 block text-xs font-medium text-[#5f5248]"
            >
              {pick("이메일 주소", "Email Address")}
            </label>
            <input
              id={`${idPrefix}-magic-email`}
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="brewer@example.com"
              className="w-full rounded-xl border border-border-subtle bg-background px-3.5 py-2.5 text-sm outline-none focus:border-caramel"
            />
          </div>
          <button
            type="submit"
            disabled={status === "loading"}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-espresso px-4 py-3 text-sm font-semibold text-amber-50 transition hover:bg-espresso/90 disabled:opacity-60"
          >
            <Mail className="h-4 w-4" />
            {pick("이메일 로그인 링크 받기", "Send Magic Link")}
          </button>
          <button
            type="button"
            onClick={() => switchMode("signin")}
            className="w-full text-center text-[11px] font-medium text-[#7c6d63] hover:text-espresso hover:underline"
          >
            {pick("이메일·비밀번호 로그인으로 돌아가기", "Back to password sign-in")}
          </button>
        </form>
      )}

      {/* MODE 4: Password Reset */}
      {mode === "reset" && (
        <form onSubmit={handleResetPassword} className="space-y-3">
          <p className="text-xs text-[#6e6056]">
            {pick(
              "가입하신 이메일을 입력하면 비밀번호 재설정 링크를 보내드립니다.",
              "Enter your registered email to receive a password reset link."
            )}
          </p>
          <div>
            <label
              htmlFor={`${idPrefix}-reset-email`}
              className="mb-1 block text-xs font-medium text-[#5f5248]"
            >
              {pick("이메일 주소", "Email Address")}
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
          <button
            type="submit"
            disabled={status === "loading"}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-espresso px-4 py-3 text-sm font-semibold text-amber-50 transition hover:bg-espresso/90 disabled:opacity-60"
          >
            <Mail className="h-4 w-4" />
            {pick("비밀번호 재설정 메일 보내기", "Send Reset Email")}
          </button>
          <button
            type="button"
            onClick={() => switchMode("signin")}
            className="w-full text-center text-[11px] font-medium text-[#7c6d63] hover:text-espresso hover:underline"
          >
            {pick("로그인으로 돌아가기", "Back to sign-in")}
          </button>
        </form>
      )}

      {status === "sent" && (
        <div className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{message}</span>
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
