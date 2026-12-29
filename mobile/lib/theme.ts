export const COLORS = {
  background: "#faf7f2",
  surface: "#ffffff",
  surfaceMuted: "#f2ebe1",
  border: "#e7ddd0",
  ink: "#1f1915",
  muted: "#7c6d63",
  espresso: "#4a2c1d",
  caramel: "#b85d19",
  origin: "#2b5c43",
  amberSoft: "#fef3c7",
  emeraldSoft: "#ecfdf5",
} as const;

export const BREW_LABELS: Record<string, string> = {
  pour_over: "핸드드립",
  espresso: "에스프레소",
  aeropress: "에어로프레스",
  french_press: "프렌치프레스",
  cold_brew: "콜드브루",
  moka_pot: "모카포트",
  syphon: "사이폰",
};

export const PROCESS_LABELS: Record<string, string> = {
  washed: "워시드",
  natural: "내추럴",
  honey: "허니",
  anaerobic: "무산소 발효",
  wet_hulled: "웻헐링",
  experimental: "익스페리멘탈",
};
