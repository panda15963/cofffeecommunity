"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { Coffee, X } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { AuthCardContent } from "@/components/auth/AuthCardContent";
import type { RegionSource } from "@/lib/geo/region";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface LoginModalContextValue {
  user: User | null;
  isSignedIn: boolean;
  openLoginModal: () => void;
  closeLoginModal: () => void;
  signOut: () => Promise<void>;
}

const LoginModalContext = createContext<LoginModalContextValue>({
  user: null,
  isSignedIn: false,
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
  initialIsSignedIn?: boolean;
  isDomesticUser?: boolean;
  regionSource?: RegionSource;
}

export function LoginModalProvider({
  children,
  isConfigured,
  initialIsSignedIn = false,
  isDomesticUser = true,
  regionSource = "accept_language",
}: LoginModalProviderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { pick } = useLocale();
  const [isOpen, setIsOpen] = useState(false);
  const [modalSessionKey, setModalSessionKey] = useState(0);
  const [user, setUser] = useState<User | null>(null);
  const [authResolved, setAuthResolved] = useState(!isConfigured);

  // Track Supabase auth session in real time
  useEffect(() => {
    if (!isConfigured) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
      setAuthResolved(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthResolved(true);
      if (session?.user) {
        setIsOpen(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [isConfigured]);

  const isSignedIn = authResolved ? Boolean(user) : initialIsSignedIn;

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
    setModalSessionKey((k) => k + 1);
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
    setAuthResolved(true);
    router.replace("/");
    router.refresh();
  }, [router]);

  return (
    <LoginModalContext.Provider
      value={{ user, isSignedIn, openLoginModal, closeLoginModal, signOut }}
    >
      {children}

      {/* Login / Sign-Up Popup Modal */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="login-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs overflow-y-auto"
          onClick={closeLoginModal}
        >
          <div
            className="relative my-auto w-full max-w-md rounded-3xl border border-border-subtle bg-surface p-6 sm:p-7 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeLoginModal}
              aria-label={pick("로그인 팝업 닫기", "Close auth modal")}
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-[#7c6d63] transition hover:bg-surface-muted hover:text-espresso"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-5 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-espresso text-amber-50">
                <Coffee className="h-6 w-6" />
              </span>
              <div>
                <h2
                  id="login-modal-title"
                  className="text-lg font-bold text-espresso"
                >
                  {pick("BrewAtlas 시작하기", "Welcome to BrewAtlas")}
                </h2>
                <p className="text-xs text-[#7c6d63]">
                  {pick(
                    "원두 도감·전 세계 카페 핀·홈카페 레시피를 저장하세요",
                    "Save your bean atlas, cafe pins, and home-brewing recipes"
                  )}
                </p>
              </div>
            </div>

            <AuthCardContent
              key={modalSessionKey}
              isConfigured={isConfigured}
              isDomesticUser={isDomesticUser}
              regionSource={regionSource}
              redirectPath={pathname || "/"}
              initialMode="signin"
              idPrefix="modal"
              onSuccess={() => {
                setIsOpen(false);
                router.refresh();
              }}
              onCloseNotConfigured={closeLoginModal}
            />
          </div>
        </div>
      )}
    </LoginModalContext.Provider>
  );
}
