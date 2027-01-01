import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.brewatlas.app",
  appName: "BrewAtlas",
  webDir: "capacitor-web",
  server: {
    url: "https://cofffeecommunity.vercel.app",
    cleartext: false,
    allowNavigation: [
      "cofffeecommunity.vercel.app",
      "*.vercel.app",
      "*.supabase.co",
      "kauth.kakao.com",
      "accounts.kakao.com",
      "*.kakao.com",
      "*.daum.net",
      "accounts.google.com",
      "*.google.com",
      "*.google.co.kr",
      "*.googleapis.com",
      "*.gstatic.com",
      "*.googleusercontent.com",
    ],
  },
  android: {
    backgroundColor: "#faf7f2",
    allowMixedContent: false,
    overrideUserAgent:
      "Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 BrewAtlasAndroidApp/1.0",
  },
};

export default config;
