import { STORAGE_KEYS, isBrowser, readStorage, writeStorage } from "@/lib/storage/localStorage";
import { makeCanonicalVerseId } from "@/lib/bible/bibleReferences";

/**
 * Future Cloud Synchronization & Conflict Resolution Architecture
 *
 * Keeps VerseFlow strictly local-first & privacy-preserving today while ensuring every
 * personal record carries deterministic version/identity metadata (`revision`, `deviceId`,
 * `updatedAt`, `canonicalId`) and pure conflict-free merge helpers when optional account
 * sync is introduced later.
 */

export const SYNC_SCHEMA_VERSION = 1;

export function getOrCreateDeviceId() {
  if (!isBrowser()) return "server";
  const existing = readStorage(STORAGE_KEYS.DEVICE_ID, null);
  if (typeof existing === "string" && existing.startsWith("vf-")) {
    return existing;
  }
  const generated = `vf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  writeStorage(STORAGE_KEYS.DEVICE_ID, generated);
  return generated;
}

export function stampSyncFields(record, existing = null) {
  const now = new Date().toISOString();
  return {
    ...record,
    revision: (Number(existing?.revision) || Number(record?.revision) || 0) + 1,
    deviceId: getOrCreateDeviceId(),
    updatedAt: record?.updatedAt || now,
  };
}

function toTimestamp(iso) {
  const ms = iso ? new Date(iso).getTime() : 0;
  return Number.isNaN(ms) ? 0 : ms;
}

function isNewerRecord(candidate, current) {
  const candTs = toTimestamp(candidate?.updatedAt || candidate?.createdAt);
  const currTs = toTimestamp(current?.updatedAt || current?.createdAt);
  if (candTs !== currTs) return candTs > currTs;
  return (Number(candidate?.revision) || 0) > (Number(current?.revision) || 0);
}

/**
 * Merge bookmarks deterministically by canonical passage identity (`john:3:16`) or ID,
 * preserving label union and choosing newer metadata edits.
 */
export function mergeBookmarkLists(existing = [], incoming = []) {
  const byCanonical = new Map();
  for (const item of [...existing, ...incoming]) {
    if (!item || typeof item !== "object") continue;
    const canon = item.canonicalId || makeCanonicalVerseId(item.id) || item.id;
    const prev = byCanonical.get(canon);
    if (!prev) {
      byCanonical.set(canon, item);
      continue;
    }
    const newer = isNewerRecord(item, prev) ? item : prev;
    const older = newer === item ? prev : item;
    const mergedLabels = Array.from(
      new Set([...(older.labels || []), ...(newer.labels || [])])
    );
    byCanonical.set(canon, {
      ...older,
      ...newer,
      id: prev.id || newer.id,
      labels: mergedLabels,
      revision: Math.max(Number(prev.revision) || 1, Number(item.revision) || 1),
    });
  }
  return Array.from(byCanonical.values()).sort(
    (a, b) => toTimestamp(b.updatedAt || b.createdAt) - toTimestamp(a.updatedAt || a.createdAt)
  );
}

export function mergeCollectionsLists(existing = [], incoming = []) {
  const byId = new Map();
  for (const col of existing) {
    if (col?.id) byId.set(col.id, col);
  }
  for (const col of incoming) {
    if (!col?.id) continue;
    if (!byId.has(col.id)) {
      byId.set(col.id, col);
    } else if (!col.isDefault && isNewerRecord(col, byId.get(col.id))) {
      byId.set(col.id, col);
    }
  }
  return Array.from(byId.values());
}

/**
 * Merge highlights by canonical verse coordinate, keeping whichever highlight was edited most recently.
 */
export function mergeHighlightMaps(existing = {}, incoming = {}) {
  const byCanonical = new Map();
  const entries = [...Object.values(existing || {}), ...Object.values(incoming || {})];
  for (const hl of entries) {
    if (!hl || typeof hl !== "object") continue;
    const canon = hl.canonicalId || makeCanonicalVerseId(hl) || hl.verseKey;
    if (!canon) continue;
    const prev = byCanonical.get(canon);
    if (!prev || isNewerRecord(hl, prev)) {
      byCanonical.set(canon, hl);
    }
  }
  const out = {};
  for (const hl of byCanonical.values()) {
    const key = hl.verseKey || `${hl.translationId || "ENGWEBP"}:${hl.bookId}:${hl.chapter}:${hl.verse}`;
    out[key] = hl;
  }
  return out;
}

/**
 * Merge journal notes without silently discarding separate reflections on the same verse.
 */
export function mergeNoteLists(existing = [], incoming = []) {
  const byId = new Map();
  for (const note of [...existing, ...incoming]) {
    if (!note || typeof note !== "object" || !note.id) continue;
    const prev = byId.get(note.id);
    if (!prev || isNewerRecord(note, prev)) {
      byId.set(note.id, note);
    }
  }
  return Array.from(byId.values()).sort(
    (a, b) => toTimestamp(b.updatedAt || b.createdAt) - toTimestamp(a.updatedAt || a.createdAt)
  );
}

export function mergeProgressState(existing = {}, incoming = {}) {
  const completedChapters = Array.from(
    new Set([...(existing.completedChapters || []), ...(incoming.completedChapters || [])])
  );
  const readingDays = Array.from(
    new Set([...(existing.readingDays || []), ...(incoming.readingDays || [])])
  ).sort();

  const historyMap = new Map();
  for (const h of [...(existing.history || []), ...(incoming.history || [])]) {
    if (!h?.bookId || !h?.chapter) continue;
    const key = `${h.bookId}:${h.chapter}`;
    const prev = historyMap.get(key);
    if (!prev || toTimestamp(h.visitedAt) > toTimestamp(prev.visitedAt)) {
      historyMap.set(key, h);
    }
  }
  const history = Array.from(historyMap.values())
    .sort((a, b) => toTimestamp(b.visitedAt) - toTimestamp(a.visitedAt))
    .slice(0, 60);

  const pickIncomingLastRead =
    toTimestamp(incoming.lastRead?.updatedAt) > toTimestamp(existing.lastRead?.updatedAt);

  return {
    lastRead: pickIncomingLastRead ? incoming.lastRead : existing.lastRead || incoming.lastRead,
    history,
    completedChapters,
    readingDays,
    lastVisitedChapterKey:
      pickIncomingLastRead
        ? incoming.lastVisitedChapterKey
        : existing.lastVisitedChapterKey || incoming.lastVisitedChapterKey,
  };
}

export function mergePlansState(existing = {}, incoming = {}) {
  const mergedPlans = { ...(existing.plans || {}) };
  for (const [planId, incEntry] of Object.entries(incoming.plans || {})) {
    const currEntry = mergedPlans[planId];
    if (!currEntry) {
      mergedPlans[planId] = incEntry;
      continue;
    }
    const completedDays = Array.from(
      new Set([...(currEntry.completedDays || []), ...(incEntry.completedDays || [])])
    ).sort((a, b) => a - b);
    const completedDates = Array.from(
      new Set([...(currEntry.completedDates || []), ...(incEntry.completedDates || [])])
    ).sort();
    mergedPlans[planId] = {
      ...currEntry,
      ...incEntry,
      startedAt:
        toTimestamp(currEntry.startedAt) &&
        toTimestamp(currEntry.startedAt) < toTimestamp(incEntry.startedAt)
          ? currEntry.startedAt
          : incEntry.startedAt || currEntry.startedAt,
      completedDays,
      completedDates,
    };
  }

  return {
    activePlanId: existing.activePlanId || incoming.activePlanId || null,
    plans: mergedPlans,
  };
}

/**
 * Merge liked Moments deterministically by canonical verse identity.
 */
export function mergeMomentLikes(existing = [], incoming = []) {
  const byCanonical = new Map();
  for (const item of [...(existing || []), ...(incoming || [])]) {
    if (!item || typeof item !== "object") continue;
    const canon = item.canonicalId || makeCanonicalVerseId(item.id || item) || item.id;
    if (!canon) continue;
    const prev = byCanonical.get(canon);
    if (!prev || isNewerRecord(item, prev)) {
      byCanonical.set(canon, {
        ...prev,
        ...item,
        canonicalId: canon,
      });
    }
  }
  return Array.from(byCanonical.values()).sort(
    (a, b) =>
      toTimestamp(b.updatedAt || b.likedAt) - toTimestamp(a.updatedAt || a.likedAt)
  );
}

/**
 * Merge personal prayer journal entries by ID, keeping most recent updates.
 */
export function mergePrayerLists(existing = [], incoming = []) {
  const byId = new Map();
  for (const p of [...(existing || []), ...(incoming || [])]) {
    if (!p || typeof p !== "object" || !p.id) continue;
    const prev = byId.get(p.id);
    if (!prev || isNewerRecord(p, prev)) {
      byId.set(p.id, p);
    }
  }
  return Array.from(byId.values()).sort(
    (a, b) =>
      toTimestamp(b.updatedAt || b.createdAt) - toTimestamp(a.updatedAt || a.createdAt)
  );
}

/**
 * Merge Scripture memorization progress counters and mastered verse IDs.
 */
export function mergeMemorizeProgress(existing = {}, incoming = {}) {
  const masteredIds = Array.from(
    new Set([...(existing?.masteredIds || []), ...(incoming?.masteredIds || [])])
  );
  return {
    masteredIds,
    practiceCount: Math.max(
      Number(existing?.practiceCount) || 0,
      Number(incoming?.practiceCount) || 0
    ),
    quizRoundsCompleted: Math.max(
      Number(existing?.quizRoundsCompleted) || 0,
      Number(incoming?.quizRoundsCompleted) || 0
    ),
    quizCorrectTotal: Math.max(
      Number(existing?.quizCorrectTotal) || 0,
      Number(incoming?.quizCorrectTotal) || 0
    ),
    quizAnsweredTotal: Math.max(
      Number(existing?.quizAnsweredTotal) || 0,
      Number(incoming?.quizAnsweredTotal) || 0
    ),
  };
}

/**
 * Merge competition preparation state (custom verses, sheet selections, mastery, stats).
 */
export function mergeCompetitionState(existing = {}, incoming = {}) {
  const a = existing && typeof existing === "object" ? existing : {};
  const b = incoming && typeof incoming === "object" ? incoming : {};
  const customMap = new Map();
  for (const item of [...(a.customVerses || []), ...(b.customVerses || [])]) {
    if (!item || typeof item !== "object" || !item.id) continue;
    const prev = customMap.get(item.id);
    if (!prev || isNewerRecord(item, prev)) {
      customMap.set(item.id, item);
    }
  }
  const aDate = String(a.dailyPractice?.date || "");
  const bDate = String(b.dailyPractice?.date || "");
  const mergedDailyPractice =
    bDate > aDate
      ? { date: bDate, count: Number(b.dailyPractice?.count) || 0 }
      : aDate > bDate
      ? { date: aDate, count: Number(a.dailyPractice?.count) || 0 }
      : {
          date: aDate,
          count: Math.max(
            Number(a.dailyPractice?.count) || 0,
            Number(b.dailyPractice?.count) || 0
          ),
        };
  return {
    customVerses: Array.from(customMap.values()),
    inSheetIds: Array.from(
      new Set([...(a.inSheetIds || []), ...(b.inSheetIds || [])])
    ),
    masteredIds: Array.from(
      new Set([...(a.masteredIds || []), ...(b.masteredIds || [])])
    ),
    weakIds: Array.from(
      new Set([...(a.weakIds || []), ...(b.weakIds || [])])
    ),
    drillsCompleted: Math.max(
      Number(a.drillsCompleted) || 0,
      Number(b.drillsCompleted) || 0
    ),
    cleanRecalls: Math.max(
      Number(a.cleanRecalls) || 0,
      Number(b.cleanRecalls) || 0
    ),
    currentCleanStreak: Math.max(
      Number(a.currentCleanStreak) || 0,
      Number(b.currentCleanStreak) || 0
    ),
    bestCleanStreak: Math.max(
      Number(a.bestCleanStreak) || 0,
      Number(b.bestCleanStreak) || 0
    ),
    dailyPractice: mergedDailyPractice,
    mockRoundsPlayed: Math.max(
      Number(a.mockRoundsPlayed) || 0,
      Number(b.mockRoundsPlayed) || 0
    ),
    mockWins: Math.max(Number(a.mockWins) || 0, Number(b.mockWins) || 0),
    coordinatorTranslation:
      b.coordinatorTranslation || a.coordinatorTranslation || "ENGWEBP",
    competitorName: b.competitorName || a.competitorName || "",
  };
}

/**
 * Merge two complete personal VerseBeliever workspaces deterministically.
 */
export function mergeUserDataBundles(existing = {}, incoming = {}) {
  const a = existing || {};
  const b = incoming || {};
  return {
    preferences:
      a.preferences || b.preferences
        ? { ...(a.preferences || {}), ...(b.preferences || {}) }
        : undefined,
    bookmarks: mergeBookmarkLists(a.bookmarks || [], b.bookmarks || []),
    collections: mergeCollectionsLists(a.collections || [], b.collections || []),
    highlights: mergeHighlightMaps(a.highlights || {}, b.highlights || {}),
    notes: mergeNoteLists(a.notes || [], b.notes || []),
    progress: mergeProgressState(a.progress || {}, b.progress || {}),
    plans: mergePlansState(a.plans || {}, b.plans || {}),
    searchHistory: Array.from(
      new Set([...(b.searchHistory || []), ...(a.searchHistory || [])])
    ).slice(0, 12),
    favoriteBooks: Array.from(
      new Set([...(a.favoriteBooks || []), ...(b.favoriteBooks || [])])
    ),
    prayers: mergePrayerLists(a.prayers || [], b.prayers || []),
    memorizeProgress: mergeMemorizeProgress(a.memorizeProgress, b.memorizeProgress),
    momentLikes: mergeMomentLikes(a.momentLikes || [], b.momentLikes || []),
    competition: mergeCompetitionState(a.competition, b.competition),
  };
}
