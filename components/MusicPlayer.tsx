"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const TRACK = {
  // First is the one asked for; the rest are other uploads of the same song,
  // tried in order if YouTube refuses to embed one (errors 101/150).
  videoIds: ["-2RJRrccX7s", "9SoWZLlKtK0", "iZB8XXYePy0"],
  title: "Supersonic Rocket Ship",
  artist: "The Kinks",
};
// YouTube's 0-100 scale, relative to the device volume: background, not foreground.
const VOLUME = 12;
const MINIMIZED_KEY = "xb1b:music-minimized";
// Events that count as a user gesture, so a play() after them may have sound.
// pointerdown alone is not one on touch screens; pointerup/touchend are.
const GESTURES = ["pointerup", "touchend", "click", "keydown"] as const;

type Status = "loading" | "playing" | "paused" | "blocked" | "error";

// Minimal slice of the YouTube IFrame API that this component touches.
type YTPlayer = {
  playVideo(): void;
  pauseVideo(): void;
  loadVideoById(id: string): void;
  setVolume(volume: number): void;
  getCurrentTime(): number;
  getDuration(): number;
  destroy(): void;
};
type YTNamespace = {
  Player: new (
    el: HTMLElement,
    options: {
      videoId: string;
      width?: number;
      height?: number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (e: { target: YTPlayer }) => void;
        onStateChange?: (e: { data: number }) => void;
        onError?: (e: { data: number }) => void;
      };
    },
  ) => YTPlayer;
  PlayerState: { PLAYING: number; PAUSED: number; ENDED: number };
};
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YTNamespace> | null = null;
function loadYouTubeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  apiPromise ??= new Promise((resolve) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      if (window.YT) resolve(window.YT);
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    document.head.appendChild(script);
  });
  return apiPromise;
}

function readMinimized(): boolean {
  try {
    return sessionStorage.getItem(MINIMIZED_KEY) === "1";
  } catch {
    return false;
  }
}

function writeMinimized(value: boolean) {
  try {
    sessionStorage.setItem(MINIMIZED_KEY, value ? "1" : "0");
  } catch {
    /* private mode: the choice just won't outlive this page */
  }
}

