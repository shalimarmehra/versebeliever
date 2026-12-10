"use client";

import { useCallback, useMemo } from "react";
import { STORAGE_KEYS } from "@/lib/storage/localStorage";
import { useLocalStorageValue } from "@/hooks/useLocalStorageValue";
import {
  formatVerseReference,
  makeCanonicalVerseId,
  parseAnyVerseKey,
  resolveCanonicalBook,
} from "@/lib/bible/bibleReferences";
import { getTranslationMeta, resolveTranslationId } from "@/lib/bible/bibleTranslations";
import { stampSyncFields } from "@/lib/storage/syncArchitecture";

const EMPTY_LIKES = [];

function resolveCanonicalKeyFromInput(verseOrKey) {
  if (!verseOrKey) return "";
  if (typeof verseOrKey === "string") {
    const parsed = parseAnyVerseKey(verseOrKey);
    if (parsed?.canonicalId) return parsed.canonicalId;
    return makeCanonicalVerseId(verseOrKey) || verseOrKey;
  }
  return (
    verseOrKey.canonicalId ||
    makeCanonicalVerseId(verseOrKey.key || verseOrKey.id || verseOrKey) ||
    ""
  );
}

function normalizeLikedMoment(item) {
  if (!item || typeof item !== "object") return null;
  const book = resolveCanonicalBook(item.bookId || item.apiBookId);
  const parsed = parseAnyVerseKey(item.canonicalId || item.id);
  const canonicalBook = book || parsed?.book;
  const chapter = Number(item.chapter || parsed?.chapter);
  const verse = Number(item.verse || parsed?.verse);
  if (!canonicalBook || Number.isNaN(chapter) || Number.isNaN(verse)) return null;

  const canonicalId = `${canonicalBook.id}:${chapter}:${verse}`;
  const txId = resolveTranslationId(item.translationId || item.translation, {
    fallbackToDefault: true,
  });

  return {
    ...item,
    id: item.id || canonicalId,
    canonicalId,
    bookId: canonicalBook.id,
    apiBookId: canonicalBook.apiId,
    bookName: item.bookName || canonicalBook.name,
    bookOrder: item.bookOrder || canonicalBook.order,
    chapter,
    verse,
    translationId: txId,
    translation: item.translation || getTranslationMeta(txId)?.abbreviation || "WEB",
    reference: item.reference || formatVerseReference(canonicalBook.name, chapter, verse),
  };
}

function normalizeLikedMoments(candidate, fallback) {
  if (!Array.isArray(candidate)) return fallback;
  return candidate.map(normalizeLikedMoment).filter(Boolean);
}

function buildLikedMomentRecord(verse) {
  const book = resolveCanonicalBook(verse.bookId || verse.apiBookId);
  const bookName = verse.bookName || book?.name || "Scripture";
  const canonicalId =
    verse.canonicalId ||
    makeCanonicalVerseId(verse.key || verse.id || verse) ||
    `${verse.bookId}:${verse.chapter}:${verse.verse}`;
  const txId = resolveTranslationId(verse.translationId || verse.translation, {
    fallbackToDefault: true,
  });
  const txAbbr = verse.translation || getTranslationMeta(txId)?.abbreviation || "WEB";
  const nowIso = new Date().toISOString();

  return stampSyncFields({
    id: canonicalId,
    canonicalId,
    key: verse.key || `${txId}:${book?.id || verse.bookId}:${verse.chapter}:${verse.verse}`,
    bookId: book?.id || verse.bookId,
    apiBookId: book?.apiId || verse.apiId || verse.apiBookId,
    bookName,
    bookOrder: book?.order || verse.bookOrder || 0,
    chapter: Number(verse.chapter),
    verse: Number(verse.verse),
    reference:
      verse.reference || formatVerseReference(bookName, verse.chapter, verse.verse),
    text: verse.text || "",
    translationId: txId,
    translation: txAbbr,
    wordsOfJesus: Boolean(verse.wordsOfJesus),
    likedAt: nowIso,
    updatedAt: nowIso,
  });
}

export function useMomentLikes() {
  const [likedMoments, setLikedMoments, { hydrated }] = useLocalStorageValue(
    STORAGE_KEYS.MOMENT_LIKES,
    EMPTY_LIKES,
    normalizeLikedMoments
  );

  const likedCanonicalSet = useMemo(() => {
    const set = new Set();
    for (const item of likedMoments) {
      if (item?.canonicalId) set.add(item.canonicalId);
      if (item?.id) set.add(item.id);
    }
    return set;
  }, [likedMoments]);

  const isLiked = useCallback(
    (verseOrKey) => {
      const canon = resolveCanonicalKeyFromInput(verseOrKey);
      return Boolean(canon && likedCanonicalSet.has(canon));
    },
    [likedCanonicalSet]
  );

  const likeMoment = useCallback(
    (verse) => {
      if (!verse) return { liked: false, alreadyLiked: false, item: null };
      const record = buildLikedMomentRecord(verse);
      let alreadyLiked = false;

      setLikedMoments((prev) => {
        if (prev.some((item) => item.canonicalId === record.canonicalId)) {
          alreadyLiked = true;
          return prev;
        }
        return [record, ...prev];
      });

      return { liked: true, alreadyLiked, item: record };
    },
    [setLikedMoments]
  );

  const toggleLike = useCallback(
    (verse) => {
      if (!verse) return { liked: false, item: null };
      const record = buildLikedMomentRecord(verse);
      let nowLiked = false;

      setLikedMoments((prev) => {
        const exists = prev.some((item) => item.canonicalId === record.canonicalId);
        if (exists) {
          nowLiked = false;
          return prev.filter((item) => item.canonicalId !== record.canonicalId);
        }
        nowLiked = true;
        return [record, ...prev];
      });

      return { liked: nowLiked, item: nowLiked ? record : null };
    },
    [setLikedMoments]
  );

  const removeLike = useCallback(
    (verseOrKey) => {
      const canon = resolveCanonicalKeyFromInput(verseOrKey);
      if (!canon) return;
      setLikedMoments((prev) => prev.filter((item) => item.canonicalId !== canon));
    },
    [setLikedMoments]
  );

  return {
    likedMoments,
    likedCount: likedMoments.length,
    hydrated,
    isLiked,
    likeMoment,
    toggleLike,
    removeLike,
  };
}
