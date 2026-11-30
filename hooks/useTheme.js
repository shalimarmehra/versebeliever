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
  const systemDark = useSyncExternalStore(
    subscribeSystemDark,
    getSystemDarkSnapshot,
    getServerDarkSnapshot
  );

  const resolvedTheme =
    preferences.theme === "system"
      ? systemDark
        ? "dark"
        : "light"
      : preferences.theme;

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    if (resolvedTheme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [resolvedTheme]);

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

  return {
    theme: preferences.theme,
    resolvedTheme,
    setTheme,
    toggleTheme,
    hydrated,
  };
}
