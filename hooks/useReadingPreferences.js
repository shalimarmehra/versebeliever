"use client";

import { useCallback } from "react";
import { STORAGE_KEYS } from "@/lib/storage/localStorage";
import { useLocalStorageValue } from "@/hooks/useLocalStorageValue";
import {
  DEFAULT_TRANSLATION_ID,
  resolveTranslationId,
} from "@/lib/bible/bibleTranslations";

export const DEFAULT_PREFERENCES = {
  theme: "light", // "light" | "dark" | "system"
  fontSize: 20, // 16 | 18 | 20 | 22 | 24
  fontFamily: "serif-newsreader", // "serif-newsreader" | "serif-lora" | "serif-georgia" | "sans-clean"
  lineHeight: "relaxed", // "compact" | "relaxed" | "airy"
  readingWidth: "medium", // "narrow" | "medium" | "wide"
  showVerseNumbers: true,
  autoLoadNextChapter: true,
  distractionFree: false,
  showReadingProgress: true,
  showChapterHeadings: true,
  readingLayout: "verses", // "verses" | "prose"
  redLetter: true,
  showFootnotes: true,
  showHindiInMoments: true,
  showHindiInChapters: true,
  showHindiEverywhere: true,
  translation: DEFAULT_TRANSLATION_ID, // Verified Public Domain Free Use Bible API ID ("ENGWEBP")
  dataSourceMode: "auto", // "auto" (complete local + API) | "local" (offline only) | "api" (live HelloAO API)
  onlineSourceEnabled: true,
  reminderEnabled: false,
  reminderTime: "08:00",
  reminderLabel: "Quiet Scripture Reading",
  seasonalTheme: "auto", // "auto" (Christmas in December) | "christmas" | "standard"
};

function normalizePreferences(candidate, fallback) {
  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
    return fallback;
  }

  const merged = { ...fallback, ...candidate };
  // Migrate legacy "WEB" translation key to canonical verified ID "ENGWEBP"
  const resolvedTx = resolveTranslationId(merged.translation, {
    fallbackToDefault: true,
  });
  merged.translation = resolvedTx;

  // Migrate pre-API preference records that only tracked onlineSourceEnabled: false for third-party CORS fetches
  if (!candidate.dataSourceMode) {
    merged.dataSourceMode = "auto";
    merged.onlineSourceEnabled = true;
  } else if (!["auto", "local", "api"].includes(merged.dataSourceMode)) {
    merged.dataSourceMode = "auto";
  }

  if (!["auto", "standard", "christmas"].includes(merged.seasonalTheme)) {
    merged.seasonalTheme = "auto";
  }

  if (!["verses", "prose"].includes(merged.readingLayout)) {
    merged.readingLayout = "verses";
  }

  merged.redLetter = merged.redLetter !== false;
  merged.showFootnotes = merged.showFootnotes !== false;
  merged.showHindiInMoments = merged.showHindiInMoments !== false;
  merged.showHindiInChapters = merged.showHindiInChapters !== false;
  merged.showHindiEverywhere = merged.showHindiEverywhere !== false;

  return merged;
}

export function useReadingPreferences() {
  const [rawPreferences, setPreferences, { hydrated }] = useLocalStorageValue(
    STORAGE_KEYS.PREFERENCES,
    DEFAULT_PREFERENCES,
    normalizePreferences
  );
  const preferences =
    rawPreferences && typeof rawPreferences === "object"
      ? rawPreferences
      : DEFAULT_PREFERENCES;

  const updatePreference = useCallback(
    (key, value) => {
      setPreferences((prev) => {
        const current =
          prev && typeof prev === "object" ? prev : DEFAULT_PREFERENCES;
        if (key === "translation") {
          const resolved = resolveTranslationId(value, { fallbackToDefault: true });
          return { ...current, translation: resolved };
        }
        if (key === "dataSourceMode") {
          return {
            ...current,
            dataSourceMode: value,
            onlineSourceEnabled: value !== "local",
          };
        }
        if (key === "onlineSourceEnabled") {
          return {
            ...current,
            onlineSourceEnabled: Boolean(value),
            dataSourceMode: value ? "auto" : "local",
          };
        }
        return { ...current, [key]: value };
      });
    },
    [setPreferences]
  );

  const updatePreferences = useCallback(
    (patch) => {
      setPreferences((prev) => {
        const current =
          prev && typeof prev === "object" ? prev : DEFAULT_PREFERENCES;
        return normalizePreferences({ ...current, ...patch }, DEFAULT_PREFERENCES);
      });
    },
    [setPreferences]
  );

  const resetPreferences = useCallback(() => {
    setPreferences(DEFAULT_PREFERENCES);
  }, [setPreferences]);

  return {
    preferences,
    hydrated,
    updatePreference,
    updatePreferences,
    resetPreferences,
  };
}
