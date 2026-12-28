"use client";

import { useCallback, useMemo } from "react";
import { STORAGE_KEYS } from "@/lib/storage/localStorage";
import { useLocalStorageValue } from "@/hooks/useLocalStorageValue";
import { getLocalDateStamp } from "@/lib/utils/verseKey";
import { resolveCanonicalBook } from "@/lib/bible/bibleReferences";
import {
  DEFAULT_TRANSLATION_ID,
  getTranslationMeta,
  resolveTranslationId,
} from "@/lib/bible/bibleTranslations";

export const DEFAULT_PROGRESS = {
  lastRead: {
    translationId: DEFAULT_TRANSLATION_ID,
    translation: "WEB",
    bookId: "john",
    apiBookId: "JHN",
    bookName: "John",
    chapter: 1,
    verse: 1,
    updatedAt: null,
  },
  history: [],
  completedChapters: [],
  readingDays: [],
};

const DEFAULT_FAVORITE_BOOKS = ["psalms", "john", "philippians", "romans"];

function normalizeProgress(candidate, fallback) {
  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
    return fallback;
  }
  const merged = { ...fallback, ...candidate };
  if (merged.lastRead) {
    const book = resolveCanonicalBook(merged.lastRead.bookId || merged.lastRead.apiBookId);
    const txId =
      merged.lastRead.translationId ||
      resolveTranslationId(merged.lastRead.translation, { fallbackToDefault: true });
    merged.lastRead = {
      ...merged.lastRead,
      bookId: book?.id || merged.lastRead.bookId,
      apiBookId: book?.apiId || merged.lastRead.apiBookId || "JHN",
      translationId: txId,
      translation:
        merged.lastRead.translation ||
        getTranslationMeta(txId)?.abbreviation ||
        "WEB",
    };
  }
  return merged;
}

const normalizeFavBooks = (candidate, fallback) =>
  Array.isArray(candidate) ? candidate : fallback;

function computeStreak(readingDays) {
  if (!Array.isArray(readingDays) || readingDays.length === 0) return 0;
  const daySet = new Set(readingDays);
  const today = new Date();
  const todayStamp = getLocalDateStamp(today);

  const cursor = new Date(today);
  if (!daySet.has(todayStamp)) {
    cursor.setDate(cursor.getDate() - 1);
    if (!daySet.has(getLocalDateStamp(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (daySet.has(getLocalDateStamp(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function useReadingProgress() {
  const [progress, setProgress, { hydrated }] = useLocalStorageValue(
    STORAGE_KEYS.PROGRESS,
    DEFAULT_PROGRESS,
    normalizeProgress
  );
  const [favoriteBooks, setFavoriteBooks] = useLocalStorageValue(
    STORAGE_KEYS.FAVORITE_BOOKS,
    DEFAULT_FAVORITE_BOOKS,
    normalizeFavBooks
  );

  const recordReadingPosition = useCallback(
    ({ translation = DEFAULT_TRANSLATION_ID, translationId, bookId, bookName, chapter, verse = 1 }) => {
      if (!bookId || !chapter) return;
      const book = resolveCanonicalBook(bookId);
      const resolvedBookId = book?.id || bookId;
      const resolvedBookName = bookName || book?.name || resolvedBookId;
      const apiBookId = book?.apiId || null;
      const resolvedTxId =
        translationId ||
        resolveTranslationId(translation, { fallbackToDefault: true });
      const txAbbr =
        getTranslationMeta(resolvedTxId)?.abbreviation ||
        translation ||
        "WEB";
      const now = new Date().toISOString();
      const todayStamp = getLocalDateStamp();

      setProgress((prev) => {
        const chapterKey = `${resolvedBookId}:${chapter}`;
        const existingHistory = Array.isArray(prev.history) ? prev.history : [];
        const filteredHistory = existingHistory.filter(
          (item) => !(item.bookId === resolvedBookId && item.chapter === Number(chapter))
        );

        const nextHistory = [
          {
            translationId: resolvedTxId,
            translation: txAbbr,
            bookId: resolvedBookId,
            apiBookId,
            bookName: resolvedBookName,
            chapter: Number(chapter),
            verse: Number(verse) || 1,
            reference: `${resolvedBookName} ${chapter}${verse > 1 ? `:${verse}` : ""}`,
            visitedAt: now,
          },
          ...filteredHistory,
        ].slice(0, 60);

        const daysSet = new Set(Array.isArray(prev.readingDays) ? prev.readingDays : []);
        daysSet.add(todayStamp);

        return {
          ...prev,
          lastRead: {
            translationId: resolvedTxId,
            translation: txAbbr,
            bookId: resolvedBookId,
            apiBookId,
            bookName: resolvedBookName,
            chapter: Number(chapter),
            verse: Number(verse) || 1,
            updatedAt: now,
          },
          history: nextHistory,
          readingDays: Array.from(daysSet).sort(),
          lastVisitedChapterKey: chapterKey,
        };
      });
    },
    [setProgress]
  );

  const markChapterCompleted = useCallback(
    (bookId, chapter, completed = true) => {
      if (!bookId || !chapter) return;
      const resolvedId = resolveCanonicalBook(bookId)?.id || bookId;
      const key = `${resolvedId}:${Number(chapter)}`;
      const todayStamp = getLocalDateStamp();

      setProgress((prev) => {
        const current = new Set(
          Array.isArray(prev.completedChapters) ? prev.completedChapters : []
        );
        if (completed) current.add(key);
        else current.delete(key);

        const daysSet = new Set(Array.isArray(prev.readingDays) ? prev.readingDays : []);
        if (completed) daysSet.add(todayStamp);

        return {
          ...prev,
          completedChapters: Array.from(current),
          readingDays: Array.from(daysSet).sort(),
        };
      });
    },
    [setProgress]
  );

  const isChapterCompleted = useCallback(
    (bookId, chapter) => {
      const resolvedId = resolveCanonicalBook(bookId)?.id || bookId;
      return (
        Array.isArray(progress.completedChapters) &&
        progress.completedChapters.includes(`${resolvedId}:${Number(chapter)}`)
      );
    },
    [progress.completedChapters]
  );

  const toggleFavoriteBook = useCallback(
    (bookId) => {
      const resolvedId = resolveCanonicalBook(bookId)?.id || bookId;
      setFavoriteBooks((prev) =>
        prev.includes(resolvedId)
          ? prev.filter((id) => id !== resolvedId)
          : [resolvedId, ...prev]
      );
    },
    [setFavoriteBooks]
  );

  const clearHistory = useCallback(() => {
    setProgress((prev) => ({ ...prev, history: [] }));
  }, [setProgress]);

  const removeHistoryItem = useCallback(
    (bookId, chapter) => {
      if (!bookId || !chapter) return;
      const resolvedId = resolveCanonicalBook(bookId)?.id || bookId;
      setProgress((prev) => ({
        ...prev,
        history: (prev.history || []).filter(
          (item) => !(item.bookId === resolvedId && Number(item.chapter) === Number(chapter))
        ),
      }));
    },
    [setProgress]
  );

  const streak = useMemo(() => computeStreak(progress.readingDays), [progress.readingDays]);

  return {
    progress,
    lastRead: progress.lastRead,
    history: progress.history || [],
    completedChapters: progress.completedChapters || [],
    readingDays: progress.readingDays || [],
    streak,
    favoriteBooks,
    hydrated,
    recordReadingPosition,
    markChapterCompleted,
    isChapterCompleted,
    toggleFavoriteBook,
    removeHistoryItem,
    clearHistory,
  };
}
