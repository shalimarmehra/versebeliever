"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";

function subscribeSystemDark(callback) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function getSystemDarkSnapshot() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function getServerDarkSnapshot() {
  return false;
}

export function useTheme() {
  const { preferences, updatePreference, hydrated } = useReadingPreferences();
  const safePreferences =
    preferences && typeof preferences === "object" ? preferences : {};
  const theme = safePreferences.theme || "light";

  const systemDark = useSyncExternalStore(
    subscribeSystemDark,
    getSystemDarkSnapshot,
    getServerDarkSnapshot
  );

  const resolvedTheme =
    theme === "system"
      ? systemDark
        ? "dark"
        : "light"
      : theme;

  const rawSeason = safePreferences.seasonalTheme || "auto";
  const resolvedSeason =
    rawSeason === "christmas"
      ? "christmas"
      : rawSeason === "standard"
      ? "standard"
      : hydrated && new Date().getMonth() === 11
      ? "christmas"
      : "standard";

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    root.dataset.season = resolvedSeason;
    if (resolvedTheme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [resolvedSeason, resolvedTheme]);

  const setTheme = useCallback(
    (nextTheme) => {
      updatePreference("theme", nextTheme);
    },
    [updatePreference]
  );

  const toggleTheme = useCallback(() => {
    const next = resolvedTheme === "dark" ? "light" : "dark";
    updatePreference("theme", next);
  }, [resolvedTheme, updatePreference]);

  const setSeason = useCallback(
    (nextSeason) => {
      updatePreference("seasonalTheme", nextSeason);
    },
    [updatePreference]
  );

  const toggleSeason = useCallback(() => {
    const next = resolvedSeason === "christmas" ? "standard" : "christmas";
    updatePreference("seasonalTheme", next);
  }, [resolvedSeason, updatePreference]);

  return {
    theme,
    resolvedTheme,
    setTheme,
    toggleTheme,
    seasonalTheme: rawSeason,
    resolvedSeason,
    setSeason,
    toggleSeason,
    hydrated,
  };
}
