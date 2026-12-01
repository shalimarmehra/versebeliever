"use client";

import { useCallback, useMemo } from "react";
import { STORAGE_KEYS } from "@/lib/storage/localStorage";
import { useLocalStorageValue } from "@/hooks/useLocalStorageValue";
import {
  formatVerseReference,
  makeCanonicalVerseId,
  makeVerseKey,
  resolveCanonicalBook,
} from "@/lib/bible/bibleReferences";
import {
  getTranslationMeta,
  resolveTranslationId,
} from "@/lib/bible/bibleTranslations";
import { stampSyncFields } from "@/lib/storage/syncArchitecture";

export const HIGHLIGHT_COLORS = [
  { id: "sage", label: "Sage", swatch: "#849581", className: "hl-sage" },
  { id: "gold", label: "Gold", swatch: "#B59A69", className: "hl-gold" },
  { id: "rose", label: "Rose", swatch: "#C78D8D", className: "hl-rose" },
  { id: "blue", label: "Blue", swatch: "#7492AD", className: "hl-blue" },
  { id: "lavender", label: "Lavender", swatch: "#9B8AB2", className: "hl-lavender" },
];

const EMPTY_HIGHLIGHTS = {};

function normalizeHighlights(candidate, fallback) {
  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
    return fallback;
  }
  const normalized = {};
  for (const [k, item] of Object.entries(candidate)) {
    if (!item || typeof item !== "object") continue;
    const book = resolveCanonicalBook(item.bookId || item.apiBookId);
    const txId =
      item.translationId ||
      resolveTranslationId(item.translation, { fallbackToDefault: true });
    normalized[k] = {
      ...item,
      bookId: book?.id || item.bookId,
      apiBookId: book?.apiId || item.apiBookId || null,
      canonicalId: item.canonicalId || makeCanonicalVerseId(item) || makeCanonicalVerseId(k),
      translationId: txId,
      translation: item.translation || getTranslationMeta(txId)?.abbreviation || "WEB",
    };
  }
  return normalized;
}

export function useHighlights() {
  const [highlights, setHighlights, { hydrated }] = useLocalStorageValue(
    STORAGE_KEYS.HIGHLIGHTS,
    EMPTY_HIGHLIGHTS,
    normalizeHighlights
  );

  const canonicalHighlightMap = useMemo(() => {
    const map = new Map();
    for (const item of Object.values(highlights)) {
      const canon = item.canonicalId || makeCanonicalVerseId(item);
      if (canon && !map.has(canon)) {
        map.set(canon, item);
      }
    }
    return map;
  }, [highlights]);

  const getHighlight = useCallback(
    (verseKeyOrObj) => {
      if (!verseKeyOrObj) return null;
      if (typeof verseKeyOrObj === "string") {
        if (highlights[verseKeyOrObj]) return highlights[verseKeyOrObj];
        const canon = makeCanonicalVerseId(verseKeyOrObj);
        return (canon && canonicalHighlightMap.get(canon)) || null;
      }
      const key = verseKeyOrObj.key || makeVerseKey(verseKeyOrObj);
      if (highlights[key]) return highlights[key];
      const canon = verseKeyOrObj.canonicalKey || makeCanonicalVerseId(verseKeyOrObj);
      return (canon && canonicalHighlightMap.get(canon)) || null;
    },
    [canonicalHighlightMap, highlights]
  );

  const setHighlight = useCallback(
    (verseObj, colorId = "gold") => {
      const book = resolveCanonicalBook(verseObj.bookId || verseObj.apiBookId);
      const bookId = book?.id || verseObj.bookId;
      const chapter = Number(verseObj.chapter);
      const verse = Number(verseObj.verse);
      const txId = resolveTranslationId(verseObj.translationId || verseObj.translation, {
        fallbackToDefault: true,
      });
      const txAbbr =
        verseObj.translation ||
        getTranslationMeta(txId)?.abbreviation ||
        "WEB";
      const canonicalId = `${bookId}:${chapter}:${verse}`;
      const existing = canonicalHighlightMap.get(canonicalId);
      const verseKey = existing?.verseKey || verseObj.key || makeVerseKey({ translation: txId, bookId, chapter, verse });
      const now = new Date().toISOString();

      setHighlights((prev) => ({
        ...prev,
        [verseKey]: stampSyncFields({
          verseKey,
          canonicalId,
          translationId: txId,
          translation: txAbbr,
          bookId,
          apiBookId: book?.apiId || verseObj.apiBookId || null,
          bookName: verseObj.bookName || book?.name || bookId,
          bookOrder: verseObj.bookOrder || book?.order || 0,
          chapter,
          verse,
          text: verseObj.text || "",
          reference:
            verseObj.reference ||
            formatVerseReference({ bookId, bookName: book?.name, chapter, verse }),
          color: colorId,
          updatedAt: now,
        }, existing),
      }));
    },
    [canonicalHighlightMap, setHighlights]
  );

  const removeHighlight = useCallback(
    (verseKeyOrObj) => {
      const target = getHighlight(verseKeyOrObj);
      const targetCanon =
        target?.canonicalId || makeCanonicalVerseId(verseKeyOrObj);

      setHighlights((prev) => {
        const next = { ...prev };
        let changed = false;
        for (const [k, item] of Object.entries(next)) {
          const itemCanon = item.canonicalId || makeCanonicalVerseId(item) || makeCanonicalVerseId(k);
          if (
            (typeof verseKeyOrObj === "string" && k === verseKeyOrObj) ||
            (target && k === target.verseKey) ||
            (targetCanon && itemCanon === targetCanon)
          ) {
            delete next[k];
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    },
    [getHighlight, setHighlights]
  );

  const highlightsList = useMemo(
    () =>
      Object.values(highlights).sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      ),
    [highlights]
  );

  return {
    highlights,
    highlightsList,
    hydrated,
    getHighlight,
    setHighlight,
    removeHighlight,
  };
}
