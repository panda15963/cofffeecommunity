"use client";

import { useState } from "react";
import Link from "next/link";
import { Coffee, Mail, CheckCircle2, AlertCircle, ArrowLeft } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface LoginFormProps {
  isConfigured: boolean;
}

export function LoginForm({ isConfigured }: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "sent" | "error">(
    "idle"
  );
  const [message, setMessage] = useState("");

  async function handleOAuth(provider: "google" | "kakao") {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setStatus("loading");
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      setStatus("error");
      setMessage(error.message);
    }
  }

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setStatus("loading");
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setStatus("error");
      setMessage(error.message);
    } else {
      setStatus("sent");
      setMessage("입력하신 이메일로 로그인 링크를 보냈습니다. 메일함을 확인해 주세요.");
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-border-subtle bg-surface p-8 shadow-sm">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#7c6d63] hover:text-espresso"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          BrewAtlas 홈으로 돌아가기
        </Link>

        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-espresso text-amber-50">
            <Coffee className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-espresso">
              BrewAtlas 시작하기
            </h1>
            <p className="text-xs text-[#7c6d63]">
              원두 도감·전 세계 카페 지도·홈카페 레시피를 저장하세요
            </p>
          </div>
        </div>

        {!isConfigured ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle className="h-4 w-4 shrink-0" />
              Supabase 환경변수 연결이 필요합니다
            </div>
            <p className="text-xs leading-relaxed text-amber-900">
              프로젝트 루트에 <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">.env.local</code> 파일을 만들고{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">.env.example</code>을 참고해{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">NEXT_PUBLIC_SUPABASE_URL</code>과{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>를 넣어주세요.
            </p>
            <Link
              href="/"
              className="mt-2 inline-flex w-full items-center justify-center rounded-xl bg-espresso px-4 py-2.5 text-xs font-semibold text-amber-50 hover:bg-espresso/90"
            >
              샘플 프리뷰로 먼저 둘러보기
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => handleOAuth("google")}
              disabled={status === "loading"}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-border-subtle bg-white px-4 py-3 text-sm font-semibold text-espresso transition hover:bg-surface-muted disabled:opacity-60"
            >
              Google로 계속하기
            </button>

            <button
              type="button"
              onClick={() => handleOAuth("kakao")}
              disabled={status === "loading"}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FEE500] px-4 py-3 text-sm font-semibold text-[#191919] transition hover:brightness-95 disabled:opacity-60"
            >
              카카오로 계속하기
            </button>

            <div className="relative py-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border-subtle" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-surface px-3 text-[#8a7c71]">
                  또는 이메일 매직 링크
                </span>
              </div>
            </div>

            <form onSubmit={handleMagicLink} className="space-y-3">
              <div>
                <label
                  htmlFor="email"
                  className="mb-1 block text-xs font-medium text-[#5f5248]"
                >
                  이메일 주소
                </label>
                <input
                  id="email"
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
                이메일 로그인 링크 받기
              </button>
            </form>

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
        )}
      </div>
    </div>
  );
}