export function MusicPlayer() {
  const [mounted, setMounted] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [status, setStatus] = useState<Status>("loading");
  const [progress, setProgress] = useState(0);
  const [videoId, setVideoId] = useState(TRACK.videoIds[0]);
  const hostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);

  // Rendered after mount: the minimized choice lives in sessionStorage, which
  // the server can't see. The bar reserves its height so nothing shifts.
  useEffect(() => {
    setMinimized(readMinimized());
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !hostRef.current) return;
    let cancelled = false;
    let unlock: (() => void) | null = null;
    let blockedTimer: ReturnType<typeof setTimeout> | undefined;
    let attempt = 0;
    const mount = document.createElement("div");
    hostRef.current.appendChild(mount);

    const waitForGesture = () => {
      if (unlock) return;
      setStatus((s) => (s === "playing" ? s : "blocked"));
      const start = () => {
        playerRef.current?.setVolume(VOLUME);
        playerRef.current?.playVideo();
      };
      GESTURES.forEach((t) => document.addEventListener(t, start, true));
      unlock = () => GESTURES.forEach((t) => document.removeEventListener(t, start, true));
    };

    loadYouTubeApi().then((YT) => {
      if (cancelled) return;
      playerRef.current = new YT.Player(mount, {
        videoId: TRACK.videoIds[0],
        // YouTube won't play in a player smaller than 200x200.
        width: 200,
        height: 200,
        playerVars: {
          autoplay: 1,
          controls: 0,
          disablekb: 1,
          playsinline: 1,
          rel: 0,
        },
        events: {
          onReady: ({ target }) => {
            if (cancelled) return;
            target.setVolume(VOLUME);
            target.playVideo();
            // Browsers refuse sound until the visitor has interacted with the
            // site. If it hasn't started, begin on their first tap or key press.
            blockedTimer = setTimeout(waitForGesture, 1500);
          },
          onStateChange: ({ data }) => {
            if (data === YT.PlayerState.PLAYING) {
              setStatus("playing");
              unlock?.();
              unlock = null;
            } else if (data === YT.PlayerState.PAUSED) {
              setStatus("paused");
            } else if (data === YT.PlayerState.ENDED) {
              // Loop by hand: the loop playerVar needs a playlist and is flaky.
              playerRef.current?.playVideo();
            }
          },
          onError: () => {
            attempt += 1;
            const next = TRACK.videoIds[attempt];
            if (next && playerRef.current) {
              setVideoId(next);
              playerRef.current.loadVideoById(next);
            } else {
              setStatus("error");
            }
          },
        },
      });
    });

    return () => {
      cancelled = true;
      clearTimeout(blockedTimer);
      unlock?.();
      playerRef.current?.destroy();
      playerRef.current = null;
      mount.remove();
    };
  }, [mounted]);

  useEffect(() => {
    if (status !== "playing") return;
    const tick = () => {
      const p = playerRef.current;
      const duration = p?.getDuration() ?? 0;
      if (p && duration > 0) setProgress(Math.min(1, p.getCurrentTime() / duration));
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [status]);

  const toggle = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;
    if (status === "playing") {
      p.pauseVideo();
    } else {
      p.setVolume(VOLUME);
      p.playVideo();
    }
  }, [status]);

  const setMin = useCallback((value: boolean) => {
    setMinimized(value);
    writeMinimized(value);
  }, []);

  const playing = status === "playing";
  const art = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  const subtitle =
    status === "blocked" ? "Tap anywhere to play" : status === "error" ? "Couldn't load the song" : TRACK.artist;

  return (
    <div className="mplayer-bar">
      {/* The YouTube iframe: audio source only, invisible and out of the tab order. */}
      <div ref={hostRef} className="mplayer__source" aria-hidden="true" />

      {mounted && minimized && (
        <button
          type="button"
          className={`mdisc${playing ? " mdisc--playing" : ""}`}
          style={{ "--mplayer-art": `url(${art})` } as React.CSSProperties}
          onClick={() => setMin(false)}
          aria-label={`Show music player (${TRACK.title}, ${playing ? "playing" : "paused"})`}
        >
          <span className="mdisc__hole" />
        </button>
      )}

      {mounted && !minimized && (
        <section
          className={`mplayer${playing ? " mplayer--playing" : ""}`}
          aria-label="Music player"
          style={{ "--mplayer-art": `url(${art})` } as React.CSSProperties}
        >
          <span className="mplayer__art" aria-hidden="true">
            <span className="mdisc__hole" />
          </span>
          <div className="mplayer__meta">
            <p className="mplayer__title">{TRACK.title}</p>
            <p className="mplayer__artist">{subtitle}</p>
            <div
              className="mplayer__track"
              style={{ "--mplayer-progress": progress } as React.CSSProperties}
              role="progressbar"
              aria-label="Song progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress * 100)}
            >
              <span className="mplayer__played" />
            </div>
          </div>
          <button
            type="button"
            className="mplayer__play"
            onClick={toggle}
            aria-label={playing ? "Pause" : "Play"}
            disabled={status === "loading" || status === "error"}
          >
            {playing ? (
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <rect x="4" y="3" width="2.75" height="10" rx="1" />
                <rect x="9.25" y="3" width="2.75" height="10" rx="1" />
              </svg>
            ) : (
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M5 3.6v8.8a.8.8 0 0 0 1.22.68l7.04-4.4a.8.8 0 0 0 0-1.36L6.22 2.92A.8.8 0 0 0 5 3.6Z" />
              </svg>
            )}
          </button>
          <button type="button" className="mplayer__min" onClick={() => setMin(true)} aria-label="Minimize music player">
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M4 6.5l4 4 4-4" />
            </svg>
          </button>
        </section>
      )}
    </div>
  );
}
