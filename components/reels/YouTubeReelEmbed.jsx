"use client";

import { useEffect, useRef, useState } from "react";

let ytApiPromise = null;
let ytPreconnectInjected = false;

const YOUTUBE_PRECONNECT_ORIGINS = [
  "https://www.youtube-nocookie.com",
  "https://www.youtube.com",
  "https://i.ytimg.com",
  "https://www.google.com",
];

function ensureYouTubePreconnect() {
  if (typeof document === "undefined" || ytPreconnectInjected) return;
  ytPreconnectInjected = true;
  for (const href of YOUTUBE_PRECONNECT_ORIGINS) {
    if (!document.querySelector(`link[rel="preconnect"][href="${href}"]`)) {
      const link = document.createElement("link");
      link.rel = "preconnect";
      link.href = href;
      link.crossOrigin = "anonymous";
      document.head.appendChild(link);
    }
  }
}

export function preloadYouTubeIframeApi() {
  if (typeof window === "undefined") return;
  ensureYouTubePreconnect();
  loadYouTubeIframeApi().catch(() => {
    // Ignore speculative warm-up errors offline
  });
}

function loadYouTubeIframeApi() {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("No window"));
  }
  ensureYouTubePreconnect();
  if (window.YT && typeof window.YT.Player === "function") {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve, reject) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === "function") prevReady();
      resolve(window.YT);
    };

    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => reject(new Error("Failed to load YouTube IFrame API"));
      document.head.appendChild(script);
    }

    setTimeout(() => {
      if (window.YT && typeof window.YT.Player === "function") {
        resolve(window.YT);
      } else {
        reject(new Error("YouTube API timeout"));
      }
    }, 8000);
  });

  return ytApiPromise;
}

/**
 * Controlled YouTube Reels Player:
 * - For vertical Shorts (`isShort=true`), renders inside a centered 16:9 classic player stage
 *   clipped to the 9:16 window so YouTube keeps classic `controls=0` mode (omitting the Shorts HUD:
 *   Shorts icon, Like, Share, Sound button, 3-dots, and channel avatar/title bar).
 * - Live `mute()` / `unMute()` & `playVideo()` / `pauseVideo()` via JS API without restarting.
 */
