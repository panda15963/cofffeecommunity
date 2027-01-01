"use client";

import { useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { generateRecoveryCodeAction } from "@/app/actions/passwordRecovery";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface PasswordSecurityCardProps {
  hasRecoveryCode: boolean;
  recoveryIssuedAt: string | null;
}

export function PasswordSecurityCard({
  hasRecoveryCode: initialHasCode,
  recoveryIssuedAt: initialIssuedAt,
}: PasswordSecurityCardProps) {
  const { isEn, pick } = useLocale();

  // Direct password change state (no email required!)
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [pwFeedback, setPwFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // One-time recovery code state
  const [hasCode, setHasCode] = useState(initialHasCode);
  const [issuedAt, setIssuedAt] = useState<string | null>(initialIssuedAt);
  const [revealedCode, setRevealedCode] = useState<string | null>(null);
  const [issuingCode, setIssuingCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwFeedback(null);

    if (newPassword.length < 8) {
      setPwFeedback({
        type: "err",
        text: pick(
          "새 비밀번호는 8자 이상으로 입력해 주세요.",
          "New password must be at least 8 characters."
        ),
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPwFeedback({
        type: "err",
        text: pick(
          "비밀번호 확인이 일치하지 않습니다.",
          "Passwords do not match."
        ),
      });
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setSavingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSavingPassword(false);

    if (error) {
      setPwFeedback({
        type: "err",
        text: error.message.includes("different from the old password")
          ? pick(
              "기존과 다른 새 비밀번호를 입력해 주세요.",
              "Choose a password different from your previous one."
            )
          : error.message,
      });
      return;
    }

    setNewPassword("");
    setConfirmPassword("");
    setPwFeedback({
      type: "ok",
      text: pick(
        "비밀번호가 안전하게 변경되었습니다!",
        "Your password has been updated!"
      ),
    });
  }

  async function handleIssueRecoveryCode() {
    setIssuingCode(true);
    setCodeError(null);
    setCopied(false);

    const res = await generateRecoveryCodeAction();
    setIssuingCode(false);

    if (!res.ok || !res.data) {
      setCodeError(
        res.error ??
          pick(
            "복구 코드 발급에 실패했습니다.",
            "Could not generate recovery code."
          )
      );
      return;
    }

    setHasCode(true);
    setIssuedAt(res.data.issuedAt);
    setRevealedCode(res.data.code);
  }

  async function handleCopyCode() {
    if (!revealedCode) return;
    try {
      await navigator.clipboard.writeText(revealedCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <section className="rounded-3xl border border-border-subtle bg-surface p-6 shadow-xs space-y-5">
      <div className="flex items-start gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-espresso text-amber-100">
          <ShieldCheck className="h-4 w-4" />
        </span>
        <div>
          <h2 className="text-base font-bold text-espresso">
            {pick(
              "비밀번호 변경 & 이메일 없는 보안 복구 코드",
              "Password & Email-Free Recovery Code"
            )}
          </h2>
          <p className="text-xs text-[#7c6d63]">
            {pick(
              "소셜 로그인을 권장하며, 일반 이메일 계정 사용자는 이메일 인증 대신 1회용 보안 복구 코드로 비밀번호를 즉시 복구할 수 있습니다.",
              "Social login is recommended. Email account users can set a password or issue a one-time recovery code to reset without emails."
            )}
          </p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Left: Direct Password Update */}
        <form
          onSubmit={handleUpdatePassword}
          className="rounded-2xl border border-border-subtle bg-background p-4 space-y-3"
        >
          <div className="flex items-center gap-1.5 text-xs font-bold text-espresso">
            <Lock className="h-3.5 w-3.5 text-caramel" />
            {pick("비밀번호 직접 설정 · 변경", "Set or Change Password")}
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#5f5248]">
                {pick("새 비밀번호 (8자 이상)", "New Password (8+ chars)")}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-border-subtle bg-surface py-2 pl-3 pr-9 text-xs outline-none focus:border-caramel"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={pick("비밀번호 표시 전환", "Toggle visibility")}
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
              <label className="mb-1 block text-[11px] font-medium text-[#5f5248]">
                {pick("새 비밀번호 확인", "Confirm Password")}
              </label>
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs outline-none focus:border-caramel"
              />
            </div>
          </div>

          {pwFeedback && (
            <div
              className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-semibold ${
                pwFeedback.type === "ok"
                  ? "bg-emerald-50 text-emerald-800"
                  : "bg-red-50 text-red-700"
              }`}
            >
              {pwFeedback.type === "ok" ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{pwFeedback.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={savingPassword}
            className="inline-flex items-center gap-1.5 rounded-xl bg-espresso px-4 py-2 text-xs font-bold text-amber-50 transition hover:bg-espresso/90 disabled:opacity-60"
          >
            {savingPassword ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Lock className="h-3.5 w-3.5" />
            )}
            {savingPassword
              ? pick("저장 중...", "Saving...")
              : pick("비밀번호 저장", "Save Password")}
          </button>
        </form>

        {/* Right: One-Time Recovery Code Manager */}
        <div className="rounded-2xl border border-border-subtle bg-background p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-espresso">
              <KeyRound className="h-3.5 w-3.5 text-origin" />
              {pick("1회용 보안 복구 코드", "One-Time Recovery Code")}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                hasCode
                  ? "bg-origin/12 text-origin"
                  : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
              }`}
            >
              {hasCode
                ? pick("발급됨", "Active")
                : pick("미발급", "Not Set")}
            </span>
          </div>

          <p className="text-[11px] leading-relaxed text-[#7c6d63]">
            {hasCode && issuedAt
              ? pick(
                  `최근 발급일: ${new Date(issuedAt).toLocaleDateString("ko-KR")}. 비밀번호를 잊었을 때 이메일 발송 없이 이 코드로 바로 재설정할 수 있습니다.`,
                  `Issued on ${new Date(issuedAt).toLocaleDateString(
                    isEn ? "en-US" : "ko-KR"
                  )}. Use this code on the sign-in screen to reset your password without email.`
                )
              : pick(
                  "비밀번호를 잊을 때를 대비해 1회용 보안 복구 코드를 미리 발급해 메모장에 안전하게 보관해 두세요.",
                  "Issue a one-time recovery code and store it safely to reset your password without needing emails."
                )}
          </p>

          {revealedCode && (
            <div className="rounded-xl border border-origin/35 bg-origin/10 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <code className="font-mono text-sm font-extrabold tracking-wider text-espresso">
                  {revealedCode}
                </code>
                <button
                  type="button"
                  onClick={() => void handleCopyCode()}
                  className="inline-flex items-center gap-1 rounded-lg bg-espresso px-2.5 py-1 text-[11px] font-bold text-amber-50 hover:bg-espresso/90"
                >
                  {copied ? (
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
              <p className="text-[10px] font-medium text-origin">
                {pick(
                  "보안을 위해 이 화면을 벗어나면 코드는 다시 볼 수 없습니다. 지금 복사해 보관해 주세요.",
                  "For your security, this code is shown only once. Copy and save it somewhere safe now."
                )}
              </p>
            </div>
          )}

          {codeError && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700">
              {codeError}
            </p>
          )}

          <button
            type="button"
            disabled={issuingCode}
            onClick={() => void handleIssueRecoveryCode()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-origin/40 bg-origin/10 px-4 py-2 text-xs font-bold text-origin transition hover:bg-origin hover:text-white disabled:opacity-60"
          >
            {issuingCode ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            {issuingCode
              ? pick("발급 중...", "Generating...")
              : hasCode
                ? pick("새 복구 코드 재발급", "Rotate Recovery Code")
                : pick("보안 복구 코드 발급하기", "Generate Recovery Code")}
          </button>
        </div>
      </div>
    </section>
  );
}
