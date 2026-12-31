"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CloudRain,
  Coffee,
  Flame,
  Globe2,
  Loader2,
  Pause,
  Play,
  PlayCircle,
  Radio,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { CountryFlag } from "@/components/ui/CountryFlag";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { CafeAmbienceEngine } from "@/lib/radio/ambienceEngine";
import {
  AMBIENCE_LAYERS,
  COFFEE_CITY_PRESETS,
  CURATED_RADIO_STATIONS,
  YOUTUBE_CAFE_PRESETS,
  parseYouTubeVideoId,
  type AmbienceLayerId,
  type CityRadioStation,
  type CuratedRadioStation,
} from "@/lib/radio/stations";

type RadioTab = "curated" | "city" | "youtube" | "ambience";

interface ActiveAudioStream {
  id: string;
  name: string;
  subtitle: string;
  streamUrl: string;
  fallbackUrls?: string[];
  kind: "curated" | "city";
}

interface ActiveYoutubeStream {
  videoId: string;
  title: string;
  channel?: string;
}

const AMBIENCE_ICONS: Record<AmbienceLayerId, typeof CloudRain> = {
  rain: CloudRain,
  cafe: Coffee,
  fireplace: Flame,
};

/**
 * Persistent bottom-docked Cafe Radio player & ambience mixer.
 * Lives outside `<header>` so fixed positioning stays viewport-relative across
 * all routes, expanding seamlessly in place from a compact bottom pill into a
 * mini-player bar once playback starts.
 */
