"use client";

import { useEffect, useState } from "react";
import { Download, Share, Smartphone, X } from "lucide-react";
import { useLocale } from "@/lib/i18n/LocaleContext";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export function InstallAppButton() {
  const { pick } = useLocale();
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    // Register PWA Service Worker
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Non-blocking
      });
    }

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true;

    const ua = window.navigator.userAgent;
    const iosDevice = /iPhone|iPad|iPod/i.test(ua);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowGuide(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);

    // Sync initial flags in a microtask so React 19 set-state-in-effect stays clean
    queueMicrotask(() => {
      if (standalone) setIsInstalled(true);
      if (iosDevice) setIsIos(true);
    });

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  if (isInstalled) return null;

  async function handleClick() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }
    setShowGuide(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        title={pick("스마트폰·PC에 BrewAtlas 앱 설치", "Install BrewAtlas App")}
        aria-label={pick("앱 설치", "Install App")}
        className="inline-flex h-8 w-8 2xl:w-auto 2xl:px-2.5 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-full border border-caramel/35 bg-caramel/10 text-[11px] font-bold text-caramel transition hover:bg-caramel/20"
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span className="hidden 2xl:inline">
          {pick("앱 설치", "Install")}
        </span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="relative w-full max-w-sm rounded-3xl border border-border-subtle bg-surface p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label={pick("닫기", "Close")}
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-[#7c6d63] hover:bg-surface-muted hover:text-espresso"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-espresso text-amber-300">
                <Smartphone className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-espresso">
                  {pick("BrewAtlas 앱 설치 방법", "Install BrewAtlas")}
                </h3>
                <p className="text-xs text-[#7c6d63]">
                  {pick(
                    "홈 화면에 추가해 일반 앱처럼 전체화면으로 쓰세요",
                    "Add to your home screen for a full-screen app experience"
                  )}
                </p>
              </div>
            </div>

            {isIos ? (
              <ol className="space-y-2 rounded-2xl bg-background p-4 text-xs text-espresso list-decimal list-inside">
                <li>
                  {pick(
                    "Safari 하단의 공유 버튼",
                    "Tap the Share button in Safari"
                  )}{" "}
                  <Share className="inline h-3.5 w-3.5 text-caramel" />{" "}
                  {pick("을 탭하세요.", "")}
                </li>
                <li>
                  {pick(
                    "메뉴에서 '홈 화면에 추가'를 선택하세요.",
                    "Select 'Add to Home Screen'."
                  )}
                </li>
                <li>
                  {pick(
                    "오른쪽 상단 '추가'를 누르면 설치 완료!",
                    "Tap 'Add' to finish installing."
                  )}
                </li>
              </ol>
            ) : (
              <ol className="space-y-2 rounded-2xl bg-background p-4 text-xs text-espresso list-decimal list-inside">
                <li>
                  {pick(
                    "Chrome / Edge 주소창 오른쪽의 설치 아이콘(또는 ⋮ 메뉴)을 누르세요.",
                    "Click the Install icon in Chrome/Edge address bar (or ⋮ menu)."
                  )}
                </li>
                <li>
                  {pick(
                    "'BrewAtlas 설치' 또는 '홈 화면에 추가'를 선택하세요.",
                    "Choose 'Install BrewAtlas' or 'Add to Home screen'."
                  )}
                </li>
                <li className="text-[#7c6d63]">
                  {pick(
                    "참고: Vercel(HTTPS)로 배포하면 위 버튼을 누를 때 바로 설치 팝업이 뜹니다.",
                    "Tip: On HTTPS (Vercel), clicking Install opens the native install prompt directly."
                  )}
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full rounded-xl bg-espresso py-2.5 text-xs font-semibold text-amber-50 hover:bg-espresso/90"
            >
              {pick("확인", "Got it")}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
