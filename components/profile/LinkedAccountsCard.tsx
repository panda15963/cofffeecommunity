"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Link2,
  Loader2,
  Mail,
  Unlink,
} from "lucide-react";
import type { UserIdentity } from "@supabase/supabase-js";
import type { RegionSource } from "@/lib/geo/region";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { resolveCanonicalAuthOrigin } from "@/lib/security/url";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface BrewAtlasNativeWindow extends Window {
  BrewAtlasNative?: {
    openAuthTab?: (url: string) => void;
  };
}

interface LinkedAccountsCardProps {
  userEmail?: string | null;
  isDomesticUser?: boolean;
  regionSource?: RegionSource;
}

function translateLinkError(raw: string, isEn: boolean): string {
  const msg = raw.toLowerCase();
  if (msg.includes("manual linking is disabled")) {
    return isEn
      ? "Manual account linking is disabled in Supabase. Enable 'Allow Manual Linking' under Authentication > Settings."
      : "Supabase 설정에서 수동 계정 연결이 꺼져 있습니다. Supabase Dashboard > Authentication > Settings에서 'Enable Manual Linking'을 켜 주세요.";
  }
  if (
    msg.includes("already linked") ||
    msg.includes("identity_already_exists") ||
    msg.includes("already associated")
  ) {
    return isEn
      ? "This social account is already linked to another BrewAtlas account."
      : "이 소셜 계정은 이미 다른 BrewAtlas 계정에 연결되어 있습니다.";
  }
  if (msg.includes("single_identity")) {
    return isEn
      ? "You must keep at least one linked sign-in method."
      : "최소 1개 이상의 로그인 수단은 유지해야 합니다.";
  }
  return raw;
}

