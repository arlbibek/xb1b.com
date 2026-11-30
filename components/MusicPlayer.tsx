"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const TRACK = {
  videoId: "9SoWZLlKtK0",
  title: "Supersonic Rocket Ship",
  artist: "The Kinks",
};
// YouTube's 0-100 scale, relative to the device volume: background, not foreground.
const VOLUME = 12;
const DISMISSED_KEY = "xb1b:music-dismissed";

type Status = "loading" | "playing" | "paused" | "blocked";

// Minimal slice of the YouTube IFrame API that this component touches.
type YTPlayer = {
  playVideo(): void;
  pauseVideo(): void;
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
      host?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (e: { target: YTPlayer }) => void;
        onStateChange?: (e: { data: number }) => void;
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

function readDismissed(): boolean {
  try {
    return sessionStorage.getItem(DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function MusicPlayer() {
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [status, setStatus] = useState<Status>("loading");
  const [time, setTime] = useState({ current: 0, duration: 0 });
  const cardRef = useRef<HTMLElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);

  // Shown only after mount: dismissal lives in sessionStorage, which the server can't see.
  useEffect(() => {
    if (!readDismissed()) setVisible(true);
  }, []);

  useEffect(() => {
    if (!visible || !hostRef.current) return;
    let cancelled = false;
    let unlock: (() => void) | null = null;
    let blockedTimer: ReturnType<typeof setTimeout> | undefined;
    const mount = document.createElement("div");
    hostRef.current.appendChild(mount);

    loadYouTubeApi().then((YT) => {
      if (cancelled) return;
      playerRef.current = new YT.Player(mount, {
        videoId: TRACK.videoId,
        host: "https://www.youtube-nocookie.com",
        playerVars: {
          autoplay: 1,
          controls: 0,
          disablekb: 1,
          playsinline: 1,
          loop: 1,
          playlist: TRACK.videoId,
        },
        events: {
          onReady: ({ target }) => {
            if (cancelled) return;
            target.setVolume(VOLUME);
            target.playVideo();
            // Browsers refuse sound before the visitor has interacted with the
            // site. If it hasn't started, begin on their first tap or key press.
            blockedTimer = setTimeout(() => {
              setStatus((s) => (s === "playing" ? s : "blocked"));
              const start = () => {
                playerRef.current?.setVolume(VOLUME);
                playerRef.current?.playVideo();
              };
              const opts = { once: true, capture: true } as const;
              document.addEventListener("pointerdown", start, opts);
              document.addEventListener("keydown", start, opts);
              unlock = () => {
                document.removeEventListener("pointerdown", start, opts);
                document.removeEventListener("keydown", start, opts);
              };
            }, 1500);
          },
          onStateChange: ({ data }) => {
            if (data === YT.PlayerState.PLAYING) {
              setStatus("playing");
              unlock?.();
              unlock = null;
            } else if (data === YT.PlayerState.PAUSED) {
              setStatus("paused");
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
  }, [visible]);

  // Publish the card's height so pages can make room for it where it would
  // otherwise cover their nav (see .support-page in globals.css).
  useEffect(() => {
    const card = cardRef.current;
    const root = document.documentElement;
    if (!visible || leaving || !card) {
      root.style.removeProperty("--mplayer-space");
      return;
    }
    const ro = new ResizeObserver(() => {
      root.style.setProperty("--mplayer-space", `${card.offsetHeight + 16}px`);
    });
    ro.observe(card);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--mplayer-space");
    };
  }, [visible, leaving]);

  useEffect(() => {
    if (status !== "playing") return;
    const tick = () => {
      const p = playerRef.current;
      if (p) setTime({ current: p.getCurrentTime(), duration: p.getDuration() });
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

  const dismiss = useCallback(() => {
    playerRef.current?.pauseVideo();
    try {
      sessionStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      /* private mode: dismissal just won't outlive this page */
    }
    setLeaving(true);
  }, []);

  if (!visible) return null;

  const playing = status === "playing";
  const progress = time.duration > 0 ? Math.min(1, time.current / time.duration) : 0;
  const art = `https://i.ytimg.com/vi/${TRACK.videoId}/hqdefault.jpg`;

  return (
    <aside
      ref={cardRef}
      className={`mplayer${leaving ? " mplayer--leaving" : ""}${playing ? " mplayer--playing" : ""}`}
      aria-label="Music player"
      style={{ "--mplayer-art": `url(${art})` } as React.CSSProperties}
      onAnimationEnd={(e) => {
        if (leaving && e.target === e.currentTarget) setVisible(false);
      }}
    >
      {/* The YouTube iframe: audio source only, kept out of sight and out of the tab order. */}
      <div ref={hostRef} className="mplayer__source" aria-hidden="true" />

      <div className="mplayer__header">
        <span className="mplayer__label">
          <span className="mplayer__bars" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          {playing ? "Now playing" : status === "paused" ? "Paused" : "Music"}
        </span>
        <button type="button" className="mplayer__close" onClick={dismiss} aria-label="Dismiss music player">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
          </svg>
        </button>
      </div>

      <div className="mplayer__row">
        <img className="mplayer__art" src={art} alt="" width={56} height={56} />
        <div className="mplayer__meta">
          <p className="mplayer__title">{TRACK.title}</p>
          <p className="mplayer__artist">
            {status === "blocked" ? "Tap anywhere to play" : TRACK.artist}
          </p>
        </div>
        <button
          type="button"
          className="mplayer__play"
          onClick={toggle}
          aria-label={playing ? "Pause" : "Play"}
          disabled={status === "loading"}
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
      </div>

      <div className="mplayer__progress">
        <span className="mplayer__time">{formatTime(time.current)}</span>
        <div
          className="mplayer__track"
          style={{ "--mplayer-progress": progress } as React.CSSProperties}
          role="progressbar"
          aria-label="Song progress"
          aria-valuemin={0}
          aria-valuemax={Math.round(time.duration)}
          aria-valuenow={Math.round(time.current)}
          aria-valuetext={`${formatTime(time.current)} of ${formatTime(time.duration)}`}
        >
          <span className="mplayer__played" />
          <span className="mplayer__thumb" />
        </div>
        <span className="mplayer__time">{formatTime(time.duration)}</span>
      </div>
    </aside>
  );
}
