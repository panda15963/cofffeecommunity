import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ size: string }> }
) {
  const { size: rawSize } = await context.params;
  const parsed = rawSize === "512" ? 512 : 192;
  const badgeSize = Math.round(parsed * 0.62);
  const fontSize = Math.round(parsed * 0.36);
  const radius = Math.round(parsed * 0.22);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #2c1a11 0%, #5c3118 65%, #1f4230 100%)",
        }}
      >
        <div
          style={{
            width: `${badgeSize}px`,
            height: `${badgeSize}px`,
            borderRadius: `${radius}px`,
            background: "#f59e0b",
            color: "#2b170c",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: "sans-serif",
            fontWeight: 900,
            fontSize: `${fontSize}px`,
            lineHeight: 1,
            boxShadow: "0 12px 32px rgba(0,0,0,0.35)",
          }}
        >
          B
        </div>
      </div>
    ),
    {
      width: parsed,
      height: parsed,
      headers: {
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    }
  );
}