export function LinkedAccountsCard({
  userEmail,
  isDomesticUser = true,
  regionSource = "accept_language",
}: LinkedAccountsCardProps) {
  const { locale, isEn, pick } = useLocale();
  const showKakaoOption =
    regionSource === "geo_header" ? isDomesticUser : locale === "ko";

  const [identities, setIdentities] = useState<UserIdentity[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyProvider, setBusyProvider] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Optional password setup for OAuth-only users so they can also sign in with email + password
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const loadIdentities = useCallback(async () => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.auth.getUserIdentities();
    setLoading(false);
    if (!error && data?.identities) {
      setIdentities(data.identities);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    supabase.auth.getUserIdentities().then(({ data, error }) => {
      if (!active) return;
      if (!error && data?.identities) {
        setIdentities(data.identities);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const emailIdentity = identities.find((i) => i.provider === "email");
  const googleIdentity = identities.find((i) => i.provider === "google");
  const kakaoIdentity = identities.find((i) => i.provider === "kakao");
  const canUnlink = identities.length > 1;

  async function handleLinkProvider(provider: "google" | "kakao") {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setBusyProvider(provider);
    setErrorMsg(null);
    setNotice(null);

    const nativeBridge = (window as BrewAtlasNativeWindow).BrewAtlasNative;
    if (typeof nativeBridge?.openAuthTab === "function") {
      const { data, error } = await supabase.auth.linkIdentity({
        provider,
        options: {
          redirectTo: "com.brewatlas.app://auth/callback?next=/profile",
          skipBrowserRedirect: true,
        },
      });
      if (error || !data?.url) {
        setBusyProvider(null);
        setErrorMsg(
          error
            ? translateLinkError(error.message, isEn)
            : pick("소셜 연동 시작에 실패했습니다.", "Failed to start linking.")
        );
        return;
      }
      setBusyProvider(null);
      nativeBridge.openAuthTab(data.url);
      return;
    }

    const authOrigin = resolveCanonicalAuthOrigin(window.location.origin);
    const { error } = await supabase.auth.linkIdentity({
      provider,
      options: {
        redirectTo: `${authOrigin}/auth/callback?next=/profile`,
      },
    });

    if (error) {
      setBusyProvider(null);
      setErrorMsg(translateLinkError(error.message, isEn));
    }
  }

  async function handleUnlinkIdentity(identity: UserIdentity) {
    if (!canUnlink) {
      setErrorMsg(
        pick(
          "최소 1개 이상의 로그인 수단은 유지해야 합니다.",
          "You must keep at least one linked sign-in method."
        )
      );
      return;
    }

    const label =
      identity.provider === "google"
        ? "Google"
        : identity.provider === "kakao"
          ? pick("카카오", "Kakao")
          : identity.provider;

    if (
      !window.confirm(
        pick(
          `${label} 계정 연결을 해제할까요?`,
          `Unlink your ${label} account?`
        )
      )
    ) {
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setBusyProvider(identity.provider);
    setErrorMsg(null);
    setNotice(null);

    const { error } = await supabase.auth.unlinkIdentity(identity);
    setBusyProvider(null);

    if (error) {
      setErrorMsg(translateLinkError(error.message, isEn));
      return;
    }

    setNotice(
      pick(
        `${label} 계정 연결을 해제했습니다.`,
        `${label} account unlinked.`
      )
    );
    await loadIdentities();
  }

  async function handleSetPassword(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setNotice(null);

    if (newPassword.length < 6) {
      setErrorMsg(
        pick(
          "비밀번호는 6자 이상으로 입력해 주세요.",
          "Password must be at least 6 characters."
        )
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg(
        pick(
          "비밀번호와 비밀번호 확인이 일치하지 않습니다.",
          "Passwords do not match."
        )
      );
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setSavingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSavingPassword(false);

    if (error) {
      setErrorMsg(translateLinkError(error.message, isEn));
      return;
    }

    setNewPassword("");
    setConfirmPassword("");
    setShowPasswordForm(false);
    setNotice(
      pick(
        "비밀번호가 설정되었습니다. 이제 이메일과 비밀번호로도 이 계정에 로그인할 수 있습니다.",
        "Password saved. You can now also sign in to this account with your email and password."
      )
    );
    await loadIdentities();
  }

  return (
    <section className="rounded-3xl border border-border-subtle bg-surface p-6 shadow-xs space-y-4">
      <div className="space-y-1">
        <h2 className="flex items-center gap-2 text-base font-bold text-espresso">
          <Link2 className="h-4 w-4 text-caramel" />
          {pick("연결된 로그인 계정", "Connected Sign-In Accounts")}
        </h2>
        <p className="text-xs text-[#7c6d63]">
          {showKakaoOption
            ? pick(
                "Google, 카카오, 이메일·비밀번호를 한 계정에 묶어 두면 어떤 방식으로 로그인해도 같은 원두 도감과 프로필을 유지할 수 있습니다.",
                "Link Google, Kakao, and email/password to sign in with any method while keeping the same coffee passport."
              )
            : pick(
                "Google과 이메일·비밀번호를 한 계정에 묶어 두면 어떤 방식으로 로그인해도 같은 원두 도감과 프로필을 유지할 수 있습니다.",
                "Link Google and email/password to sign in with either method while keeping the same coffee passport."
              )}
        </p>
      </div>

      {notice && (
        <div className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          <span>{notice}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-3 text-xs text-red-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-4 text-xs text-[#7c6d63]">
          <Loader2 className="h-4 w-4 animate-spin" />
          {pick("연결된 계정을 확인하는 중...", "Checking connected accounts...")}
        </div>
      ) : (
        <div className="divide-y divide-border-subtle rounded-2xl border border-border-subtle bg-background">
          {/* 1. Email / Password */}
          <div className="p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-muted text-espresso">
                  <Mail className="h-4 w-4" />
                </span>
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-espresso">
                    <span>{pick("이메일 · 비밀번호", "Email & Password")}</span>
                    {emailIdentity && (
                      <span className="rounded-full bg-origin/15 px-2 py-0.5 text-[10px] font-bold text-origin">
                        {pick("연결됨", "Connected")}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#7c6d63]">
                    {userEmail ||
                      pick(
                        "이메일 주소 미등록",
                        "No email address registered"
                      )}
                  </div>
                </div>
              </div>

              {userEmail && (
                <button
                  type="button"
                  onClick={() => setShowPasswordForm((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-espresso hover:bg-surface-muted"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  {emailIdentity
                    ? pick("비밀번호 변경", "Change Password")
                    : pick("비밀번호 설정", "Set Password")}
                </button>
              )}
            </div>

            {showPasswordForm && (
              <form
                onSubmit={handleSetPassword}
                className="grid gap-2.5 rounded-xl border border-border-subtle bg-surface p-3.5 sm:grid-cols-3"
              >
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={pick("새 비밀번호 (6자 이상)", "New password (6+ chars)")}
                  className="rounded-xl border border-border-subtle bg-background px-3 py-2 text-xs outline-none focus:border-caramel"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={pick("비밀번호 확인", "Confirm password")}
                  className="rounded-xl border border-border-subtle bg-background px-3 py-2 text-xs outline-none focus:border-caramel"
                />
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="rounded-xl bg-espresso px-4 py-2 text-xs font-semibold text-amber-50 hover:bg-espresso/90 disabled:opacity-60"
                >
                  {savingPassword
                    ? pick("저장 중...", "Saving...")
                    : pick("비밀번호 저장", "Save Password")}
                </button>
              </form>
            )}
          </div>

          {/* 2. Google */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-white text-xs font-extrabold text-espresso">
                G
              </span>
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-espresso">
                  <span>Google</span>
                  {googleIdentity && (
                    <span className="rounded-full bg-origin/15 px-2 py-0.5 text-[10px] font-bold text-origin">
                      {pick("연결됨", "Connected")}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-[#7c6d63]">
                  {googleIdentity
                    ? String(
                        googleIdentity.identity_data?.email ??
                          pick("Google 계정 연동 완료", "Google account linked")
                      )
                    : pick("연결되지 않음", "Not connected")}
                </div>
              </div>
            </div>

            {googleIdentity ? (
              <button
                type="button"
                disabled={!canUnlink || busyProvider === "google"}
                onClick={() => void handleUnlinkIdentity(googleIdentity)}
                title={
                  !canUnlink
                    ? pick(
                        "최소 1개의 로그인 수단이 필요합니다",
                        "At least one login method is required"
                      )
                    : undefined
                }
                className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-[#6e6056] hover:border-red-300 hover:text-red-600 disabled:opacity-45"
              >
                <Unlink className="h-3.5 w-3.5" />
                {pick("연결 해제", "Unlink")}
              </button>
            ) : (
              <button
                type="button"
                disabled={busyProvider === "google"}
                onClick={() => void handleLinkProvider("google")}
                className="inline-flex items-center gap-1 rounded-full bg-espresso px-3.5 py-1.5 text-xs font-semibold text-amber-50 hover:bg-espresso/90 disabled:opacity-60"
              >
                <Link2 className="h-3.5 w-3.5" />
                {busyProvider === "google"
                  ? pick("연결 중...", "Linking...")
                  : pick("Google 연결", "Link Google")}
              </button>
            )}
          </div>

          {/* 3. Kakao (Domestic KR users, or overseas users who already linked Kakao) */}
          {(showKakaoOption || Boolean(kakaoIdentity)) && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEE500] text-xs font-extrabold text-[#191919]">
                  K
                </span>
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-espresso">
                    <span>{pick("카카오", "Kakao")}</span>
                    {kakaoIdentity && (
                      <span className="rounded-full bg-origin/15 px-2 py-0.5 text-[10px] font-bold text-origin">
                        {pick("연결됨", "Connected")}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#7c6d63]">
                    {kakaoIdentity
                      ? String(
                          kakaoIdentity.identity_data?.email ??
                            kakaoIdentity.identity_data?.user_name ??
                            pick("카카오 계정 연동 완료", "Kakao account linked")
                        )
                      : pick("연결되지 않음", "Not connected")}
                  </div>
                </div>
              </div>

              {kakaoIdentity ? (
                <button
                  type="button"
                  disabled={!canUnlink || busyProvider === "kakao"}
                  onClick={() => void handleUnlinkIdentity(kakaoIdentity)}
                  title={
                    !canUnlink
                      ? pick(
                          "최소 1개의 로그인 수단이 필요합니다",
                          "At least one login method is required"
                        )
                      : undefined
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-[#6e6056] hover:border-red-300 hover:text-red-600 disabled:opacity-45"
                >
                  <Unlink className="h-3.5 w-3.5" />
                  {pick("연결 해제", "Unlink")}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busyProvider === "kakao"}
                  onClick={() => void handleLinkProvider("kakao")}
                  className="inline-flex items-center gap-1 rounded-full bg-[#FEE500] px-3.5 py-1.5 text-xs font-semibold text-[#191919] hover:brightness-95 disabled:opacity-60"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  {busyProvider === "kakao"
                    ? pick("연결 중...", "Linking...")
                    : pick("카카오 연결", "Link Kakao")}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
