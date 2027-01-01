import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://cofffeecommunity.vercel.app"
  ),
  title: {
    default: "BrewAtlas — 전 세계 카페·원두 지도 & 홈카페 커뮤니티",
    template: "%s | BrewAtlas",
  },
  description:
    "홈카페 브루잉 레시피, 나만의 원두 테이스팅 노트, 전 세계 원두 산지 도감, 전 세계 스페셜티 카페 지도를 한곳에서 기록하고 나누는 커피 커뮤니티.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "BrewAtlas",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf7f2" },
    { media: "(prefers-color-scheme: dark)", color: "#14100d" },
  ],
};

const THEME_INIT_SCRIPT = `(function(){try{var m=document.cookie.match(/(?:^|; )brew_theme=(dark|light)/);var t=m?m[1]:localStorage.getItem("brew_theme");if(t==="dark"){document.documentElement.classList.add("dark");document.documentElement.style.colorScheme="dark";}}catch(e){}})();`;

const PWA_CAPTURE_SCRIPT = `(function(){try{window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__brewInstallPrompt=e;window.dispatchEvent(new Event("brewatlas:installprompt"));});window.addEventListener("appinstalled",function(){window.__brewInstallPrompt=null;});if("serviceWorker" in navigator){navigator.serviceWorker.register("/sw.js").catch(function(){});}}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className="h-full antialiased"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: PWA_CAPTURE_SCRIPT }} />
      </head>
      <body className="min-h-full bg-background text-foreground selection:bg-caramel/20 selection:text-espresso">
        {children}
        <Suspense fallback={null}>
          <Analytics />
        </Suspense>
      </body>
    </html>
  );
}
