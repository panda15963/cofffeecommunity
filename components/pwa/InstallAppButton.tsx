"use client";

import { useEffect, useState } from "react";
import { Download, ExternalLink, Share, Smartphone, X } from "lucide-react";
import { useLocale } from "@/lib/i18n/LocaleContext";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

declare global {
  interface Window {
    __brewInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

const PWA_LAUNCH_SESSION_KEY = "brewatlas_launched_pwa";
const DEFAULT_ANDROID_APK_URL =
  "https://github.com/panda15963/cofffeecommunity/releases/download/android-latest/BrewAtlas.apk";
const ANDROID_APK_URL =
  process.env.NEXT_PUBLIC_ANDROID_APK_URL?.trim() || DEFAULT_ANDROID_APK_URL;

function detectAndroidDevice(): boolean {
  if (typeof window === "undefined") return false;
  return /Android/i.test(window.navigator.userAgent);
}

function detectKakaoInApp(): boolean {
  if (typeof window === "undefined") return false;
  return /KAKAOTALK/i.test(window.navigator.userAgent);
}

function detectAndroidInAppBrowser(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  if (!/Android/i.test(ua)) return false;

  if (
    /(KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\/|DaumApps|Whale|; wv\))/i.test(
      ua
    )
  ) {
    return true;
  }

  if (
    document.referrer.startsWith("android-app://") &&
    !document.referrer.startsWith("android-app://com.android.chrome") &&
    !document.referrer.startsWith("android-app://com.brewatlas")
  ) {
    return true;
  }

  // Android Chrome Custom Tab often reports standalone display-mode without ?source=pwa
  if (
    window.matchMedia("(display-mode: standalone)").matches &&
    window.sessionStorage.getItem(PWA_LAUNCH_SESSION_KEY) !== "1"
  ) {
    return true;
  }

  return false;
}

function detectLaunchedFromPwaStartUrl(): boolean {
  if (typeof window === "undefined") return false;

  try {
    const url = new URL(window.location.href);
    if (url.searchParams.get("source") === "pwa") {
      window.sessionStorage.setItem(PWA_LAUNCH_SESSION_KEY, "1");
      url.searchParams.delete("source");
      const cleanUrl = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState(null, "", cleanUrl || "/");
      return true;
    }
    return window.sessionStorage.getItem(PWA_LAUNCH_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

function detectInstalledApp(): boolean {
  if (typeof window === "undefined") return false;

  // 1. Launched explicitly from our manifest start_url ("/?source=pwa")
  if (detectLaunchedFromPwaStartUrl()) {
    return true;
  }

  // 2. iOS Home Screen PWA (never true in Safari or iOS in-app browsers)
  const nav = window.navigator as Navigator & { standalone?: boolean };
  if (nav.standalone === true) {
    return true;
  }

  // 3. Native Android APK (Capacitor / TWA / WebView wrapper)
  if (
    /BrewAtlasAndroidApp/i.test(window.navigator.userAgent) ||
    document.referrer.startsWith("android-app://com.brewatlas")
  ) {
    return true;
  }
  const win = window as Window & {
    ReactNativeWebView?: unknown;
    Capacitor?: { isNativePlatform?: () => boolean };
  };
  if (
    Boolean(win.ReactNativeWebView) ||
    Boolean(win.Capacitor?.isNativePlatform?.())
  ) {
    return true;
  }

  // 4. Desktop installed PWA (skip on Android because Android Chrome Custom Tabs
  //    can falsely report `display-mode: standalone` even when opened from another app)
  if (!detectAndroidDevice()) {
    const displayModes = [
      "(display-mode: standalone)",
      "(display-mode: window-controls-overlay)",
    ];
    if (displayModes.some((query) => window.matchMedia(query).matches)) {
      return true;
    }
  }

  return false;
}

export function InstallAppButton() {
  const { pick } = useLocale();
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isAndroidInApp, setIsAndroidInApp] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    // Register PWA Service Worker
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Non-blocking
      });
    }

    const standalone = detectInstalledApp();
    const ua = window.navigator.userAgent;
    const iosDevice = /iPhone|iPad|iPod/i.test(ua);
    const androidDevice = detectAndroidDevice();
    const androidInApp = detectAndroidInAppBrowser();

    const syncCapturedPrompt = () => {
      if (window.__brewInstallPrompt) {
        setDeferredPrompt(window.__brewInstallPrompt);
      }
    };

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      window.__brewInstallPrompt = promptEvent;
      setDeferredPrompt(promptEvent);
    };

    const onAppInstalled = () => {
      window.__brewInstallPrompt = null;
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowGuide(false);
    };

    const standaloneQuery = window.matchMedia("(display-mode: standalone)");
    const onDisplayModeChange = () => {
      if (detectInstalledApp()) {
        setIsInstalled(true);
        setShowGuide(false);
      }
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("brewatlas:installprompt", syncCapturedPrompt);
    window.addEventListener("appinstalled", onAppInstalled);
    standaloneQuery.addEventListener?.("change", onDisplayModeChange);

    // Pick up any beforeinstallprompt event that fired BEFORE React hydrated!
    queueMicrotask(() => {
      syncCapturedPrompt();
      if (standalone) setIsInstalled(true);
      if (iosDevice) setIsIos(true);
      if (androidDevice) setIsAndroid(true);
      if (androidInApp) setIsAndroidInApp(true);
    });

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("brewatlas:installprompt", syncCapturedPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
      standaloneQuery.removeEventListener?.("change", onDisplayModeChange);
    };
  }, []);

  if (isInstalled) return null;

  function openInAndroidChrome() {
    if (detectKakaoInApp()) {
      window.location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(
        window.location.href
      )}`;
      return;
    }
    const target = `${window.location.host}${window.location.pathname}${window.location.search}`;
    window.location.href = `intent://${target}#Intent;scheme=https;package=com.android.chrome;end`;
  }

  async function triggerNativeInstall(): Promise<boolean> {
    const promptEvent = deferredPrompt ?? window.__brewInstallPrompt ?? null;
    if (!promptEvent) return false;
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    if (choice.outcome === "accepted") {
      setIsInstalled(true);
      setShowGuide(false);
    }
    window.__brewInstallPrompt = null;
    setDeferredPrompt(null);
    return true;
  }

  async function handleClick() {
    if (isAndroid) {
      setShowGuide(true);
      return;
    }
    const triggered = await triggerNativeInstall();
    if (!triggered) {
      setShowGuide(true);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        title={
          deferredPrompt
            ? pick("클릭해서 바로 BrewAtlas 앱 설치", "Tap to install BrewAtlas now")
            : pick("스마트폰·PC에 BrewAtlas 앱 설치", "Install BrewAtlas App")
        }
        aria-label={pick("앱 설치", "Install App")}
        className="pwa-install-btn relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-caramel/35 bg-caramel/10 text-caramel transition hover:bg-caramel/20"
      >
        <Download className="h-4 w-4 shrink-0" />
        {deferredPrompt && (
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-background"
          />
        )}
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

            {isAndroid ? (
              <div className="space-y-3">
                <p className="rounded-2xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-950">
                  {pick(
                    "안드로이드 전용 설치 파일(BrewAtlas.apk)을 바로 내려받아 실제 어플처럼 설치할 수 있습니다.",
                    "Download the Android installer (BrewAtlas.apk) directly to install like a real native app."
                  )}
                </p>

                <a
                  href={ANDROID_APK_URL}
                  download="BrewAtlas.apk"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-caramel py-3 text-xs font-bold text-white shadow-xs transition hover:bg-[#9c4c13]"
                >
                  <Download className="h-4 w-4" />
                  {pick(
                    "Android 앱(.apk) 바로 다운로드",
                    "Download Android App (.apk)"
                  )}
                </a>

                <ol className="space-y-1.5 rounded-2xl bg-background p-3.5 text-[11px] text-[#5f5248] list-decimal list-inside">
                  <li>
                    {pick(
                      "위 버튼을 눌러 BrewAtlas.apk 파일을 다운로드하고 열어주세요.",
                      "Tap the button above to download and open BrewAtlas.apk."
                    )}
                  </li>
                  <li>
                    {pick(
                      "처음 설치 시 '출처를 알 수 없는 앱 허용' 안내가 뜨면 1회 허용 후 '설치'를 누르세요.",
                      "If prompted on first install, allow 'Install unknown apps' once and tap Install."
                    )}
                  </li>
                </ol>

                {deferredPrompt ? (
                  <button
                    type="button"
                    onClick={() => void triggerNativeInstall()}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-background py-2 text-[11px] font-semibold text-espresso hover:bg-surface-muted"
                  >
                    <Smartphone className="h-3.5 w-3.5 text-caramel" />
                    {pick(
                      "또는 브라우저 웹앱으로 바로 설치",
                      "Or install as Browser Web App"
                    )}
                  </button>
                ) : (
                  isAndroidInApp && (
                    <button
                      type="button"
                      onClick={openInAndroidChrome}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-background py-2 text-[11px] font-semibold text-[#6e6056] hover:bg-surface-muted hover:text-espresso"
                    >
                      <ExternalLink className="h-3 w-3" />
                      {pick(
                        "다운로드가 안 열리면 Chrome에서 열기",
                        "Open in Chrome if download is blocked"
                      )}
                    </button>
                  )
                )}
              </div>
            ) : deferredPrompt ? (
              <div className="space-y-3">
                <p className="rounded-2xl bg-emerald-50 p-3 text-xs leading-relaxed text-emerald-900">
                  {pick(
                    "설치 준비가 완료되었습니다! 아래 버튼을 누르면 바로 BrewAtlas 앱이 다운로드 및 설치됩니다.",
                    "Ready to install! Tap below to download and install BrewAtlas immediately."
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => void triggerNativeInstall()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-caramel py-3 text-xs font-bold text-white shadow-xs transition hover:bg-[#9c4c13]"
                >
                  <Download className="h-4 w-4" />
                  {pick("지금 바로 BrewAtlas 설치하기", "Install BrewAtlas Now")}
                </button>
              </div>
            ) : isIos ? (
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
