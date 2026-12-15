"use client";

import { useCallback, useMemo } from "react";
import { STORAGE_KEYS } from "@/lib/storage/localStorage";
import { useLocalStorageValue } from "@/hooks/useLocalStorageValue";
import {
  getCompetitionStarterVerses,
  getLaunchpadWords,
  makeFirstLetterCue,
} from "@/data/competitionVerses";
import { formatHindiVerseReference, getHindiBookName } from "@/data/hindiBookNames";
import { SAMPLE_HINDI_CHAPTERS } from "@/data/sampleHindiData";
import { BIBLE_BOOK_MAP } from "@/data/bibleBooks";
import { formatVerseReference } from "@/lib/utils/verseKey";
import { stampSyncFields } from "@/lib/storage/syncArchitecture";

const STARTER_VERSES = getCompetitionStarterVerses();

function getTodayLocalKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export const DEFAULT_COMPETITION_STATE = {
  customVerses: [],
  inSheetIds: STARTER_VERSES.map((v) => v.id),
  masteredIds: [],
  weakIds: [],
  drillsCompleted: 0,
  cleanRecalls: 0,
  currentCleanStreak: 0,
  bestCleanStreak: 0,
  dailyPractice: { date: "", count: 0 },
  mockRoundsPlayed: 0,
  mockWins: 0,
  coordinatorTranslation: "WEB",
  competitorName: "",
};

function normalizeCustomVerse(raw) {
  if (!raw || typeof raw !== "object" || !raw.text) return null;
  const book = raw.bookId ? BIBLE_BOOK_MAP[raw.bookId] : null;
  const bookName = raw.bookName || book?.name || "Scripture";
  const chapter = Number(raw.chapter) || 1;
  const verse = Number(raw.verse) || 1;
  const reference =
    raw.reference ||
    formatVerseReference({
      bookId: raw.bookId || "custom",
      bookName,
      chapter,
      verse,
    });
  const hindiBook = raw.bookId ? getHindiBookName(raw.bookId) : { name: "" };
  const hindiReference =
    raw.hindiReference ||
    (raw.bookId ? formatHindiVerseReference(raw.bookId, chapter, verse) : "");

  return {
    id: raw.id || `custom:${Date.now().toString(36)}`,
    canonicalId: raw.bookId ? `${raw.bookId}:${chapter}:${verse}` : raw.id,
    bookId: raw.bookId || "custom",
    bookName,
    hindiBookName: raw.hindiBookName || hindiBook.name || "",
    chapter,
    verse,
    reference,
    hindiReference,
    bucket: raw.bucket || "jesus",
    tier: raw.tier === "iconic" ? "iconic" : "safe",
    watchOut: raw.watchOut || "",
    translation: raw.translation || "WEB",
    text: String(raw.text).trim(),
    hindiText: String(raw.hindiText || "").trim(),
    wordsOfJesus: Boolean(raw.wordsOfJesus),
    launchpad: getLaunchpadWords(raw.text, 4),
    firstLetterCue: makeFirstLetterCue(raw.text),
    hindiLaunchpad: getLaunchpadWords(raw.hindiText || "", 4),
    hindiFirstLetterCue: makeFirstLetterCue(raw.hindiText || ""),
    isCustom: true,
    updatedAt: raw.updatedAt || null,
  };
}

function normalizeCompetitionState(candidate, fallback) {
  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
    return fallback;
  }
  const customVerses = Array.isArray(candidate.customVerses)
    ? candidate.customVerses.map(normalizeCustomVerse).filter(Boolean)
    : [];
  const dp =
    candidate.dailyPractice && typeof candidate.dailyPractice === "object"
      ? {
          date: String(candidate.dailyPractice.date || ""),
          count: Number(candidate.dailyPractice.count) || 0,
        }
      : { date: "", count: 0 };
  return {
    customVerses,
    inSheetIds: Array.isArray(candidate.inSheetIds)
      ? candidate.inSheetIds
      : fallback.inSheetIds,
    masteredIds: Array.isArray(candidate.masteredIds) ? candidate.masteredIds : [],
    weakIds: Array.isArray(candidate.weakIds) ? candidate.weakIds : [],
    drillsCompleted: Number(candidate.drillsCompleted) || 0,
    cleanRecalls: Number(candidate.cleanRecalls) || 0,
    currentCleanStreak: Number(candidate.currentCleanStreak) || 0,
    bestCleanStreak: Number(candidate.bestCleanStreak) || 0,
    dailyPractice: dp,
    mockRoundsPlayed: Number(candidate.mockRoundsPlayed) || 0,
    mockWins: Number(candidate.mockWins) || 0,
    coordinatorTranslation: candidate.coordinatorTranslation || "WEB",
    competitorName: typeof candidate.competitorName === "string" ? candidate.competitorName : "",
  };
}

