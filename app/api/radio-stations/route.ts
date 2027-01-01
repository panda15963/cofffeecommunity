import { NextResponse, type NextRequest } from "next/server";
import {
  CURATED_RADIO_STATIONS,
  RADIO_COUNTRIES,
  RADIO_GENRES,
  type CityRadioStation,
  type RadioContinentId,
  type RadioGenreId,
} from "@/lib/radio/stations";

const RADIO_BROWSER_MIRRORS = [
  "https://de1.api.radio-browser.info",
  "https://nl1.api.radio-browser.info",
  "https://at1.api.radio-browser.info",
];

interface RadioBrowserRawStation {
  stationuuid?: string;
  name?: string;
  url_resolved?: string;
  url?: string;
  countrycode?: string;
  tags?: string;
  bitrate?: number;
  codec?: string;
  hls?: number;
  lastcheckok?: number;
  ssl_error?: number;
  homepage?: string;
}

const VALID_GENRES = new Set<RadioGenreId>(RADIO_GENRES.map((g) => g.id));
const VALID_CONTINENTS = new Set<RadioContinentId>([
  "ALL",
  "AS",
  "EU",
  "NA",
  "SA",
  "AF",
  "OC",
]);

const GENRE_MATCH_REGEX: Record<RadioGenreId, RegExp> = {
  all: /(jazz|lofi|lo-fi|chill|lounge|cafe|coffee|bossa|acoustic|ambient|easy|smooth|indie|classical|piano)/i,
  jazz: /(jazz|swing|bebop|blues|smooth)/i,
  lofi: /(lofi|lo-fi|chill|chillout|downtempo|beats|synthwave|study)/i,
  lounge: /(lounge|cafe|coffee|ambient|easy|groove|soul|funk)/i,
  acoustic: /(acoustic|folk|indie|singer|guitar|unplugged)/i,
  classical: /(classical|classic|piano|orchestra|baroque|opera)/i,
  bossa: /(bossa|latin|mpb|samba|brazil|tropical)/i,
  pop: /(pop|kpop|k-pop|jpop|j-pop|hits|top 40|chart)/i,
};

const PLAYABLE_CODEC_REGEX = /^(mp3|aac|aac\+|ogg|opus|vorbis)?$/i;

function isPrivateOrLocalHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "::1" ||
    host === "::"
  ) {
    return true;
  }

  if (host.includes(":")) {
    if (
      host.startsWith("fc") ||
      host.startsWith("fd") ||
      host.startsWith("fe8") ||
      host.startsWith("fe9") ||
      host.startsWith("fea") ||
      host.startsWith("feb") ||
      host.startsWith("::ffff:")
    ) {
      return true;
    }
    return false;
  }

  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4Match) {
    const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    ) {
      return true;
    }
  }

  return false;
}

function isSafePublicHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;
    if (!parsed.hostname || isPrivateOrLocalHost(parsed.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

function isDirectHttpsAudio(station: RadioBrowserRawStation): boolean {
  const url = (station.url_resolved || station.url || "").trim();
  if (!isSafePublicHttpsUrl(url)) return false;
  if (station.hls === 1) return false;
  if (station.ssl_error === 1) return false;
  if (station.lastcheckok === 0) return false;
  if (/\.(m3u8|m3u|pls|asx)(\?|$)/i.test(url)) return false;

  const codec = (station.codec || "").trim();
  if (codec && !PLAYABLE_CODEC_REGEX.test(codec)) return false;

  return true;
}

function normalizeStations(
  raw: RadioBrowserRawStation[],
  fallbackCountry: string,
  genre: RadioGenreId
): CityRadioStation[] {
  const seenUrls = new Set<string>();
  const seenNames = new Set<string>();

  const valid = raw.filter(isDirectHttpsAudio);
  const genreRegex = GENRE_MATCH_REGEX[genre];

  valid.sort((a, b) => {
    const aMatch = genreRegex.test(`${a.name ?? ""} ${a.tags ?? ""}`) ? 1 : 0;
    const bMatch = genreRegex.test(`${b.name ?? ""} ${b.tags ?? ""}`) ? 1 : 0;
    if (aMatch !== bMatch) return bMatch - aMatch;
    return (b.bitrate ?? 0) - (a.bitrate ?? 0);
  });

  const out: CityRadioStation[] = [];
  for (const s of valid) {
    const streamUrl = (s.url_resolved || s.url || "").trim();
    const cleanName = (s.name || "").replace(/\s+/g, " ").trim();
    if (!cleanName || !streamUrl) continue;

    const urlKey = streamUrl.toLowerCase();
    const nameKey = cleanName.toLowerCase();
    if (seenUrls.has(urlKey) || seenNames.has(nameKey)) continue;

    seenUrls.add(urlKey);
    seenNames.add(nameKey);

    const parsedTags = (s.tags || "")
      .split(",")
      .map((t) => t.trim())
      .filter((t) => t.length > 0 && t.length <= 18)
      .slice(0, 3);

    out.push({
      id: s.stationuuid || `rb-${fallbackCountry}-${out.length}`,
      name: cleanName.slice(0, 56),
      countryCode: (
        s.countrycode ||
        (fallbackCountry !== "ALL" ? fallbackCountry : "US")
      ).toUpperCase(),
      tags: parsedTags,
      bitrate: Number(s.bitrate ?? 128) || 128,
      streamUrl,
      homepage: s.homepage?.startsWith("http") ? s.homepage : undefined,
    });

    if (out.length >= 16) break;
  }

  return out;
}

/**
 * Live-probe an audio stream with GET and immediately cancel the body once
 * HTTP headers arrive, ensuring the stream actually responds with playable
 * HTTPS audio and doesn't block browser Referer headers.
 */
async function probePlayableAudioStream(
  station: CityRadioStation
): Promise<CityRadioStation | null> {
  if (!isSafePublicHttpsUrl(station.streamUrl)) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2400);

  try {
    let currentUrl = station.streamUrl;

    for (let hop = 0; hop <= 3; hop++) {
      if (!isSafePublicHttpsUrl(currentUrl)) return null;

      const res = await fetch(currentUrl, {
        method: "GET",
        redirect: "manual",
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          Accept: "audio/*;q=0.9,*/*;q=0.5",
          Range: "bytes=0-",
          Referer: "https://brew-atlas.vercel.app/",
        },
        signal: controller.signal,
        cache: "no-store",
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get("location");
        void res.body?.cancel().catch(() => {});
        if (!location || hop === 3) return null;
        currentUrl = new URL(location, currentUrl).toString();
        continue;
      }

      const contentType = (res.headers.get("content-type") || "").toLowerCase();
      void res.body?.cancel().catch(() => {});

      if (!res.ok) return null;
      if (!isSafePublicHttpsUrl(currentUrl)) return null;
      if (/\.(m3u8|m3u|pls)(\?|$)/i.test(currentUrl)) return null;

      const isRejectedType =
        contentType.includes("text/html") ||
        contentType.includes("text/plain") ||
        contentType.includes("application/json") ||
        contentType.includes("mpegurl") ||
        contentType.includes("x-scpls");
      if (isRejectedType) return null;

      const isAudioType =
        contentType.startsWith("audio/") ||
        contentType.includes("application/ogg") ||
        contentType.includes("application/octet-stream") ||
        contentType === "";
      if (!isAudioType) return null;

      return {
        ...station,
        streamUrl: currentUrl,
      };
    }

    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function buildSearchPaths(
  continent: RadioContinentId,
  countryCode: string,
  genre: RadioGenreId
): string[] {
  const genreMeta =
    RADIO_GENRES.find((g) => g.id === genre) ?? RADIO_GENRES[0];
  const primaryTag = genreMeta.searchTags[0] ?? "jazz";
  const secondaryTag = genreMeta.searchTags[1];

  // Case 1: Specific country selected
  if (countryCode !== "ALL") {
    const paths: string[] = [];
    if (genre !== "all") {
      paths.push(
        `/json/stations/search?countrycode=${encodeURIComponent(countryCode)}&tag=${encodeURIComponent(primaryTag)}&hidebroken=true&order=clickcount&reverse=true&limit=25`
      );
      if (secondaryTag) {
        paths.push(
          `/json/stations/search?countrycode=${encodeURIComponent(countryCode)}&tag=${encodeURIComponent(secondaryTag)}&hidebroken=true&order=clickcount&reverse=true&limit=20`
        );
      }
    } else {
      paths.push(
        `/json/stations/search?countrycode=${encodeURIComponent(countryCode)}&tag=jazz&hidebroken=true&order=clickcount&reverse=true&limit=20`
      );
    }
    // Broad fallback for that country so smaller coffee-origin countries still return live streams
    paths.push(
      `/json/stations/search?countrycode=${encodeURIComponent(countryCode)}&hidebroken=true&order=clickcount&reverse=true&limit=45`
    );
    return paths;
  }

  // Case 2: Whole continent selected (query representative countries in that continent)
  if (continent !== "ALL") {
    const continentCountries = RADIO_COUNTRIES.filter(
      (c) => c.continent === continent
    )
      .slice(0, 4)
      .map((c) => c.code);

    return continentCountries.map((code) =>
      genre !== "all"
        ? `/json/stations/search?countrycode=${encodeURIComponent(code)}&tag=${encodeURIComponent(primaryTag)}&hidebroken=true&order=clickcount&reverse=true&limit=14`
        : `/json/stations/search?countrycode=${encodeURIComponent(code)}&tag=jazz&hidebroken=true&order=clickcount&reverse=true&limit=14`
    );
  }

  // Case 3: All continents + All countries -> Worldwide search by genre
  const paths = [
    `/json/stations/search?tag=${encodeURIComponent(primaryTag)}&hidebroken=true&order=clickcount&reverse=true&limit=35`,
  ];
  if (secondaryTag) {
    paths.push(
      `/json/stations/search?tag=${encodeURIComponent(secondaryTag)}&hidebroken=true&order=clickcount&reverse=true&limit=25`
    );
  }
  return paths;
}

async function fetchFromRadioBrowser(
  continent: RadioContinentId,
  countryCode: string,
  genre: RadioGenreId
): Promise<CityRadioStation[] | null> {
  const paths = buildSearchPaths(continent, countryCode, genre);

  for (const mirror of RADIO_BROWSER_MIRRORS) {
    try {
      const responses = await Promise.all(
        paths.map(async (q) => {
          try {
            const res = await fetch(`${mirror}${q}`, {
              headers: {
                "User-Agent": "BrewAtlasCoffeeCommunity/1.0",
                Accept: "application/json",
              },
              signal: AbortSignal.timeout(4000),
              cache: "no-store",
            });
            if (!res.ok) return [];
            const json = (await res.json()) as unknown;
            return Array.isArray(json)
              ? (json as RadioBrowserRawStation[])
              : [];
          } catch {
            return [];
          }
        })
      );

      const combined = responses.flat();
      const candidates = normalizeStations(combined, countryCode, genre);
      if (candidates.length === 0) continue;

      const probed = await Promise.all(
        candidates.slice(0, 14).map((station) => probePlayableAudioStream(station))
      );

      const verified = probed
        .filter((s): s is CityRadioStation => s !== null)
        .slice(0, 8);

      if (verified.length > 0) {
        return verified;
      }
    } catch {
      // Try next mirror
    }
  }

  return null;
}

export async function GET(request: NextRequest) {
  const rawCountry = (
    request.nextUrl.searchParams.get("country") || "ALL"
  )
    .trim()
    .toUpperCase();
  const countryCode = /^[A-Z]{2}$/.test(rawCountry) ? rawCountry : "ALL";

  const rawContinent = (
    request.nextUrl.searchParams.get("continent") || "ALL"
  )
    .trim()
    .toUpperCase() as RadioContinentId;
  const continent: RadioContinentId = VALID_CONTINENTS.has(rawContinent)
    ? rawContinent
    : "ALL";

  const rawGenre = (
    request.nextUrl.searchParams.get("genre") || "all"
  )
    .trim()
    .toLowerCase() as RadioGenreId;
  const genre: RadioGenreId = VALID_GENRES.has(rawGenre) ? rawGenre : "all";

  const liveStations = await fetchFromRadioBrowser(
    continent,
    countryCode,
    genre
  );

  if (liveStations && liveStations.length > 0) {
    return NextResponse.json(
      {
        continent,
        country: countryCode,
        genre,
        source: "radio-browser",
        stations: liveStations,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
        },
      }
    );
  }

  const matchingCurated =
    genre === "all"
      ? CURATED_RADIO_STATIONS
      : CURATED_RADIO_STATIONS.filter((s) => s.genre === genre);
  const fallbackPool =
    matchingCurated.length > 0 ? matchingCurated : CURATED_RADIO_STATIONS;

  const fallbackStations: CityRadioStation[] = fallbackPool
    .slice(0, 4)
    .map((s) => ({
      id: `fallback-${continent}-${countryCode}-${genre}-${s.id}`,
      name: s.name,
      countryCode: countryCode !== "ALL" ? countryCode : "FR",
      tags: [s.tagEn],
      bitrate: 128,
      streamUrl: s.streamUrl,
    }));

  return NextResponse.json(
    {
      continent,
      country: countryCode,
      genre,
      source: "fallback",
      stations: fallbackStations,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=300",
      },
    }
  );
}
