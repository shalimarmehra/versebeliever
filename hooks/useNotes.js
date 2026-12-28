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

const EMPTY_NOTES = [];

function normalizeNotes(candidate, fallback) {
  if (!Array.isArray(candidate)) return fallback;
  return candidate.map((n) => {
    if (!n || typeof n !== "object") return n;
    const isGeneral = !n.bookId && !n.apiBookId;
    if (isGeneral) {
      return {
        ...n,
        pinned: Boolean(n.pinned),
      };
    }
    const book = resolveCanonicalBook(n.bookId || n.apiBookId);
    const txId =
      n.translationId ||
      resolveTranslationId(n.translation, { fallbackToDefault: true });
    return {
      ...n,
      bookId: book?.id || n.bookId,
      apiBookId: book?.apiId || n.apiBookId || null,
      canonicalId:
        n.canonicalId || makeCanonicalVerseId(n) || makeCanonicalVerseId(n.verseKey),
      translationId: txId,
      translation: n.translation || getTranslationMeta(txId)?.abbreviation || "WEB",
      pinned: Boolean(n.pinned),
    };
  });
}

export function useNotes() {
  const [notes, setNotes, { hydrated }] = useLocalStorageValue(
    STORAGE_KEYS.NOTES,
    EMPTY_NOTES,
    normalizeNotes
  );

  const { notesByVerse, notesByCanonical } = useMemo(() => {
    const byKey = new Map();
    const byCanon = new Map();
    for (const note of notes) {
      if (note.verseKey) {
        const existing = byKey.get(note.verseKey) || [];
        existing.push(note);
        byKey.set(note.verseKey, existing);
      }

      const canon =
        note.canonicalId ||
        makeCanonicalVerseId(note) ||
        makeCanonicalVerseId(note.verseKey);
      if (canon) {
        const canonList = byCanon.get(canon) || [];
        canonList.push(note);
        byCanon.set(canon, canonList);
      }
    }
    return { notesByVerse: byKey, notesByCanonical: byCanon };
  }, [notes]);

  const getNotesForVerse = useCallback(
    (verseKeyOrObj) => {
      if (!verseKeyOrObj) return EMPTY_NOTES;
      if (typeof verseKeyOrObj === "string") {
        const exact = notesByVerse.get(verseKeyOrObj);
        if (exact && exact.length > 0) return exact;
        const canon = makeCanonicalVerseId(verseKeyOrObj);
        return (canon && notesByCanonical.get(canon)) || EMPTY_NOTES;
      }
      const key = verseKeyOrObj.key || makeVerseKey(verseKeyOrObj);
      const exact = notesByVerse.get(key);
      if (exact && exact.length > 0) return exact;
      const canon = verseKeyOrObj.canonicalKey || makeCanonicalVerseId(verseKeyOrObj);
      return (canon && notesByCanonical.get(canon)) || EMPTY_NOTES;
    },
    [notesByCanonical, notesByVerse]
  );

  const hasNotesForVerse = useCallback(
    (verseKeyOrObj) => getNotesForVerse(verseKeyOrObj).length > 0,
    [getNotesForVerse]
  );

  const saveNote = useCallback(
    (verseObj, { id = null, title = "", content = "", tags = [], pinned = false }) => {
      const cleanContent = String(content || "").trim();
      if (!cleanContent) return null;

      const hasVerse = Boolean(verseObj?.bookId || verseObj?.apiBookId);
      const book = hasVerse
        ? resolveCanonicalBook(verseObj.bookId || verseObj.apiBookId)
        : null;
      const bookId = hasVerse ? book?.id || verseObj.bookId : "";
      const chapter = hasVerse ? Number(verseObj.chapter) || 1 : 0;
      const verse = hasVerse ? Number(verseObj.verse) || 1 : 0;
      const txId = hasVerse
        ? resolveTranslationId(verseObj.translationId || verseObj.translation, {
            fallbackToDefault: true,
          })
        : "WEB";
      const txAbbr = hasVerse
        ? verseObj.translation || getTranslationMeta(txId)?.abbreviation || "WEB"
        : "";
      const canonicalId = hasVerse ? `${bookId}:${chapter}:${verse}` : "";
      const now = new Date().toISOString();
      const verseKey = hasVerse
        ? verseObj.key || makeVerseKey({ translation: txId, bookId, chapter, verse })
        : `general:${Date.now()}`;

      let savedRecord = null;
      setNotes((prev) => {
        if (id) {
          return prev.map((n) => {
            if (n.id !== id) return n;
            savedRecord = stampSyncFields(
              {
                ...n,
                title: String(title || "").trim(),
                content: cleanContent,
                tags: Array.isArray(tags) ? tags : n.tags || [],
                pinned: Boolean(pinned),
                updatedAt: now,
              },
              n
            );
            return savedRecord;
          });
        }

        savedRecord = stampSyncFields({
          id: `note-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          verseKey,
          canonicalId,
          translationId: txId,
          translation: txAbbr,
          bookId,
          apiBookId: book?.apiId || verseObj?.apiBookId || null,
          bookName: hasVerse ? verseObj?.bookName || book?.name || bookId : "",
          bookOrder: hasVerse ? verseObj?.bookOrder || book?.order || 0 : 0,
          chapter,
          verse,
          verseText: hasVerse ? verseObj?.text || "" : "",
          reference: hasVerse
            ? verseObj?.reference ||
              formatVerseReference({ bookId, bookName: book?.name, chapter, verse })
            : "Personal Study Note",
          title: String(title || "").trim(),
          content: cleanContent,
          tags: Array.isArray(tags) ? tags : [],
          pinned: Boolean(pinned),
          createdAt: now,
          updatedAt: now,
        });
        return [savedRecord, ...prev];
      });

      return savedRecord;
    },
    [setNotes]
  );

  const togglePinned = useCallback(
    (noteId) => {
      setNotes((prev) =>
        prev.map((n) =>
          n.id === noteId
            ? stampSyncFields(
                {
                  ...n,
                  pinned: !n.pinned,
                  updatedAt: new Date().toISOString(),
                },
                n
              )
            : n
        )
      );
    },
    [setNotes]
  );

  const deleteNote = useCallback(
    (noteId) => {
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
    },
    [setNotes]
  );

  return {
    notes,
    hydrated,
    getNotesForVerse,
    hasNotesForVerse,
    saveNote,
    togglePinned,
    deleteNote,
  };
}
