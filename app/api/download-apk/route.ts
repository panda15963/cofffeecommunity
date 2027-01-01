import { NextResponse } from "next/server";

const DEFAULT_ANDROID_APK_URL =
  "https://github.com/panda15963/cofffeecommunity/releases/download/android-latest/BrewAtlas.apk";

/**
 * Streams the latest BrewAtlas Android APK from our own origin with the official
 * Android package MIME type (`application/vnd.android.package-archive`) and exact
 * Content-Length so Android download managers and in-app browsers complete cleanly.
 */
export async function GET() {
  const upstreamUrl =
    process.env.NEXT_PUBLIC_ANDROID_APK_URL?.trim() || DEFAULT_ANDROID_APK_URL;

  try {
    const upstream = await fetch(upstreamUrl, {
      redirect: "follow",
      headers: {
        "User-Agent": "BrewAtlasAppDownloader/1.0",
      },
      cache: "no-store",
    });

    if (!upstream.ok || !upstream.body) {
      return NextResponse.json(
        { error: "APK 파일을 아직 찾을 수 없습니다. 잠시 후 다시 시도해 주세요." },
        { status: upstream.status === 404 ? 404 : 502 }
      );
    }

    const headers = new Headers();
    headers.set("Content-Type", "application/vnd.android.package-archive");
    headers.set(
      "Content-Disposition",
      'attachment; filename="BrewAtlas.apk"'
    );
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Cache-Control", "public, max-age=300");

    const contentLength = upstream.headers.get("content-length");
    if (contentLength) {
      headers.set("Content-Length", contentLength);
    }

    return new NextResponse(upstream.body, {
      status: 200,
      headers,
    });
  } catch {
    return NextResponse.json(
      { error: "APK 다운로드 서버 연결에 실패했습니다." },
      { status: 502 }
    );
  }
}
