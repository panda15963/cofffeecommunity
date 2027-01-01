import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "BrewAtlas — 전 세계 카페·원두 지도 & 홈카페 커뮤니티",
    short_name: "BrewAtlas",
    description:
      "홈카페 브루잉 레시피, 원두 테이스팅 노트, 전 세계 원두 산지·농장 도감, 전 세계 스페셜티 카페 지도",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#faf7f2",
    theme_color: "#4a2c1d",
    lang: "ko",
    icons: [
      {
        src: "/pwa-icon/192",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/pwa-icon/512",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/pwa-icon/512",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
    shortcuts: [
      {
        name: "전 세계 원두 · 농장 지도",
        short_name: "원두 지도",
        url: "/bean-map",
      },
      {
        name: "전 세계 카페 지도",
        short_name: "카페 지도",
        url: "/cafe-map",
      },
      {
        name: "원두 기록",
        short_name: "원두 기록",
        url: "/beans",
      },
    ],
  };
}
