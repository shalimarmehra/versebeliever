"use client";

import { useCallback, useMemo } from "react";
import { STORAGE_KEYS } from "@/lib/storage/localStorage";
import { useLocalStorageValue } from "@/hooks/useLocalStorageValue";

export const WATCHED_COOLDOWN_DAYS = 30;
export const WATCHED_COOLDOWN_MS = WATCHED_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;

const EMPTY_WATCHED = {};

export function isVideoInCooldown(watchedAtMs, nowMs = Date.now()) {
  const ts = Number(watchedAtMs);
  if (!Number.isFinite(ts) || ts <= 0) return false;
  const elapsed = nowMs - ts;
  return elapsed >= 0 && elapsed < WATCHED_COOLDOWN_MS;
}

export function pruneExpiredWatchedMap(candidate, nowMs = Date.now()) {
  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
    return {};
  }
  const clean = {};
  for (const [id, rawTs] of Object.entries(candidate)) {
    if (id && isVideoInCooldown(rawTs, nowMs)) {
      clean[id] = Number(rawTs);
    }
  }
  return clean;
}

export function filterOutCooldownVideos(videos = [], watchedMap = {}, nowMs = Date.now()) {
  if (!Array.isArray(videos)) return [];
  return videos.filter((v) => v?.id && !isVideoInCooldown(watchedMap?.[v.id], nowMs));
}

export function shuffleVideoItems(items = [], rng = Math.random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function normalizeWatchedMap(candidate, fallback) {
  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
    return fallback;
  }
  const clean = {};
  for (const [id, rawTs] of Object.entries(candidate)) {
    const ts = Number(rawTs);
    if (id && Number.isFinite(ts) && ts > 0) {
      clean[id] = ts;
    }
  }
  return clean;
}

export function useWatchedVideoReels() {
  const [watchedMap, setWatchedMap, { hydrated }] = useLocalStorageValue(
    STORAGE_KEYS.WATCHED_VIDEO_REELS,
    EMPTY_WATCHED,
    normalizeWatchedMap
  );

  const isWatchedInCooldown = useCallback(
    (videoId, nowMs = Date.now()) => {
      if (!videoId) return false;
      return isVideoInCooldown(watchedMap[videoId], nowMs);
    },
    [watchedMap]
  );

  const markWatched = useCallback(
    (videoId) => {
      if (!videoId) return;
      const nowMs = Date.now();
      setWatchedMap((prev) => {
        const next = pruneExpiredWatchedMap(prev, nowMs);
        next[videoId] = nowMs;
        return next;
      });
    },
    [setWatchedMap]
  );

  const clearWatchedHistory = useCallback(() => {
    setWatchedMap(EMPTY_WATCHED);
  }, [setWatchedMap]);

  const activeWatchedCount = useMemo(() => {
    if (!hydrated) return 0;
    return Object.keys(pruneExpiredWatchedMap(watchedMap)).length;
  }, [hydrated, watchedMap]);

  return {
    watchedMap,
    activeWatchedCount,
    hydrated,
    isWatchedInCooldown,
    markWatched,
    clearWatchedHistory,
  };
}
