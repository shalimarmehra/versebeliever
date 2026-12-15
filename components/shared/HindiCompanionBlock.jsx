"use client";

import { useEffect, useState } from "react";
import { getPassageFromDataset, loadPassage } from "@/lib/bible/bibleProvider";
import {
  DEFAULT_TRANSLATION_ID,
  HINDI_TRANSLATION_ID,
  resolveTranslationId,
} from "@/lib/bible/bibleTranslations";
import { formatVerseReference, resolveCanonicalBook } from "@/lib/bible/bibleReferences";
import { formatHindiVerseReference, getHindiBookName } from "@/data/hindiBookNames";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";

const COMPANION_PASSAGE_CACHE = new Map();

function buildCompanionSignature({ bookId, chapter, verse, endVerse, companionTxId }) {
  return `${companionTxId}:${bookId}:${chapter}:${verse || 1}:${endVerse || verse || 1}`;
}

function resolveSyncCompanion({
  isActive,
  sig,
  resolvedBookId,
  chNum,
  vNum,
  endNum,
  companionTxId,
  hydrated,
  isPrimaryHindi,
}) {
  if (!isActive) return null;
  if (COMPANION_PASSAGE_CACHE.has(sig)) {
    return COMPANION_PASSAGE_CACHE.get(sig);
  }
  const spec = {
    bookId: resolvedBookId,
    chapter: chNum,
    verse: vNum,
    ...(endNum && endNum > vNum ? { endVerse: endNum } : {}),
  };
  const hit = getPassageFromDataset(spec, companionTxId, {
    skipCustom: true,
    skipClientCache: !hydrated,
  });
  if (hit?.text) {
    return {
      status: "ok",
      text: hit.text,
      wordsOfJesus: Boolean(hit.verses?.[0]?.wordsOfJesus),
      translation: hit.translation || (isPrimaryHindi ? "WEB" : "IRV"),
    };
  }
  return null;
}

/**
 * Shared hook that resolves the bilingual companion passage (Hindi IRV for English, or English WEB for Hindi).
 * Uses bundled offline Hindi/WEB samples synchronously when available and caches remote lookups cleanly.
 */
