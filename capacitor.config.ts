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
    appendUserAgent: "BrewAtlasAndroidApp/1.0",
  },
};

export default config;
