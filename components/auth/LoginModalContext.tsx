"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Coffee,
  Mail,
  X,
} from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface LoginModalContextValue {
  user: User | null;
  openLoginModal: () => void;
  closeLoginModal: () => void;
  signOut: () => Promise<void>;
}

const LoginModalContext = createContext<LoginModalContextValue>({
  user: null,
  openLoginModal: () => {},
  closeLoginModal: () => {},
  signOut: async () => {},
});

export function useLoginModal() {
  return useContext(LoginModalContext);
}

interface LoginModalProviderProps {
  children: React.ReactNode;
  isConfigured: boolean;
}

export function LoginModalProvider({
  children,
  isConfigured,
}: LoginModalProviderProps) {
  const pathname = usePathname();
  const { pick } = useLocale();
  const [isOpen, setIsOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "sent" | "error">(
    "idle"
  );
  const [message, setMessage] = useState("");

  // Track Supabase auth session in real time
  useEffect(() => {
    if (!isConfigured) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        setIsOpen(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [isConfigured]);

  // Close popup on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const openLoginModal = useCallback(() => {
    setStatus("idle");
    setMessage("");
    setIsOpen(true);
  }, []);

  const closeLoginModal = useCallback(() => {
    setIsOpen(false);
  }, []);

  const signOut = useCallback(async () => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
  }, []);

  async function handleOAuth(provider: "google" | "kakao") {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setStatus("loading");
    setMessage("");
    const redirectNext = encodeURIComponent(pathname || "/");
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${redirectNext}`,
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
    setMessage("");
    const redirectNext = encodeURIComponent(pathname || "/");
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${redirectNext}`,
      },
    });

    if (error) {
      setStatus("error");
      setMessage(error.message);
    } else {
      setStatus("sent");
      setMessage(
        "입력하신 이메일로 로그인 링크를 보냈습니다. 메일함을 확인해 주세요."
      );
    }
  }

  return (
    <LoginModalContext.Provider
      value={{ user, openLoginModal, closeLoginModal, signOut }}
    >
      {children}

      {/* Login Popup Modal */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="login-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={closeLoginModal}
        >
          <div
            className="relative w-full max-w-md rounded-3xl border border-border-subtle bg-surface p-7 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeLoginModal}
              aria-label="로그인 팝업 닫기"
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-[#7c6d63] transition hover:bg-surface-muted hover:text-espresso"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-6 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-espresso text-amber-50">
                <Coffee className="h-6 w-6" />
              </span>
              <div>
                <h2
                  id="login-modal-title"
                  className="text-lg font-bold text-espresso"
                >
                  {pick("BrewAtlas 로그인", "Sign in to BrewAtlas")}
                </h2>
                <p className="text-xs text-[#7c6d63]">
                  {pick(
                    "원두 도감·전 세계 카페 핀·홈카페 레시피를 저장하세요",
                    "Save your bean atlas, cafe pins, and home-brewing recipes"
                  )}
                </p>
              </div>
            </div>

            {!isConfigured ? (
              <div className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
                <div className="flex items-center gap-2 font-semibold">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  Supabase 환경변수 연결이 필요합니다
                </div>
                <p className="leading-relaxed text-amber-900">
                  <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                    .env.local
                  </code>
                  에 Supabase URL과 Key를 입력한 뒤 개발 서버를 재시작하면 소셜
                  로그인과 이메일 로그인이 바로 활성화됩니다.
                </p>
                <button
                  type="button"
                  onClick={closeLoginModal}
                  className="w-full rounded-xl bg-espresso py-2.5 text-xs font-semibold text-amber-50 hover:bg-espresso/90"
                >
                  확인
                </button>
              </div>
            ) : (
              <div className="space-y-3.5">
                <button
                  type="button"
                  onClick={() => handleOAuth("google")}
                  disabled={status === "loading"}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-border-subtle bg-white px-4 py-3 text-sm font-semibold text-espresso transition hover:bg-surface-muted disabled:opacity-60"
                >
                  {pick("Google로 계속하기", "Continue with Google")}
                </button>

                <button
                  type="button"
                  onClick={() => handleOAuth("kakao")}
                  disabled={status === "loading"}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FEE500] px-4 py-3 text-sm font-semibold text-[#191919] transition hover:brightness-95 disabled:opacity-60"
                >
                  {pick("카카오로 계속하기", "Continue with Kakao")}
                </button>

                <div className="relative py-1.5">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-border-subtle" />
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="bg-surface px-3 text-[#8a7c71]">
                      {pick("또는 이메일 매직 링크", "Or email magic link")}
                    </span>
                  </div>
                </div>

                <form onSubmit={handleMagicLink} className="space-y-2.5">
                  <div>
                    <label
                      htmlFor="modal-login-email"
                      className="mb-1 block text-xs font-medium text-[#5f5248]"
                    >
                      {pick("이메일 주소", "Email Address")}
                    </label>
                    <input
                      id="modal-login-email"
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
                    {pick(
                      "이메일 로그인 링크 받기",
                      "Send Email Magic Link"
                    )}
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
      )}
    </LoginModalContext.Provider>
  );
}