export default function YouTubeReelEmbed({
  videoId,
  title,
  muted,
  paused,
  isShort = false,
  posterUrl = "",
}) {
  const hostContainerRef = useRef(null);
  const playerRef = useRef(null);
  const mutedRef = useRef(muted);
  const pausedRef = useRef(paused);
  const titleRef = useRef(title);
  const [failedVideoId, setFailedVideoId] = useState(null);
  const [playingVideoId, setPlayingVideoId] = useState(null);

  const apiFailed = failedVideoId === videoId;
  const hasStartedPlayback = playingVideoId === videoId;

  useEffect(() => {
    titleRef.current = title;
  }, [title]);

  useEffect(() => {
    mutedRef.current = muted;
    const p = playerRef.current;
    if (!p || typeof p.mute !== "function") return;
    try {
      if (muted) {
        p.mute();
      } else {
        p.unMute();
        p.setVolume?.(100);
        if (!pausedRef.current && typeof p.playVideo === "function") {
          p.playVideo();
        }
      }
    } catch {
      // Ignore bridge error before ready
    }
  }, [muted]);

  useEffect(() => {
    pausedRef.current = paused;
    const p = playerRef.current;
    if (!p || typeof p.playVideo !== "function") return;
    try {
      if (paused) {
        p.pauseVideo();
      } else {
        if (!mutedRef.current) {
          p.unMute?.();
          p.setVolume?.(100);
        } else {
          p.mute?.();
        }
        p.playVideo();
      }
    } catch {
      // Ignore bridge error
    }
  }, [paused]);

  useEffect(() => {
    let cancelled = false;
    const host = hostContainerRef.current;
    if (!host || !videoId) return;

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !hostContainerRef.current) return;
        host.replaceChildren();
        const mountNode = document.createElement("div");
        mountNode.style.width = "100%";
        mountNode.style.height = "100%";
        host.appendChild(mountNode);

        playerRef.current = new YT.Player(mountNode, {
          host: "https://www.youtube-nocookie.com",
          videoId,
          width: "100%",
          height: "100%",
          playerVars: {
            autoplay: pausedRef.current ? 0 : 1,
            mute: mutedRef.current ? 1 : 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            rel: 0,
            playsinline: 1,
            loop: 1,
            playlist: videoId,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              if (cancelled) return;
              const p = event.target;
              const iframe = p.getIframe?.();
              if (iframe) {
                iframe.style.width = "100%";
                iframe.style.height = "100%";
                iframe.style.border = "0";
                iframe.style.display = "block";
                iframe.style.pointerEvents = "none";
                iframe.setAttribute("tabindex", "-1");
                iframe.setAttribute("loading", "eager");
                iframe.title = titleRef.current || "Jesus Reel Video";
              }
              try {
                if (mutedRef.current) {
                  p.mute();
                } else {
                  p.unMute();
                  p.setVolume?.(100);
                }
                if (pausedRef.current) {
                  p.pauseVideo();
                } else {
                  p.playVideo();
                }
              } catch {
                // Ignore
              }
            },
            onStateChange: (event) => {
              if (cancelled || !window.YT?.PlayerState) return;
              if (event.data === window.YT.PlayerState.PLAYING) {
                if (pausedRef.current) {
                  event.target.pauseVideo?.();
                } else {
                  setPlayingVideoId(videoId);
                }
                return;
              }
              if (event.data === window.YT.PlayerState.ENDED && !pausedRef.current) {
                event.target.seekTo?.(0, true);
                event.target.playVideo?.();
              }
            },
            onError: () => {
              if (!cancelled) setFailedVideoId(videoId);
            },
          },
        });
      })
      .catch(() => {
        if (!cancelled) setFailedVideoId(videoId);
      });

    return () => {
      cancelled = true;
      try {
        playerRef.current?.destroy?.();
      } catch {
        // Ignore cleanup error
      }
      playerRef.current = null;
      host.replaceChildren();
    };
  }, [videoId]);

  const stageStyle = isShort
    ? {
        width: "calc(100cqh * 16 / 9)",
        height: "100cqh",
        flexShrink: 0,
        pointerEvents: "none",
      }
    : {
        width: "100%",
        height: "100%",
        pointerEvents: "none",
      };

  if (apiFailed) {
    const fallbackParams = new URLSearchParams({
      rel: "0",
      controls: "0",
      disablekb: "1",
      fs: "0",
      iv_load_policy: 3,
      playsinline: "1",
      loop: "1",
      playlist: videoId,
      autoplay: paused ? "0" : "1",
      mute: muted ? "1" : "0",
    });
    return (
      <div
        className="absolute inset-0 overflow-hidden flex items-center justify-center pointer-events-none"
        style={{ containerType: "size" }}
      >
        <div className="relative" style={stageStyle}>
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${videoId}?${fallbackParams.toString()}`}
            title={title || "Jesus Reel"}
            width="100%"
            height="100%"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            className="absolute inset-0 block h-full w-full border-0 pointer-events-none"
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className="absolute inset-0 overflow-hidden flex items-center justify-center pointer-events-none"
      style={{ containerType: "size" }}
    >
      <div
        ref={hostContainerRef}
        className="relative pointer-events-none"
        style={stageStyle}
      />
      {posterUrl ? (
        <div
          aria-hidden="true"
          className={`absolute inset-0 bg-center bg-cover pointer-events-none transition-opacity duration-200 ${
            hasStartedPlayback ? "opacity-0" : "opacity-100"
          }`}
          style={{ backgroundImage: `url(${posterUrl})` }}
        />
      ) : null}
    </div>
  );
}