export function useCompetitionPrep() {
  const [state, setState, { hydrated }] = useLocalStorageValue(
    STORAGE_KEYS.COMPETITION,
    DEFAULT_COMPETITION_STATE,
    normalizeCompetitionState
  );

  const allVerses = useMemo(() => {
    return [...state.customVerses, ...STARTER_VERSES];
  }, [state.customVerses]);

  const sheetSet = useMemo(() => new Set(state.inSheetIds), [state.inSheetIds]);
  const masteredSet = useMemo(() => new Set(state.masteredIds), [state.masteredIds]);
  const weakSet = useMemo(() => new Set(state.weakIds || []), [state.weakIds]);

  const sheetVerses = useMemo(
    () => allVerses.filter((v) => sheetSet.has(v.id)),
    [allVerses, sheetSet]
  );

  const toggleInSheet = useCallback(
    (id) => {
      if (!id) return false;
      let added = false;
      setState((prev) => {
        const exists = prev.inSheetIds.includes(id);
        added = !exists;
        return {
          ...prev,
          inSheetIds: exists
            ? prev.inSheetIds.filter((x) => x !== id)
            : [...prev.inSheetIds, id],
        };
      });
      return added;
    },
    [setState]
  );

  const selectAllToSheet = useCallback(
    (ids) => {
      setState((prev) => ({
        ...prev,
        inSheetIds: Array.from(new Set([...prev.inSheetIds, ...ids])),
      }));
    },
    [setState]
  );

  const toggleMastered = useCallback(
    (id) => {
      if (!id) return false;
      let added = false;
      setState((prev) => {
        const exists = prev.masteredIds.includes(id);
        added = !exists;
        return {
          ...prev,
          masteredIds: exists
            ? prev.masteredIds.filter((x) => x !== id)
            : [...prev.masteredIds, id],
          weakIds: added
            ? (prev.weakIds || []).filter((x) => x !== id)
            : prev.weakIds || [],
        };
      });
      return added;
    },
    [setState]
  );

  const toggleWeak = useCallback(
    (id) => {
      if (!id) return false;
      let added = false;
      setState((prev) => {
        const cur = prev.weakIds || [];
        const exists = cur.includes(id);
        added = !exists;
        return {
          ...prev,
          weakIds: exists ? cur.filter((x) => x !== id) : [...cur, id],
        };
      });
      return added;
    },
    [setState]
  );

  const addCustomVerse = useCallback(
    (input) => {
      const normalized = normalizeCustomVerse({
        ...input,
        id: `custom:${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        updatedAt: new Date().toISOString(),
      });
      if (!normalized) return null;
      const stamped = stampSyncFields(normalized);
      setState((prev) => ({
        ...prev,
        customVerses: [stamped, ...prev.customVerses],
        inSheetIds: [stamped.id, ...prev.inSheetIds],
      }));
      return stamped;
    },
    [setState]
  );

  const removeCustomVerse = useCallback(
    (id) => {
      setState((prev) => ({
        ...prev,
        customVerses: prev.customVerses.filter((v) => v.id !== id),
        inSheetIds: prev.inSheetIds.filter((x) => x !== id),
        masteredIds: prev.masteredIds.filter((x) => x !== id),
        weakIds: (prev.weakIds || []).filter((x) => x !== id),
      }));
    },
    [setState]
  );

  const importVersesBatch = useCallback(
    (rawItems = []) => {
      if (!Array.isArray(rawItems) || rawItems.length === 0) {
        return { addedNew: 0, enabledExisting: 0 };
      }
      let addedNew = 0;
      let enabledExisting = 0;

      setState((prev) => {
        const existingPool = [...prev.customVerses, ...STARTER_VERSES];
        const byCanonical = new Map(
          existingPool
            .filter((v) => v.canonicalId)
            .map((v) => [v.canonicalId, v.id])
        );
        const sheetSetNow = new Set(prev.inSheetIds);
        const nextCustom = [...prev.customVerses];
        const nextSheet = [...prev.inSheetIds];

        for (const item of rawItems) {
          if (!item?.bookId || !item?.chapter || !item?.verse || !item?.text) continue;
          const ch = Number(item.chapter);
          const vs = Number(item.verse);
          const canonicalId = `${item.bookId}:${ch}:${vs}`;
          const existingId = byCanonical.get(canonicalId);

          if (existingId) {
            if (!sheetSetNow.has(existingId)) {
              sheetSetNow.add(existingId);
              nextSheet.push(existingId);
              enabledExisting += 1;
            }
            continue;
          }

          const hiSampleList = SAMPLE_HINDI_CHAPTERS?.[item.bookId]?.[ch] || [];
          const hiMatch = hiSampleList.find((v) => Number(v.verse) === vs);
          const bucketGuess =
            item.bookId === "psalms"
              ? "psalms"
              : item.bookId === "proverbs" || item.bookId === "ecclesiastes"
              ? "proverbs"
              : item.bookId === "matthew"
              ? "matthew"
              : item.bookId === "luke"
              ? "luke"
              : item.bookId === "john" || item.bookId === "1-john"
              ? "john"
              : ["romans", "1-corinthians", "2-corinthians", "galatians", "ephesians", "philippians", "colossians"].includes(
                  item.bookId
                )
              ? "paul"
              : "prophets-faith";

          const normalized = normalizeCustomVerse({
            ...item,
            id: `custom:imp:${canonicalId}:${Date.now().toString(36)}`,
            hindiText: item.hindiText || hiMatch?.text || "",
            bucket: bucketGuess,
            tier: "safe",
            updatedAt: new Date().toISOString(),
          });
          if (!normalized) continue;
          const stamped = stampSyncFields(normalized);
          byCanonical.set(canonicalId, stamped.id);
          sheetSetNow.add(stamped.id);
          nextCustom.unshift(stamped);
          nextSheet.unshift(stamped.id);
          addedNew += 1;
        }

        if (addedNew === 0 && enabledExisting === 0) return prev;
        return {
          ...prev,
          customVerses: nextCustom,
          inSheetIds: nextSheet,
        };
      });

      return { addedNew, enabledExisting };
    },
    [setState]
  );

  const setCoordinatorTranslation = useCallback(
    (label) => {
      setState((prev) => ({
        ...prev,
        coordinatorTranslation: label || "WEB",
      }));
    },
    [setState]
  );

  const setCompetitorName = useCallback(
    (name) => {
      setState((prev) => ({
        ...prev,
        competitorName: String(name || "").slice(0, 64),
      }));
    },
    [setState]
  );

  const recordDrillAttempt = useCallback(
    (clean, verseId = null) => {
      const todayKey = getTodayLocalKey();
      setState((prev) => {
        const nextStreak = clean ? (prev.currentCleanStreak || 0) + 1 : 0;
        const prevDate = prev.dailyPractice?.date || "";
        const prevTodayCount = prevDate === todayKey ? prev.dailyPractice?.count || 0 : 0;
        const curWeak = prev.weakIds || [];
        let nextWeak = curWeak;
        if (verseId) {
          if (!clean && !curWeak.includes(verseId)) {
            nextWeak = [...curWeak, verseId];
          } else if (clean && curWeak.includes(verseId)) {
            nextWeak = curWeak.filter((x) => x !== verseId);
          }
        }
        return {
          ...prev,
          drillsCompleted: (prev.drillsCompleted || 0) + 1,
          cleanRecalls: (prev.cleanRecalls || 0) + (clean ? 1 : 0),
          currentCleanStreak: nextStreak,
          bestCleanStreak: Math.max(prev.bestCleanStreak || 0, nextStreak),
          dailyPractice: { date: todayKey, count: prevTodayCount + 1 },
          weakIds: nextWeak,
        };
      });
    },
    [setState]
  );

  const recordMockResult = useCallback(
    (won) => {
      setState((prev) => ({
        ...prev,
        mockRoundsPlayed: (prev.mockRoundsPlayed || 0) + 1,
        mockWins: (prev.mockWins || 0) + (won ? 1 : 0),
      }));
    },
    [setState]
  );

  const todayKey = getTodayLocalKey();
  const todayDrillsCount =
    state.dailyPractice?.date === todayKey ? state.dailyPractice?.count || 0 : 0;

  return {
    hydrated,
    allVerses,
    sheetVerses,
    sheetSet,
    masteredSet,
    weakSet,
    masteredCount: state.masteredIds.filter((id) => sheetSet.has(id)).length,
    weakCount: (state.weakIds || []).filter((id) => sheetSet.has(id)).length,
    customCount: state.customVerses.length,
    drillsCompleted: state.drillsCompleted,
    cleanRecalls: state.cleanRecalls,
    currentCleanStreak: state.currentCleanStreak || 0,
    bestCleanStreak: state.bestCleanStreak || 0,
    todayDrillsCount,
    mockRoundsPlayed: state.mockRoundsPlayed,
    mockWins: state.mockWins,
    coordinatorTranslation: state.coordinatorTranslation,
    competitorName: state.competitorName || "",
    toggleInSheet,
    selectAllToSheet,
    toggleMastered,
    toggleWeak,
    addCustomVerse,
    importVersesBatch,
    removeCustomVerse,
    setCoordinatorTranslation,
    setCompetitorName,
    recordDrillAttempt,
    recordMockResult,
  };
}