export function useCompanionPassage({
  bookId,
  chapter,
  verse,
  endVerse,
  primaryTranslationId,
  enabled = true,
}) {
  const { preferences } = useReadingPreferences();
  const hydrated = useIsHydrated();
  const [asyncResult, setAsyncResult] = useState(null);

  const canonicalBook = resolveCanonicalBook(bookId);
  const resolvedBookId = canonicalBook?.id || "";
  const chNum = Number(chapter);
  const vNum = Number(verse) || 1;
  const endNum = endVerse ? Number(endVerse) : undefined;

  const resolvedPrimaryTx = resolveTranslationId(
    primaryTranslationId || preferences.translation,
    { fallbackToDefault: true }
  );
  const isPrimaryHindi = resolvedPrimaryTx === HINDI_TRANSLATION_ID;
  const companionTxId = isPrimaryHindi ? DEFAULT_TRANSLATION_ID : HINDI_TRANSLATION_ID;
  const isActive = Boolean(enabled && resolvedBookId && chNum >= 1);

  const sig = isActive
    ? buildCompanionSignature({
        bookId: resolvedBookId,
        chapter: chNum,
        verse: vNum,
        endVerse: endNum,
        companionTxId,
      })
    : "";

  const syncData = resolveSyncCompanion({
    isActive,
    sig,
    resolvedBookId,
    chNum,
    vNum,
    endNum,
    companionTxId,
    hydrated,
    isPrimaryHindi,
  });

  useEffect(() => {
    if (!isActive || !hydrated || syncData?.status === "ok") return undefined;

    let cancelled = false;
    const spec = {
      bookId: resolvedBookId,
      chapter: chNum,
      verse: vNum,
      ...(endNum && endNum > vNum ? { endVerse: endNum } : {}),
    };

    loadPassage(spec, {
      translation: companionTxId,
      sourceMode: preferences.dataSourceMode === "local" ? "local" : "auto",
    }).then((res) => {
      if (cancelled) return;
      if (res?.status === "ok" && res.text) {
        const entry = {
          status: "ok",
          text: res.text,
          wordsOfJesus: Boolean(res.verses?.[0]?.wordsOfJesus),
          translation: res.translation || (isPrimaryHindi ? "WEB" : "IRV"),
        };
        COMPANION_PASSAGE_CACHE.set(sig, entry);
        setAsyncResult({ sig, entry });
      } else {
        setAsyncResult({ sig, entry: { status: "unavailable" } });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    chNum,
    companionTxId,
    endNum,
    hydrated,
    isActive,
    isPrimaryHindi,
    preferences.dataSourceMode,
    resolvedBookId,
    sig,
    syncData?.status,
    vNum,
  ]);

  const entry = syncData || (asyncResult?.sig === sig ? asyncResult.entry : null);
  const hindiRef = resolvedBookId
    ? formatHindiVerseReference(resolvedBookId, chNum, vNum, endNum)
    : "";
  const englishRef = canonicalBook
    ? formatVerseReference({
        bookId: resolvedBookId,
        bookName: canonicalBook.name,
        chapter: chNum,
        verse: vNum,
        ...(endNum && endNum > vNum ? { endVerse: endNum } : {}),
      })
    : "";

  return {
    isPrimaryHindi,
    companionTxId,
    hindiRef,
    englishRef,
    hindiBook: resolvedBookId ? getHindiBookName(resolvedBookId) : { name: "" },
    text: entry?.status === "ok" ? entry.text : "",
    status: entry?.status || "idle",
    translationLabel: isPrimaryHindi ? "English · WEB" : "हिन्दी · IRV",
  };
}

/**
 * Compact inline Hindi (or English) book/reference badge for cards, history pills, and headers.
 */
export function HindiReferenceTag({
  bookId,
  chapter,
  verse,
  endVerse,
  prefix = "· ",
  className = "",
}) {
  const { preferences } = useReadingPreferences();
  if (preferences.showHindiEverywhere === false || !bookId) return null;

  const book = resolveCanonicalBook(bookId);
  if (!book) return null;

  const label = chapter
    ? formatHindiVerseReference(book.id, chapter, verse, endVerse)
    : getHindiBookName(book.id).name;

  if (!label) return null;

  return (
    <span
      lang="hi"
      className={`font-scripture-hindi text-[var(--vf-gold)] ${className}`}
    >
      {prefix}
      {label}
    </span>
  );
}

/**
 * Shared bilingual companion block shown beneath English verses across Bookmarks, Liked, Highlights,
 * Notes, Daily Verse, Memorize, Ten Commandments, and Verse Modals.
 */
export function HindiCompanionBlock({
  bookId,
  chapter,
  verse,
  endVerse,
  primaryTranslationId,
  showReference = true,
  compact = false,
  forceShow = false,
  className = "",
}) {
  const { preferences } = useReadingPreferences();
  const enabled = forceShow || preferences.showHindiEverywhere !== false;

  const companion = useCompanionPassage({
    bookId,
    chapter,
    verse,
    endVerse,
    primaryTranslationId,
    enabled,
  });

  if (!enabled || !bookId || !chapter) return null;
  if (companion.status !== "ok" || !companion.text) {
    if (!showReference || !companion.hindiRef) return null;
    return (
      <p
        lang="hi"
        className={`mt-1.5 font-scripture-hindi text-xs text-[var(--vf-muted)] ${className}`}
      >
        {companion.isPrimaryHindi ? companion.englishRef : companion.hindiRef}
      </p>
    );
  }

  return (
    <div
      className={`mt-2.5 border-l-2 border-[var(--vf-gold)]/45 pl-3 space-y-1 ${className}`}
    >
      {showReference && (
        <p
          lang={companion.isPrimaryHindi ? "en" : "hi"}
          className={`text-[11px] font-semibold tracking-wide text-[var(--vf-gold)] ${
            companion.isPrimaryHindi ? "uppercase" : "font-scripture-hindi"
          }`}
        >
          {companion.isPrimaryHindi ? companion.englishRef : companion.hindiRef} ·{" "}
          {companion.translationLabel}
        </p>
      )}
      <p
        lang={companion.isPrimaryHindi ? "en" : "hi"}
        className={`${
          companion.isPrimaryHindi
            ? "font-scripture-newsreader"
            : "font-scripture-hindi"
        } text-[var(--vf-text-soft)] leading-relaxed ${
          compact ? "text-xs sm:text-sm" : "text-sm sm:text-[15px]"
        }`}
      >
        &ldquo;{companion.text}&rdquo;
      </p>
    </div>
  );
}
