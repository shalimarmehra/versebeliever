"use client";

import { useCallback, useMemo } from "react";
import { STORAGE_KEYS } from "@/lib/storage/localStorage";
import { useLocalStorageValue } from "@/hooks/useLocalStorageValue";
import {
  formatVerseReference,
  makeCanonicalVerseId,
  makeVerseKey,
  parseAnyVerseKey,
  resolveCanonicalBook,
} from "@/lib/bible/bibleReferences";
import {
  DEFAULT_TRANSLATION_ID,
  getTranslationMeta,
  resolveTranslationId,
} from "@/lib/bible/bibleTranslations";
import { stampSyncFields } from "@/lib/storage/syncArchitecture";

export const DEFAULT_COLLECTIONS = [
  { id: "favorites", name: "Favorites", description: "Cherished verses you return to often", isDefault: true },
  { id: "comfort", name: "Comfort", description: "Peace and refuge in quiet or heavy seasons", isDefault: true },
  { id: "faith", name: "Faith", description: "Promises that steady trust and endurance", isDefault: true },
  { id: "prayer", name: "Prayer", description: "Words to guide daily conversation with God", isDefault: true },
  { id: "gratitude", name: "Gratitude", description: "Psalms and passages of thanksgiving", isDefault: true },
  { id: "personal", name: "Personal", description: "Passages marked for personal reflection", isDefault: true },
];

const EMPTY_BOOKMARKS = [];

function normalizeBookmarkItem(item) {
  if (!item || typeof item !== "object") return null;
  const book = resolveCanonicalBook(item.bookId || item.apiBookId);
  const parsed = parseAnyVerseKey(item.id);
  const canonicalBook = book || parsed?.book;
  const chapter = Number(item.chapter || parsed?.chapter);
  const verse = Number(item.verse || parsed?.verse);
  if (!canonicalBook || Number.isNaN(chapter) || Number.isNaN(verse)) return item;

  const canonicalId = `${canonicalBook.id}:${chapter}:${verse}`;
  const txId =
    item.translationId ||
    resolveTranslationId(item.translation, { fallbackToDefault: true });

  return {
    ...item,
    bookId: canonicalBook.id,
    apiBookId: canonicalBook.apiId,
    bookName: item.bookName || canonicalBook.name,
    bookOrder: item.bookOrder || canonicalBook.order,
    chapter,
    verse,
    endVerse: item.endVerse ? Number(item.endVerse) : null,
    canonicalId,
    translationId: txId,
    translation: item.translation || getTranslationMeta(txId)?.abbreviation || "WEB",
  };
}

function normalizeBookmarks(candidate, fallback) {
  if (!Array.isArray(candidate)) return fallback;
  return candidate.map(normalizeBookmarkItem).filter(Boolean);
}

function normalizeCollections(candidate, fallback) {
  if (!Array.isArray(candidate) || candidate.length === 0) return fallback;
  const existingIds = new Set(candidate.map((c) => c.id));
  return [
    ...DEFAULT_COLLECTIONS.filter((d) => !existingIds.has(d.id)),
    ...candidate,
  ];
}

