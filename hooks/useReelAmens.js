"use client";

import { useCallback, useMemo } from "react";
import { STORAGE_KEYS } from "@/lib/storage/localStorage";
import { useLocalStorageValue } from "@/hooks/useLocalStorageValue";
import { makeCanonicalVerseId } from "@/lib/bible/bibleReferences";

const EMPTY_AMENS = {};

function normalizeAmens(candidate, fallback) {
  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
    return fallback;
  }
  const out = {};
  for (const [k, v] of Object.entries(candidate)) {
    const count = Number(v);
    if (k && Number.isFinite(count) && count > 0) {
      out[k] = count;
    }
  }
  return out;
}

function toCanonicalAmenKey(verseOrKey) {
  if (!verseOrKey) return "";
  if (typeof verseOrKey === "string") {
    return makeCanonicalVerseId(verseOrKey) || verseOrKey;
  }
  return (
    verseOrKey.canonicalId ||
    makeCanonicalVerseId(verseOrKey.key || verseOrKey.id || verseOrKey) ||
    ""
  );
}

export function useReelAmens() {
  const [amensMap, setAmensMap, { hydrated }] = useLocalStorageValue(
    STORAGE_KEYS.MOMENT_AMENS,
    EMPTY_AMENS,
    normalizeAmens
  );

  const hasAmened = useCallback(
    (verseOrKey) => {
      const key = toCanonicalAmenKey(verseOrKey);
      return key ? Boolean(amensMap[key]) : false;
    },
    [amensMap]
  );

  const getAmenCount = useCallback(
    (verseOrKey) => {
      const key = toCanonicalAmenKey(verseOrKey);
      return key ? Number(amensMap[key]) || 0 : 0;
    },
    [amensMap]
  );

  const addAmen = useCallback(
    (verseOrKey) => {
      const key = toCanonicalAmenKey(verseOrKey);
      if (!key) return 0;
      let nextVal = 1;
      setAmensMap((prev) => {
        const current = Number(prev[key]) || 0;
        nextVal = current + 1;
        return { ...prev, [key]: nextVal };
      });
      return nextVal;
    },
    [setAmensMap]
  );

  const totalAmenCount = useMemo(
    () => Object.values(amensMap).reduce((sum, n) => sum + (Number(n) || 0), 0),
    [amensMap]
  );

  return {
    amensMap,
    totalAmenCount,
    hydrated,
    hasAmened,
    getAmenCount,
    addAmen,
  };
}
