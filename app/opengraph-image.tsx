import { ImageResponse } from "next/og";

export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background:
            "linear-gradient(135deg, #2c1a11 0%, #4a2c1d 55%, #1f4230 100%)",
          color: "#fffbeb",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "16px",
              background: "#f59e0b",
              color: "#2b170c",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "28px",
              fontWeight: 800,
            }}
          >
            B
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "30px", fontWeight: 800 }}>BrewAtlas</span>
            <span style={{ fontSize: "16px", color: "#fde68a" }}>
              Global Coffee Community
            </span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: "54px",
              fontWeight: 800,
              lineHeight: 1.18,
              letterSpacing: "-0.02em",
            }}
          >
            <span>Global Specialty Cafes,</span>
            <span>Coffee Farms &amp; Home Brewing</span>
          </div>
          <div style={{ fontSize: "24px", color: "#e7e5e4" }}>
            245 Countries · 70 Coffee Origins · Real Farms · Brewing Timer
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "14px",
            fontSize: "18px",
            fontWeight: 700,
          }}
        >
          <span
            style={{
              padding: "10px 20px",
              borderRadius: "999px",
              background: "rgba(255,255,255,0.14)",
            }}
          >
            Home Cafe Recipes
          </span>
          <span
            style={{
              padding: "10px 20px",
              borderRadius: "999px",
              background: "rgba(31,92,58,0.65)",
            }}
          >
            Origin &amp; Farm Atlas
          </span>
          <span
            style={{
              padding: "10px 20px",
              borderRadius: "999px",
              background: "rgba(184,93,25,0.65)",
            }}
          >
            Live Global Cafe Map
          </span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