export function useBookmarks() {
  const [bookmarks, setBookmarks, { hydrated }] = useLocalStorageValue(
    STORAGE_KEYS.BOOKMARKS,
    EMPTY_BOOKMARKS,
    normalizeBookmarks
  );
  const [collections, setCollections] = useLocalStorageValue(
    STORAGE_KEYS.COLLECTIONS,
    DEFAULT_COLLECTIONS,
    normalizeCollections
  );

  const { bookmarkById, bookmarkByCanonical } = useMemo(() => {
    const byId = new Map();
    const byCanonical = new Map();
    for (const item of bookmarks) {
      byId.set(item.id, item);
      const canon = item.canonicalId || makeCanonicalVerseId(item.id);
      if (canon && !byCanonical.has(canon)) {
        byCanonical.set(canon, item);
      }
    }
    return { bookmarkById: byId, bookmarkByCanonical: byCanonical };
  }, [bookmarks]);

  const resolveLookup = useCallback(
    (verseKeyOrObj) => {
      if (!verseKeyOrObj) return null;
      if (typeof verseKeyOrObj === "string") {
        if (bookmarkById.has(verseKeyOrObj)) return bookmarkById.get(verseKeyOrObj);
        const canon = makeCanonicalVerseId(verseKeyOrObj);
        return (canon && bookmarkByCanonical.get(canon)) || null;
      }
      const key = verseKeyOrObj.key || makeVerseKey(verseKeyOrObj);
      if (bookmarkById.has(key)) return bookmarkById.get(key);
      const canon = verseKeyOrObj.canonicalKey || makeCanonicalVerseId(verseKeyOrObj);
      return (canon && bookmarkByCanonical.get(canon)) || null;
    },
    [bookmarkByCanonical, bookmarkById]
  );

  const isBookmarked = useCallback(
    (verseKeyOrObj) => Boolean(resolveLookup(verseKeyOrObj)),
    [resolveLookup]
  );

  const getBookmark = useCallback(
    (verseKeyOrObj) => resolveLookup(verseKeyOrObj),
    [resolveLookup]
  );

  const addBookmark = useCallback(
    (verseObj, options = {}) => {
      const book = resolveCanonicalBook(verseObj.bookId || verseObj.apiBookId);
      const bookId = book?.id || verseObj.bookId;
      const apiBookId = book?.apiId || verseObj.apiBookId || null;
      const chapter = Number(verseObj.chapter);
      const verse = Number(verseObj.verse);
      const txId = resolveTranslationId(verseObj.translationId || verseObj.translation, {
        fallbackToDefault: true,
      });
      const txAbbr =
        verseObj.translation ||
        getTranslationMeta(txId)?.abbreviation ||
        DEFAULT_TRANSLATION_ID;
      const canonicalId = `${bookId}:${chapter}:${verse}`;
      const existing = bookmarkById.get(verseObj.key) || bookmarkByCanonical.get(canonicalId);
      const id = existing?.id || verseObj.key || makeVerseKey({ translation: txId, bookId, chapter, verse });
      const now = new Date().toISOString();

      const record = stampSyncFields({
        id,
        canonicalId,
        translationId: txId,
        translation: txAbbr,
        bookId,
        apiBookId,
        bookName: verseObj.bookName || book?.name || bookId,
        bookOrder: verseObj.bookOrder || book?.order || 0,
        chapter,
        verse,
        endVerse: verseObj.endVerse ? Number(verseObj.endVerse) : null,
        text: verseObj.text,
        reference:
          verseObj.reference ||
          formatVerseReference({ bookId, bookName: book?.name, chapter, verse }),
        collectionId: options.collectionId || existing?.collectionId || "favorites",
        labels: Array.isArray(options.labels)
          ? options.labels
          : Array.isArray(existing?.labels)
          ? existing.labels
          : [],
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      }, existing);

      setBookmarks((prev) => [
        record,
        ...prev.filter((item) => item.id !== id && item.canonicalId !== canonicalId),
      ]);
      return record;
    },
    [bookmarkByCanonical, bookmarkById, setBookmarks]
  );

  const removeBookmark = useCallback(
    (verseKeyOrObj) => {
      const target = resolveLookup(verseKeyOrObj);
      const canon =
        target?.canonicalId ||
        (typeof verseKeyOrObj === "string"
          ? makeCanonicalVerseId(verseKeyOrObj)
          : makeCanonicalVerseId(verseKeyOrObj));
      setBookmarks((prev) =>
        prev.filter((item) => {
          if (typeof verseKeyOrObj === "string" && item.id === verseKeyOrObj) return false;
          if (target && item.id === target.id) return false;
          if (canon && (item.canonicalId || makeCanonicalVerseId(item.id)) === canon) return false;
          return true;
        })
      );
    },
    [resolveLookup, setBookmarks]
  );

  const toggleBookmark = useCallback(
    (verseObj, options = {}) => {
      const existing = resolveLookup(verseObj);
      if (existing) {
        removeBookmark(existing.id);
        return false;
      }
      addBookmark(verseObj, options);
      return true;
    },
    [addBookmark, removeBookmark, resolveLookup]
  );

  const updateBookmark = useCallback(
    (verseKeyOrObj, patch) => {
      const target = resolveLookup(verseKeyOrObj);
      const targetId = target?.id || verseKeyOrObj;
      setBookmarks((prev) =>
        prev.map((item) =>
          item.id === targetId
            ? { ...item, ...patch, updatedAt: new Date().toISOString() }
            : item
        )
      );
    },
    [resolveLookup, setBookmarks]
  );

  const createCollection = useCallback(
    (name, description = "") => {
      const cleanName = String(name || "").trim();
      if (!cleanName) return null;
      const slug = cleanName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      const id = `${slug || "collection"}-${Date.now().toString(36)}`;
      const nextCol = {
        id,
        name: cleanName,
        description: String(description || "").trim(),
        isDefault: false,
        createdAt: new Date().toISOString(),
      };
      setCollections((prev) => [...prev, nextCol]);
      return nextCol;
    },
    [setCollections]
  );

  const deleteCollection = useCallback(
    (collectionId) => {
      if (DEFAULT_COLLECTIONS.some((d) => d.id === collectionId)) return false;
      setCollections((prev) => prev.filter((c) => c.id !== collectionId));
      setBookmarks((prev) =>
        prev.map((b) =>
          b.collectionId === collectionId
            ? { ...b, collectionId: "personal", updatedAt: new Date().toISOString() }
            : b
        )
      );
      return true;
    },
    [setBookmarks, setCollections]
  );

  return {
    bookmarks,
    collections,
    hydrated,
    isBookmarked,
    getBookmark,
    addBookmark,
    removeBookmark,
    toggleBookmark,
    updateBookmark,
    createCollection,
    deleteCollection,
  };
}