export function CafeRadioDock() {
  const { isEn, pick } = useLocale();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const dockBarRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const engineRef = useRef<CafeAmbienceEngine | null>(null);
  const playAttemptIdRef = useRef(0);
  const fallbackIndexRef = useRef(0);
  const isConnectingRef = useRef(false);
  const activeStreamRef = useRef<ActiveAudioStream | null>(null);
  const cityCacheRef = useRef(
    new Map<string, { stations: CityRadioStation[]; source: string }>()
  );

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<RadioTab>("curated");

  // HTML5 Live Radio state (Curated + City)
  const [activeStream, setActiveStream] = useState<ActiveAudioStream | null>(
    null
  );
  const [streamStatus, setStreamStatus] = useState<
    "idle" | "loading" | "playing" | "paused" | "error"
  >("idle");
  const [streamError, setStreamError] = useState<string | null>(null);

  // Master Volume & Mute (controls live radio + ambience)
  const [volume, setVolume] = useState(0.65);
  const [muted, setMuted] = useState(false);

  // Global Coffee City Radio state
  const [selectedCity, setSelectedCity] = useState("KR");
  const [cityStations, setCityStations] = useState<CityRadioStation[]>([]);
  const [citySource, setCitySource] = useState<string>("radio-browser");
  const [cityLoading, setCityLoading] = useState(false);

  // YouTube Cafe Mini Player state
  const [activeYoutube, setActiveYoutube] =
    useState<ActiveYoutubeStream | null>(null);
  const [customYtInput, setCustomYtInput] = useState("");
  const [customYtError, setCustomYtError] = useState<string | null>(null);

  // Web Audio Cafe Ambience Mixer state
  const [ambienceEnabled, setAmbienceEnabled] = useState<
    Record<AmbienceLayerId, boolean>
  >({
    rain: false,
    cafe: false,
    fireplace: false,
  });
  const [ambienceVolumes, setAmbienceVolumes] = useState<
    Record<AmbienceLayerId, number>
  >({
    rain: 0.45,
    cafe: 0.4,
    fireplace: 0.35,
  });

  const activeAmbienceCount =
    Object.values(ambienceEnabled).filter(Boolean).length;
  const isStreamPlaying =
    streamStatus === "playing" || streamStatus === "loading";
  const isAnythingPlaying =
    isStreamPlaying || Boolean(activeYoutube) || activeAmbienceCount > 0;
  const hasSession =
    Boolean(activeStream) || Boolean(activeYoutube) || activeAmbienceCount > 0;

  const toggleOpen = useCallback(() => {
    setIsOpen((v) => !v);
  }, []);

  // Keep latest activeStream in ref for audio error fallback handler
  useEffect(() => {
    activeStreamRef.current = activeStream;
  }, [activeStream]);

  // Dispose Web Audio engine and detach live audio on unmount
  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      if (audio) {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
      }
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync master volume / mute to <audio> and Web Audio engine
  useEffect(() => {
    const effective = muted ? 0 : volume;
    if (audioRef.current) {
      audioRef.current.volume = effective;
    }
    engineRef.current?.setMasterVolume(effective);
  }, [volume, muted]);

  // Close popover on outside click or Escape (keeps music playing!)
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target)) return;
      if (dockBarRef.current?.contains(target)) return;
      setIsOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  // Lazily fetch city radio stations when City tab is open
  useEffect(() => {
    if (!isOpen || activeTab !== "city") return;

    const cached = cityCacheRef.current.get(selectedCity);
    if (cached) {
      queueMicrotask(() => {
        setCityStations(cached.stations);
        setCitySource(cached.source);
        setCityLoading(false);
      });
      return;
    }

    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setCityLoading(true);
    });

    fetch(`/api/radio-stations?country=${encodeURIComponent(selectedCity)}`)
      .then((res) => res.json())
      .then((json: { stations?: CityRadioStation[]; source?: string }) => {
        if (cancelled) return;
        const stations = Array.isArray(json.stations) ? json.stations : [];
        const source = json.source ?? "radio-browser";
        cityCacheRef.current.set(selectedCity, { stations, source });
        setCityStations(stations);
        setCitySource(source);
        setCityLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setCityStations([]);
        setCityLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, activeTab, selectedCity]);

  const getAmbienceEngine = useCallback(() => {
    if (!engineRef.current) {
      engineRef.current = new CafeAmbienceEngine();
      engineRef.current.setMasterVolume(muted ? 0 : volume);
    }
    return engineRef.current;
  }, [muted, volume]);

  const detachAudioElement = useCallback(() => {
    playAttemptIdRef.current += 1;
    isConnectingRef.current = false;
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
  }, []);

  const stopLiveAudio = useCallback(() => {
    detachAudioElement();
    activeStreamRef.current = null;
    setActiveStream(null);
    setStreamStatus("idle");
    setStreamError(null);
  }, [detachAudioElement]);

  const tryPlayCandidateUrls = useCallback(
    async (urls: string[], startIndex: number, attemptId: number) => {
      const audio = audioRef.current;
      if (!audio) return;

      isConnectingRef.current = true;
      try {
        for (let i = startIndex; i < urls.length; i++) {
          if (attemptId !== playAttemptIdRef.current) return;
          fallbackIndexRef.current = i + 1;
          setStreamStatus("loading");
          audio.src = urls[i];
          audio.volume = muted ? 0 : volume;
          try {
            await audio.play();
            return;
          } catch (err) {
            if (attemptId !== playAttemptIdRef.current) return;
            if (err instanceof DOMException && err.name === "AbortError") {
              return;
            }
            // Try next mirror URL
          }
        }

        if (attemptId !== playAttemptIdRef.current) return;
        setStreamStatus("error");
        setStreamError(
          pick(
            "이 방송국 스트림에 연결할 수 없습니다. 다른 채널이나 백색소음을 이용해 보세요.",
            "Could not connect to this station. Try another channel or cafe ambience."
          )
        );
      } finally {
        if (attemptId === playAttemptIdRef.current) {
          isConnectingRef.current = false;
        }
      }
    },
    [muted, pick, volume]
  );

  const playLiveStream = useCallback(
    (stream: ActiveAudioStream) => {
      const audio = audioRef.current;
      if (!audio) return;

      // Switching to live radio stops YouTube so two music tracks don't clash
      setActiveYoutube(null);

      const attemptId = ++playAttemptIdRef.current;
      fallbackIndexRef.current = 0;
      activeStreamRef.current = stream;
      setActiveStream(stream);
      setStreamError(null);
      setStreamStatus("loading");

      audio.pause();
      const allUrls = [stream.streamUrl, ...(stream.fallbackUrls ?? [])];
      void tryPlayCandidateUrls(allUrls, 0, attemptId);
    },
    [tryPlayCandidateUrls]
  );

  const toggleStreamPlayPause = useCallback(() => {
    if (!activeStream) return;

    if (streamStatus === "playing" || streamStatus === "loading") {
      // Detach live Icecast socket on pause so resuming reconnects cleanly to the live edge
      detachAudioElement();
      setStreamStatus("paused");
      setStreamError(null);
    } else {
      playLiveStream(activeStream);
    }
  }, [activeStream, detachAudioElement, playLiveStream, streamStatus]);

  const handleCuratedSelect = useCallback(
    (station: CuratedRadioStation) => {
      if (
        activeStream?.id === station.id &&
        (streamStatus === "playing" || streamStatus === "loading")
      ) {
        toggleStreamPlayPause();
        return;
      }

      playLiveStream({
        id: station.id,
        name: station.name,
        subtitle: isEn ? station.subtitleEn : station.subtitleKo,
        streamUrl: station.streamUrl,
        fallbackUrls: station.fallbackUrls,
        kind: "curated",
      });
    },
    [activeStream?.id, isEn, playLiveStream, streamStatus, toggleStreamPlayPause]
  );

  const handleCityStationSelect = useCallback(
    (station: CityRadioStation) => {
      if (
        activeStream?.id === station.id &&
        (streamStatus === "playing" || streamStatus === "loading")
      ) {
        toggleStreamPlayPause();
        return;
      }

      const cityMeta = COFFEE_CITY_PRESETS.find(
        (c) => c.code === station.countryCode
      );
      const cityLabel = cityMeta
        ? isEn
          ? cityMeta.cityEn
          : cityMeta.cityKo
        : station.countryCode;

      playLiveStream({
        id: station.id,
        name: station.name,
        subtitle: `${cityLabel} · ${station.bitrate}kbps`,
        streamUrl: station.streamUrl,
        kind: "city",
      });
    },
    [activeStream?.id, isEn, playLiveStream, streamStatus, toggleStreamPlayPause]
  );

  const handleSelectYoutube = useCallback(
    (videoId: string, title: string, channel?: string) => {
      stopLiveAudio();
      setCustomYtError(null);
      setActiveYoutube({ videoId, title, channel });
    },
    [stopLiveAudio]
  );

  const handleCustomYoutubeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = parseYouTubeVideoId(customYtInput);
    if (!id) {
      setCustomYtError(
        pick(
          "올바른 YouTube 링크 또는 11자리 영상 ID를 입력해 주세요.",
          "Enter a valid YouTube URL or 11-character video ID."
        )
      );
      return;
    }
    handleSelectYoutube(
      id,
      pick("내 커스텀 카페 YouTube", "Custom Cafe YouTube"),
      "YouTube"
    );
    setCustomYtInput("");
  };

  const toggleAmbience = (id: AmbienceLayerId) => {
    const engine = getAmbienceEngine();
    const nextEnabled = !ambienceEnabled[id];
    engine.setLayerVolume(id, ambienceVolumes[id]);
    engine.setLayerEnabled(id, nextEnabled);
    setAmbienceEnabled((prev) => ({ ...prev, [id]: nextEnabled }));
  };

  const changeAmbienceVolume = (id: AmbienceLayerId, nextVol: number) => {
    const engine = getAmbienceEngine();
    setAmbienceVolumes((prev) => ({ ...prev, [id]: nextVol }));
    engine.setLayerVolume(id, nextVol);
    if (!ambienceEnabled[id] && nextVol > 0) {
      engine.setLayerEnabled(id, true);
      setAmbienceEnabled((prev) => ({ ...prev, [id]: true }));
    }
  };

  const stopAllAudio = () => {
    stopLiveAudio();
    setActiveYoutube(null);
    engineRef.current?.stopAll();
    setAmbienceEnabled({ rain: false, cafe: false, fireplace: false });
  };

  const handleAudioError = () => {
    // Let tryPlayCandidateUrls own initial connection & mirror fallback without racing
    if (isConnectingRef.current) return;

    const audio = audioRef.current;
    const current = activeStreamRef.current;
    if (!audio || !audio.getAttribute("src") || !current) {
      return;
    }
    const allUrls = [current.streamUrl, ...(current.fallbackUrls ?? [])];
    void tryPlayCandidateUrls(
      allUrls,
      fallbackIndexRef.current,
      playAttemptIdRef.current
    );
  };

  const activeCityMeta = COFFEE_CITY_PRESETS.find(
    (c) => c.code === selectedCity
  );

  const activeAmbienceLabels = AMBIENCE_LAYERS.filter(
    (l) => ambienceEnabled[l.id]
  ).map((l) => (isEn ? l.labelEn : l.labelKo));

  const fabTooltip = hasSession
    ? activeStream
      ? streamStatus === "error"
        ? `${pick("연결 실패", "Connection failed")}: ${activeStream.name}`
        : streamStatus === "paused"
          ? `${pick("일시정지", "Paused")}: ${activeStream.name}`
          : `${pick("재생 중", "Now Playing")}: ${activeStream.name}`
      : activeYoutube
        ? `YouTube: ${activeYoutube.title}`
        : `${pick("백색소음", "Ambience")}: ${activeAmbienceLabels.join(", ")}`
    : pick("BrewAtlas 카페 라디오 열기", "Open BrewAtlas Cafe Radio");

  const isYoutubeOnly =
    Boolean(activeYoutube) && !activeStream && activeAmbienceCount === 0;

  return (
    <>
      {/* Persistent HTML5 Audio element for Live Curated & City Radio */}
      <audio
        ref={audioRef}
        preload="none"
        onPlaying={() => {
          if (!activeStreamRef.current) return;
          setStreamStatus("playing");
          setStreamError(null);
        }}
        onWaiting={() => {
          if (activeStreamRef.current && audioRef.current?.getAttribute("src")) {
            setStreamStatus("loading");
          }
        }}
        onPause={() => {
          if (!audioRef.current?.getAttribute("src")) return;
          setStreamStatus((prev) => (prev === "playing" ? "paused" : prev));
        }}
        onError={handleAudioError}
      />

      {/* Bottom-Right Icon-Only Radio FAB */}
      <div
        ref={dockBarRef}
        className="fixed bottom-[76px] right-4 z-40 lg:bottom-6 lg:right-6"
      >
        <button
          type="button"
          onClick={toggleOpen}
          title={fabTooltip}
          aria-label={fabTooltip}
          aria-expanded={isOpen}
          className={`relative flex h-14 w-14 items-center justify-center rounded-full border shadow-xl backdrop-blur-md transition-all duration-200 hover:scale-105 active:scale-95 ${
            isAnythingPlaying
              ? "border-caramel/60 bg-caramel text-white ring-4 ring-caramel/20"
              : isOpen
                ? "border-caramel/60 bg-espresso text-amber-200 ring-4 ring-espresso/15"
                : "border-border-subtle bg-espresso text-amber-100 hover:bg-espresso/95"
          }`}
        >
          {streamStatus === "loading" ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : isAnythingPlaying ? (
            <span
              aria-hidden="true"
              className="flex h-6 items-end gap-[3.5px]"
            >
              <span className="radio-eq-bar radio-eq-1 w-[3.5px] rounded-full bg-white" />
              <span className="radio-eq-bar radio-eq-2 w-[3.5px] rounded-full bg-white" />
              <span className="radio-eq-bar radio-eq-3 w-[3.5px] rounded-full bg-white" />
            </span>
          ) : (
            <Radio className="h-6 w-6 shrink-0" />
          )}

          {isAnythingPlaying && (
            <span
              aria-hidden="true"
              className="absolute right-1 top-1 flex h-3 w-3"
            >
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-200 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-caramel bg-amber-100" />
            </span>
          )}
        </button>
      </div>

      {/* Channel Picker Panel (opens directly above the bottom-right FAB) */}
      <div
        ref={panelRef}
        role="dialog"
        aria-label={pick("BrewAtlas 카페 라디오", "BrewAtlas Cafe Radio")}
        aria-hidden={!isOpen}
        inert={!isOpen}
        className={`fixed inset-x-3 bottom-[144px] z-50 mx-auto max-w-[390px] rounded-3xl border border-border-subtle bg-surface shadow-2xl transition-all duration-150 sm:inset-x-auto sm:right-4 sm:mx-0 sm:w-[390px] lg:bottom-[92px] lg:right-6 ${
          isOpen
            ? "opacity-100 translate-y-0 pointer-events-auto visible"
            : "opacity-0 translate-y-2 pointer-events-none invisible"
        }`}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between gap-2 border-b border-border-subtle px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-espresso text-amber-200">
              <Radio className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-bold text-espresso truncate">
                  BrewAtlas Radio
                </h2>
                {isAnythingPlaying && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-caramel/15 px-2 py-0.5 text-[10px] font-bold text-caramel">
                    <span className="h-1.5 w-1.5 rounded-full bg-caramel animate-pulse" />
                    ON AIR
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#7c6d63] truncate">
                {pick(
                  "페이지를 이동해도 하단 플레이어에서 계속 재생됩니다",
                  "Keeps playing in the bottom dock as you browse"
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {hasSession && (
              <button
                type="button"
                onClick={stopAllAudio}
                title={pick("모두 정지", "Stop All")}
                className="inline-flex h-7 items-center gap-1 rounded-full border border-border-subtle bg-background px-2.5 text-[11px] font-semibold text-[#6e6056] hover:bg-surface-muted hover:text-espresso"
              >
                <Square className="h-2.5 w-2.5 fill-current" />
                {pick("정지", "Stop")}
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label={pick("라디오 창 닫기", "Close Radio")}
              className="flex h-7 w-7 items-center justify-center rounded-full text-[#7c6d63] hover:bg-surface-muted hover:text-espresso"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Active Now-Playing Bar & Master Volume */}
        <div className="border-b border-border-subtle bg-background/70 px-4 py-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              {activeStream ? (
                <>
                  <p className="truncate text-xs font-bold text-espresso">
                    {activeStream.name}
                  </p>
                  <p className="truncate text-[11px] text-[#7c6d63]">
                    {streamStatus === "loading"
                      ? pick("스트림 연결 중...", "Connecting stream...")
                      : activeStream.subtitle}
                  </p>
                </>
              ) : activeYoutube ? (
                <>
                  <p className="truncate text-xs font-bold text-espresso">
                    {activeYoutube.title}
                  </p>
                  <p className="truncate text-[11px] text-[#7c6d63]">
                    YouTube · {activeYoutube.channel ?? "Cafe Live"}
                  </p>
                </>
              ) : activeAmbienceCount > 0 ? (
                <>
                  <p className="truncate text-xs font-bold text-espresso">
                    {pick("카페 백색소음 재생 중", "Cafe Ambience Active")}
                  </p>
                  <p className="truncate text-[11px] text-[#7c6d63]">
                    {activeAmbienceLabels.join(" · ")}
                  </p>
                </>
              ) : (
                <>
                  <p className="truncate text-xs font-semibold text-[#5f5248]">
                    {pick("재생 중인 채널이 없습니다", "Nothing playing yet")}
                  </p>
                  <p className="truncate text-[11px] text-[#8a7c71]">
                    {pick(
                      "아래에서 카페 라디오·도시 방송·유튜브·백색소음을 선택하세요",
                      "Pick a radio channel, city stream, YouTube, or ambience"
                    )}
                  </p>
                </>
              )}
            </div>

            {activeStream && (
              <button
                type="button"
                onClick={toggleStreamPlayPause}
                aria-label={
                  isStreamPlaying
                    ? pick("일시정지", "Pause")
                    : pick("재생", "Play")
                }
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-espresso text-amber-50 transition hover:bg-espresso/90"
              >
                {streamStatus === "loading" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : streamStatus === "playing" ? (
                  <Pause className="h-3.5 w-3.5" />
                ) : (
                  <Play className="h-3.5 w-3.5 translate-x-[1px]" />
                )}
              </button>
            )}
          </div>

          {/* Master Volume Row (Radio & Ambience; YouTube controls its own iframe volume) */}
          {isYoutubeOnly ? (
            <p className="text-[11px] text-[#7c6d63]">
              {pick(
                "YouTube 음량은 아래 YouTube 플레이어에서 직접 조절해 주세요.",
                "Adjust volume directly inside the YouTube player below."
              )}
            </p>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={
                  muted ? pick("음소거 해제", "Unmute") : pick("음소거", "Mute")
                }
                className="text-[#6e6056] hover:text-espresso"
              >
                {muted || volume === 0 ? (
                  <VolumeX className="h-3.5 w-3.5" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setVolume(next);
                  if (muted && next > 0) setMuted(false);
                }}
                aria-label={pick(
                  "라디오·백색소음 볼륨",
                  "Radio & Ambience Volume"
                )}
                className="h-1.5 flex-1 cursor-pointer accent-caramel"
              />
              <span className="w-8 text-right text-[10px] font-semibold tabular-nums text-[#7c6d63]">
                {Math.round((muted ? 0 : volume) * 100)}%
              </span>
            </div>
          )}

          {streamError && (
            <p className="rounded-xl bg-red-50 px-2.5 py-1.5 text-[11px] font-medium text-red-700">
              {streamError}
            </p>
          )}
        </div>

        {/* 4-Mode Tab Bar */}
        <div className="grid grid-cols-4 gap-1 border-b border-border-subtle bg-surface-muted/60 p-1.5 text-[11px] font-bold">
          {(
            [
              { id: "curated", ko: "카페 라디오", en: "Cafe", icon: Radio },
              { id: "city", ko: "도시별", en: "Cities", icon: Globe2 },
              { id: "youtube", ko: "YouTube", en: "YouTube", icon: PlayCircle },
              { id: "ambience", ko: "백색소음", en: "Ambience", icon: CloudRain },
            ] as const
          ).map(({ id, ko, en, icon: Icon }) => {
            const active = activeTab === id;
            const showDot =
              (id === "curated" &&
                activeStream?.kind === "curated" &&
                isStreamPlaying) ||
              (id === "city" &&
                activeStream?.kind === "city" &&
                isStreamPlaying) ||
              (id === "youtube" && Boolean(activeYoutube)) ||
              (id === "ambience" && activeAmbienceCount > 0);
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`relative flex items-center justify-center gap-1 rounded-xl py-1.5 transition ${
                  active
                    ? "bg-surface text-espresso shadow-xs"
                    : "text-[#6e6056] hover:text-espresso"
                }`}
              >
                <Icon className="h-3 w-3 shrink-0" />
                <span className="truncate">{pick(ko, en)}</span>
                {showDot && (
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-caramel" />
                )}
              </button>
            );
          })}
        </div>

        {/* Body Content */}
        <div className="max-h-[340px] overflow-y-auto p-3.5 space-y-2.5">
          {/* TAB 1: Curated Cafe Radio */}
          {activeTab === "curated" && (
            <div className="space-y-2">
              {CURATED_RADIO_STATIONS.map((station) => {
                const isSelected = activeStream?.id === station.id;
                const isPlaying = isSelected && streamStatus === "playing";
                const isLoading = isSelected && streamStatus === "loading";
                return (
                  <button
                    key={station.id}
                    type="button"
                    onClick={() => handleCuratedSelect(station)}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3 text-left transition ${
                      isSelected
                        ? "border-caramel/45 bg-caramel/10"
                        : "border-border-subtle bg-background/60 hover:bg-surface-muted"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-xs font-bold text-espresso">
                          {station.name}
                        </span>
                        <span className="shrink-0 rounded-full bg-surface px-2 py-0.5 text-[10px] font-semibold text-caramel border border-border-subtle">
                          {isEn ? station.tagEn : station.tagKo}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-[#7c6d63]">
                        {isEn ? station.subtitleEn : station.subtitleKo}
                      </p>
                    </div>
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                        isSelected
                          ? "bg-caramel text-white"
                          : "bg-surface text-espresso border border-border-subtle"
                      }`}
                    >
                      {isLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : isPlaying ? (
                        <Pause className="h-3.5 w-3.5" />
                      ) : (
                        <Play className="h-3.5 w-3.5 translate-x-[1px]" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* TAB 2: Global Coffee City Live Radio (Radio Browser API) */}
          {activeTab === "city" && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {COFFEE_CITY_PRESETS.map((city) => {
                  const selected = selectedCity === city.code;
                  return (
                    <button
                      key={city.code}
                      type="button"
                      onClick={() => setSelectedCity(city.code)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                        selected
                          ? "border-espresso bg-espresso text-amber-50"
                          : "border-border-subtle bg-background text-[#5f5248] hover:bg-surface-muted hover:text-espresso"
                      }`}
                    >
                      <CountryFlag
                        code={city.code}
                        name={isEn ? city.cityEn : city.cityKo}
                        size="xs"
                      />
                      <span>{isEn ? city.cityEn : city.cityKo}</span>
                    </button>
                  );
                })}
              </div>

              {activeCityMeta && (
                <div className="flex items-center justify-between text-[11px] text-[#7c6d63]">
                  <span>
                    {isEn ? activeCityMeta.vibeEn : activeCityMeta.vibeKo}
                  </span>
                  <span className="text-[10px]">
                    {citySource === "radio-browser"
                      ? pick("실시간 현지 방송", "Live Local Radio")
                      : pick("글로벌 기본 채널", "Global Fallback")}
                  </span>
                </div>
              )}

              {cityLoading ? (
                <div className="flex items-center justify-center gap-2 py-8 text-xs text-[#7c6d63]">
                  <Loader2 className="h-4 w-4 animate-spin text-caramel" />
                  <span>
                    {pick(
                      "현지 라디오 채널을 불러오는 중...",
                      "Tuning into local stations..."
                    )}
                  </span>
                </div>
              ) : cityStations.length === 0 ? (
                <p className="rounded-2xl bg-background p-4 text-center text-xs text-[#7c6d63]">
                  {pick(
                    "현재 연결 가능한 현지 방송을 찾지 못했습니다. 다른 도시나 카페 라디오 탭을 이용해 보세요.",
                    "No playable HTTPS stations found right now. Try another city."
                  )}
                </p>
              ) : (
                <div className="space-y-1.5">
                  {cityStations.map((station) => {
                    const isSelected = activeStream?.id === station.id;
                    const isPlaying = isSelected && streamStatus === "playing";
                    const isLoading = isSelected && streamStatus === "loading";
                    return (
                      <button
                        key={station.id}
                        type="button"
                        onClick={() => handleCityStationSelect(station)}
                        className={`flex w-full items-center justify-between gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition ${
                          isSelected
                            ? "border-origin/45 bg-origin/10"
                            : "border-border-subtle bg-background/60 hover:bg-surface-muted"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-espresso">
                            {station.name}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-[#7c6d63]">
                            <span>{station.bitrate}kbps</span>
                            {station.tags.slice(0, 2).map((tag) => (
                              <span
                                key={tag}
                                className="rounded bg-surface px-1.5 py-0.5 border border-border-subtle"
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                        </div>
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                            isSelected
                              ? "bg-origin text-white"
                              : "bg-surface text-espresso border border-border-subtle"
                          }`}
                        >
                          {isLoading ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : isPlaying ? (
                            <Pause className="h-3.5 w-3.5" />
                          ) : (
                            <Play className="h-3.5 w-3.5 translate-x-[1px]" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: YouTube Cafe Live & Custom URL (iframe kept stably mounted below!) */}
          <div className={activeTab === "youtube" ? "space-y-3" : "hidden"}>
            <div className="space-y-1.5">
              {YOUTUBE_CAFE_PRESETS.map((preset) => {
                const isSelected = activeYoutube?.videoId === preset.videoId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      handleSelectYoutube(
                        preset.videoId,
                        isEn ? preset.titleEn : preset.titleKo,
                        preset.channel
                      )
                    }
                    className={`flex w-full items-center justify-between gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition ${
                      isSelected
                        ? "border-caramel/45 bg-caramel/10"
                        : "border-border-subtle bg-background/60 hover:bg-surface-muted"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-bold text-espresso">
                          {isEn ? preset.titleEn : preset.titleKo}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10px] text-[#7c6d63]">
                        {preset.channel} · {isEn ? preset.tagEn : preset.tagKo}
                      </p>
                    </div>
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                        isSelected
                          ? "bg-red-600 text-white"
                          : "bg-surface text-red-600 border border-border-subtle"
                      }`}
                    >
                      <Play className="h-3.5 w-3.5 translate-x-[1px]" />
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Custom YouTube URL Input */}
            <form onSubmit={handleCustomYoutubeSubmit} className="space-y-1.5">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={customYtInput}
                  onChange={(e) => {
                    setCustomYtInput(e.target.value);
                    if (customYtError) setCustomYtError(null);
                  }}
                  placeholder={pick(
                    "유튜브 링크 또는 영상 ID 붙여넣기...",
                    "Paste any YouTube URL or video ID..."
                  )}
                  className="flex-1 rounded-xl border border-border-subtle bg-background px-3 py-1.5 text-xs outline-none focus:border-caramel"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-xl bg-espresso px-3 py-1.5 text-xs font-semibold text-amber-50 hover:bg-espresso/90"
                >
                  {pick("재생", "Play")}
                </button>
              </div>
              {customYtError && (
                <p className="text-[11px] text-red-600">{customYtError}</p>
              )}
            </form>
          </div>

          {/* Stable YouTube Iframe Container — never unmounts when switching tabs or closing popover! */}
          {activeYoutube && (
            <div
              className={
                isOpen && activeTab === "youtube"
                  ? "space-y-2 pt-1"
                  : "h-0 w-0 overflow-hidden opacity-0 pointer-events-none"
              }
            >
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-border-subtle bg-black">
                <iframe
                  key={activeYoutube.videoId}
                  src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(
                    activeYoutube.videoId
                  )}?autoplay=1&rel=0`}
                  title={activeYoutube.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#7c6d63]">
                <span className="truncate">
                  {pick(
                    "창을 닫아도 유튜브 음악이 계속 재생됩니다",
                    "Keeps playing even when you close this panel"
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveYoutube(null)}
                  className="shrink-0 font-semibold text-red-600 hover:underline"
                >
                  {pick("YouTube 끄기", "Close Video")}
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: Cafe Ambience Mixer (Web Audio API — layers over anything!) */}
          {activeTab === "ambience" && (
            <div className="space-y-2.5">
              <p className="rounded-2xl bg-background px-3 py-2 text-[11px] text-[#7c6d63]">
                {pick(
                  "단독으로 듣거나, 카페 라디오·도시 방송·YouTube 위에 자연스럽게 겹쳐서(믹스) 들을 수 있습니다.",
                  "Play solo or layer gently on top of live radio or YouTube."
                )}
              </p>

              {AMBIENCE_LAYERS.map((layer) => {
                const Icon = AMBIENCE_ICONS[layer.id];
                const enabled = ambienceEnabled[layer.id];
                const layerVol = ambienceVolumes[layer.id];
                return (
                  <div
                    key={layer.id}
                    className={`rounded-2xl border p-3 transition space-y-2 ${
                      enabled
                        ? "border-caramel/45 bg-caramel/10"
                        : "border-border-subtle bg-background/60"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                            enabled
                              ? "bg-caramel text-white"
                              : "bg-surface text-[#6e6056] border border-border-subtle"
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-espresso">
                            {isEn ? layer.labelEn : layer.labelKo}
                          </p>
                          <p className="truncate text-[10px] text-[#7c6d63]">
                            {isEn ? layer.descEn : layer.descKo}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleAmbience(layer.id)}
                        className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                          enabled
                            ? "bg-espresso text-amber-50"
                            : "border border-border-subtle bg-surface text-[#5f5248] hover:text-espresso"
                        }`}
                      >
                        {enabled ? "ON" : "OFF"}
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.02}
                        value={layerVol}
                        onChange={(e) =>
                          changeAmbienceVolume(layer.id, Number(e.target.value))
                        }
                        aria-label={isEn ? layer.labelEn : layer.labelKo}
                        className="h-1.5 flex-1 cursor-pointer accent-caramel"
                      />
                      <span className="w-8 text-right text-[10px] font-semibold tabular-nums text-[#7c6d63]">
                        {Math.round(layerVol * 100)}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
