import {
  STORAGE_KEYS,
  isBrowser,
  readStorage,
  withSuppressedUserSync,
  writeStorage,
} from "@/lib/storage/localStorage";
import {
  IDB_STORES,
  idbDeleteRecord,
  idbGetAllRecords,
  idbPutRecord,
} from "@/lib/storage/indexedDbStore";
import { resolveCanonicalBook } from "@/lib/bible/bibleReferences";
import { resolveTranslationId } from "@/lib/bible/bibleTranslations";
import {
  SYNC_SCHEMA_VERSION,
  getOrCreateDeviceId,
  mergeBookmarkLists,
  mergeCollectionsLists,
  mergeCompetitionState,
  mergeHighlightMaps,
  mergeMemorizeProgress,
  mergeMomentLikes,
  mergeNoteLists,
  mergePlansState,
  mergePrayerLists,
  mergeProgressState,
} from "@/lib/storage/syncArchitecture";
import { DEFAULT_PREFERENCES } from "@/hooks/useReadingPreferences";
import { DEFAULT_COLLECTIONS } from "@/hooks/useBookmarks";
import { DEFAULT_PROGRESS } from "@/hooks/useReadingProgress";

export const EXPORT_SCHEMA_VERSION = 1;
const SAFETY_SNAPSHOT_KEY = "verseflow:last-safety-snapshot:v1";
const MAX_RECOVERY_SNAPSHOTS = 5;

function summarizeData(data) {
  return {
    bookmarks: Array.isArray(data.bookmarks) ? data.bookmarks.length : 0,
    collections: Array.isArray(data.collections) ? data.collections.length : 0,
    highlights: data.highlights && typeof data.highlights === "object"
      ? Object.keys(data.highlights).length
      : 0,
    notes: Array.isArray(data.notes) ? data.notes.length : 0,
    completedChapters: Array.isArray(data.progress?.completedChapters)
      ? data.progress.completedChapters.length
      : 0,
    history: Array.isArray(data.progress?.history) ? data.progress.history.length : 0,
    plansStarted: data.plans?.plans ? Object.keys(data.plans.plans).length : 0,
    prayers: Array.isArray(data.prayers) ? data.prayers.length : 0,
    memorizedVerses: Array.isArray(data.memorizeProgress?.masteredIds)
      ? data.memorizeProgress.masteredIds.length
      : 0,
    momentLikes: Array.isArray(data.momentLikes) ? data.momentLikes.length : 0,
    competitionVerses: Array.isArray(data.competition?.inSheetIds)
      ? data.competition.inSheetIds.length
      : 0,
  };
}

/**
 * Collect all personal VerseFlow user data into a structured, portable backup envelope.
 * Cached Scripture chapters and ephemeral runtime caches are intentionally excluded.
 */
export function buildUserDataBackupBundle() {
  const data = {
    preferences: readStorage(STORAGE_KEYS.PREFERENCES, DEFAULT_PREFERENCES),
    bookmarks: readStorage(STORAGE_KEYS.BOOKMARKS, []),
    collections: readStorage(STORAGE_KEYS.COLLECTIONS, DEFAULT_COLLECTIONS),
    highlights: readStorage(STORAGE_KEYS.HIGHLIGHTS, {}),
    notes: readStorage(STORAGE_KEYS.NOTES, []),
    progress: readStorage(STORAGE_KEYS.PROGRESS, DEFAULT_PROGRESS),
    plans: readStorage(STORAGE_KEYS.PLANS, { activePlanId: null, plans: {} }),
    searchHistory: readStorage(STORAGE_KEYS.SEARCH_HISTORY, []),
    favoriteBooks: readStorage(STORAGE_KEYS.FAVORITE_BOOKS, []),
    prayers: readStorage(STORAGE_KEYS.PRAYERS, []),
    memorizeProgress: readStorage(STORAGE_KEYS.MEMORIZE_PROGRESS, {
      masteredIds: [],
      practiceCount: 0,
      quizRoundsCompleted: 0,
      quizCorrectTotal: 0,
      quizAnsweredTotal: 0,
    }),
    momentLikes: readStorage(STORAGE_KEYS.MOMENT_LIKES, []),
    competition: readStorage(STORAGE_KEYS.COMPETITION, null),
  };

  return {
    app: "VerseBeliever",
    schemaVersion: EXPORT_SCHEMA_VERSION,
    syncVersion: SYNC_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    deviceId: getOrCreateDeviceId(),
    summary: summarizeData(data),
    data,
  };
}

export function downloadUserDataBackup() {
  if (!isBrowser()) return null;
  const bundle = buildUserDataBackupBundle();
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `versebeliever-backup-${dateStamp}.json`;
  const blob = new Blob([JSON.stringify(bundle, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return { filename, bundle };
}

function hasValidReferenceCoords(record) {
  if (!record || typeof record !== "object") return false;
  const book = resolveCanonicalBook(record.bookId || record.apiBookId);
  const ch = Number(record.chapter);
  const v = Number(record.verse);
  return Boolean(book && Number.isInteger(ch) && ch >= 1 && ch <= book.chapters && Number.isInteger(v) && v >= 1);
}

/**
 * Strictly validate an imported backup file before touching any user storage.
 */
export function validateBackupPayload(rawInput) {
  const errors = [];
  const warnings = [];

  let parsed = rawInput;
  if (typeof rawInput === "string") {
    try {
      parsed = JSON.parse(rawInput);
    } catch {
      return {
        ok: false,
        errors: ["File is not valid JSON."],
        warnings: [],
        summary: null,
        normalizedData: null,
      };
    }
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      ok: false,
      errors: ["Backup root must be a JSON object."],
      warnings: [],
      summary: null,
      normalizedData: null,
    };
  }

  if (parsed.app && parsed.app !== "VerseBeliever" && parsed.app !== "VerseFlow") {
    errors.push(`Unrecognized backup application "${String(parsed.app)}". Expected "VerseBeliever".`);
  }

  if (
    parsed.schemaVersion !== undefined &&
    (typeof parsed.schemaVersion !== "number" ||
      parsed.schemaVersion < 1 ||
      parsed.schemaVersion > EXPORT_SCHEMA_VERSION)
  ) {
    errors.push(`Unsupported backup schemaVersion "${String(parsed.schemaVersion)}".`);
  }

  const rawData = parsed.data && typeof parsed.data === "object" ? parsed.data : parsed;
  if (!rawData || typeof rawData !== "object" || Array.isArray(rawData)) {
    errors.push("Missing `data` section in backup file.");
  }

  // Reject random Bible dataset JSONs masquerading as user backups
  if (rawData?.chapters && !rawData.bookmarks && !rawData.notes && !rawData.highlights && !rawData.preferences) {
    errors.push(
      "This file looks like a Scripture text dataset rather than a VerseBeliever personal backup. Import Scripture datasets using the Dataset Import control instead."
    );
  }

  const recognizedKeys = [
    "preferences",
    "bookmarks",
    "collections",
    "highlights",
    "notes",
    "progress",
    "plans",
    "searchHistory",
    "favoriteBooks",
    "prayers",
    "memorizeProgress",
    "momentLikes",
    "competition",
  ];
  const hasAnyRecognized = recognizedKeys.some((k) => rawData?.[k] !== undefined);
  if (!hasAnyRecognized) {
    errors.push("Backup contains no VerseBeliever user data fields (bookmarks, notes, highlights, progress, plans, or preferences).");
  }

  if (rawData?.bookmarks !== undefined && !Array.isArray(rawData.bookmarks)) {
    errors.push("Invalid backup: `bookmarks` must be an array.");
  }
  if (rawData?.momentLikes !== undefined && !Array.isArray(rawData.momentLikes)) {
    errors.push("Invalid backup: `momentLikes` must be an array.");
  }
  if (rawData?.collections !== undefined && !Array.isArray(rawData.collections)) {
    errors.push("Invalid backup: `collections` must be an array.");
  }
  if (
    rawData?.highlights !== undefined &&
    (!rawData.highlights || typeof rawData.highlights !== "object" || Array.isArray(rawData.highlights))
  ) {
    errors.push("Invalid backup: `highlights` must be an object map.");
  }
  if (rawData?.notes !== undefined && !Array.isArray(rawData.notes)) {
    errors.push("Invalid backup: `notes` must be an array.");
  }
  if (
    rawData?.preferences !== undefined &&
    (!rawData.preferences || typeof rawData.preferences !== "object" || Array.isArray(rawData.preferences))
  ) {
    errors.push("Invalid backup: `preferences` must be an object.");
  }
  if (
    rawData?.progress !== undefined &&
    (!rawData.progress || typeof rawData.progress !== "object" || Array.isArray(rawData.progress))
  ) {
    errors.push("Invalid backup: `progress` must be an object.");
  }
  if (
    rawData?.plans !== undefined &&
    (!rawData.plans || typeof rawData.plans !== "object" || Array.isArray(rawData.plans))
  ) {
    errors.push("Invalid backup: `plans` must be an object.");
  }

  if (errors.length > 0) {
    return {
      ok: false,
      errors,
      warnings,
      summary: null,
      normalizedData: null,
    };
  }

  const cleanBookmarks = [];
  for (const bm of rawData.bookmarks || []) {
    if (!hasValidReferenceCoords(bm)) {
      warnings.push("Skipped a malformed bookmark entry without a valid book/chapter/verse.");
      continue;
    }
    const book = resolveCanonicalBook(bm.bookId || bm.apiBookId);
    const txId = resolveTranslationId(bm.translationId || bm.translation, { fallbackToDefault: true });
    cleanBookmarks.push({
      ...bm,
      id: bm.id || `${txId}:${book.id}:${bm.chapter}:${bm.verse}`,
      bookId: book.id,
      apiBookId: book.apiId,
      canonicalId: bm.canonicalId || `${book.id}:${bm.chapter}:${bm.verse}`,
      translationId: txId,
      chapter: Number(bm.chapter),
      verse: Number(bm.verse),
    });
  }

  const cleanHighlights = {};
  for (const [k, hl] of Object.entries(rawData.highlights || {})) {
    if (!hasValidReferenceCoords(hl) || !hl.color) {
      warnings.push(`Skipped malformed highlight entry "${k}".`);
      continue;
    }
    const book = resolveCanonicalBook(hl.bookId || hl.apiBookId);
    const txId = resolveTranslationId(hl.translationId || hl.translation, { fallbackToDefault: true });
    const canon = hl.canonicalId || `${book.id}:${hl.chapter}:${hl.verse}`;
    const key = hl.verseKey || k;
    cleanHighlights[key] = {
      ...hl,
      verseKey: key,
      bookId: book.id,
      apiBookId: book.apiId,
      canonicalId: canon,
      translationId: txId,
      chapter: Number(hl.chapter),
      verse: Number(hl.verse),
    };
  }

  const cleanNotes = [];
  for (const note of rawData.notes || []) {
    if (!hasValidReferenceCoords(note) || typeof note.content !== "string" || !note.content.trim()) {
      warnings.push("Skipped a malformed or empty note entry.");
      continue;
    }
    const book = resolveCanonicalBook(note.bookId || note.apiBookId);
    const txId = resolveTranslationId(note.translationId || note.translation, { fallbackToDefault: true });
    cleanNotes.push({
      ...note,
      id: note.id || `note-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      bookId: book.id,
      apiBookId: book.apiId,
      canonicalId: note.canonicalId || `${book.id}:${note.chapter}:${note.verse}`,
      translationId: txId,
      chapter: Number(note.chapter),
      verse: Number(note.verse),
    });
  }

  const cleanMomentLikes = [];
  for (const like of rawData.momentLikes || []) {
    if (!hasValidReferenceCoords(like)) {
      warnings.push("Skipped a malformed liked moment entry without a valid book/chapter/verse.");
      continue;
    }
    const book = resolveCanonicalBook(like.bookId || like.apiBookId);
    const txId = resolveTranslationId(like.translationId || like.translation, { fallbackToDefault: true });
    cleanMomentLikes.push({
      ...like,
      id: like.id || `${book.id}:${like.chapter}:${like.verse}`,
      bookId: book.id,
      apiBookId: book.apiId,
      canonicalId: like.canonicalId || `${book.id}:${like.chapter}:${like.verse}`,
      translationId: txId,
      chapter: Number(like.chapter),
      verse: Number(like.verse),
    });
  }

  const normalizedData = {
    preferences: rawData.preferences
      ? {
          ...DEFAULT_PREFERENCES,
          ...rawData.preferences,
          translation: resolveTranslationId(rawData.preferences.translation, {
            fallbackToDefault: true,
          }),
        }
      : undefined,
    bookmarks: rawData.bookmarks !== undefined ? cleanBookmarks : undefined,
    collections: rawData.collections !== undefined ? rawData.collections : undefined,
    highlights: rawData.highlights !== undefined ? cleanHighlights : undefined,
    notes: rawData.notes !== undefined ? cleanNotes : undefined,
    progress: rawData.progress !== undefined ? rawData.progress : undefined,
    plans: rawData.plans !== undefined ? rawData.plans : undefined,
    searchHistory: Array.isArray(rawData.searchHistory) ? rawData.searchHistory.slice(0, 20) : undefined,
    favoriteBooks: Array.isArray(rawData.favoriteBooks) ? rawData.favoriteBooks : undefined,
    prayers: Array.isArray(rawData.prayers) ? rawData.prayers : undefined,
    memorizeProgress:
      rawData.memorizeProgress && typeof rawData.memorizeProgress === "object"
        ? rawData.memorizeProgress
        : undefined,
    momentLikes: rawData.momentLikes !== undefined ? cleanMomentLikes : undefined,
    competition:
      rawData.competition && typeof rawData.competition === "object"
        ? rawData.competition
        : undefined,
  };

  return {
    ok: true,
    errors: [],
    warnings,
    summary: summarizeData({
      ...buildUserDataBackupBundle().data,
      ...Object.fromEntries(
        Object.entries(normalizedData).filter(([, v]) => v !== undefined)
      ),
    }),
    normalizedData,
  };
}

/**
 * Capture an automatic rolling recovery snapshot before overwriting or restoring data.
 */
export async function createRecoverySnapshot(label = "Pre-Restore Safety Snapshot") {
  const bundle = buildUserDataBackupBundle();
  const snapshot = {
    id: `snap-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    label,
    createdAt: new Date().toISOString(),
    summary: bundle.summary,
    bundle,
  };

  writeStorage(SAFETY_SNAPSHOT_KEY, snapshot);

  await idbPutRecord(IDB_STORES.SNAPSHOTS, snapshot);
  const all = await idbGetAllRecords(IDB_STORES.SNAPSHOTS);
  if (all.length > MAX_RECOVERY_SNAPSHOTS) {
    const oldest = all
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      .slice(0, all.length - MAX_RECOVERY_SNAPSHOTS);
    for (const old of oldest) {
      await idbDeleteRecord(IDB_STORES.SNAPSHOTS, old.id);
    }
  }

  return snapshot;
}

export async function listRecoverySnapshots() {
  const fromIdb = await idbGetAllRecords(IDB_STORES.SNAPSHOTS);
  if (fromIdb.length > 0) {
    return fromIdb.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }
  const fallback = readStorage(SAFETY_SNAPSHOT_KEY, null);
  return fallback ? [fallback] : [];
}

function writeBundleDataSync(data) {
  const writes = [];
  if (data.preferences && typeof data.preferences === "object" && !Array.isArray(data.preferences)) {
    writes.push(writeStorage(STORAGE_KEYS.PREFERENCES, data.preferences));
  }
  if (Array.isArray(data.bookmarks)) {
    writes.push(writeStorage(STORAGE_KEYS.BOOKMARKS, data.bookmarks));
  }
  if (Array.isArray(data.collections)) {
    writes.push(writeStorage(STORAGE_KEYS.COLLECTIONS, data.collections));
  }
  if (data.highlights && typeof data.highlights === "object" && !Array.isArray(data.highlights)) {
    writes.push(writeStorage(STORAGE_KEYS.HIGHLIGHTS, data.highlights));
  }
  if (Array.isArray(data.notes)) {
    writes.push(writeStorage(STORAGE_KEYS.NOTES, data.notes));
  }
  if (data.progress && typeof data.progress === "object" && !Array.isArray(data.progress)) {
    writes.push(writeStorage(STORAGE_KEYS.PROGRESS, data.progress));
  }
  if (data.plans && typeof data.plans === "object" && !Array.isArray(data.plans)) {
    writes.push(writeStorage(STORAGE_KEYS.PLANS, data.plans));
  }
  if (Array.isArray(data.searchHistory)) {
    writes.push(writeStorage(STORAGE_KEYS.SEARCH_HISTORY, data.searchHistory));
  }
  if (Array.isArray(data.favoriteBooks)) {
    writes.push(writeStorage(STORAGE_KEYS.FAVORITE_BOOKS, data.favoriteBooks));
  }
  if (Array.isArray(data.prayers)) {
    writes.push(writeStorage(STORAGE_KEYS.PRAYERS, data.prayers));
  }
  if (
    data.memorizeProgress &&
    typeof data.memorizeProgress === "object" &&
    !Array.isArray(data.memorizeProgress)
  ) {
    writes.push(writeStorage(STORAGE_KEYS.MEMORIZE_PROGRESS, data.memorizeProgress));
  }
  if (Array.isArray(data.momentLikes)) {
    writes.push(writeStorage(STORAGE_KEYS.MOMENT_LIKES, data.momentLikes));
  }
  if (
    data.competition &&
    typeof data.competition === "object" &&
    !Array.isArray(data.competition)
  ) {
    writes.push(writeStorage(STORAGE_KEYS.COMPETITION, data.competition));
  }
  return writes;
}

/**
 * Apply remote account-synced workspace data silently without re-triggering upload events.
 */
export function applyAccountWorkspaceData(rawData) {
  if (!rawData || typeof rawData !== "object") return false;
  return withSuppressedUserSync(() => {
    const writes = writeBundleDataSync(rawData);
    return writes.every(Boolean);
  });
}

/**
 * Restore validated backup data using either lossless "merge" or full "replace" mode.
 * Automatically saves a pre-restore safety snapshot first and preserves offline chapter caches.
 */
export async function restoreUserDataBundle(validatedData, { mode = "merge", createBackupSnapshot = true } = {}) {
  if (!validatedData || typeof validatedData !== "object") {
    return { ok: false, error: "Invalid restore payload." };
  }

  let snapshot = null;
  if (createBackupSnapshot) {
    snapshot = await createRecoverySnapshot(`Before ${mode} restore`);
  }

  const current = buildUserDataBackupBundle().data;
  const writes = [];

  if (mode === "replace") {
    writes.push(...writeBundleDataSync(validatedData));
  } else {
    // Default safe merge mode
    if (validatedData.preferences !== undefined) {
      writes.push(
        writeStorage(STORAGE_KEYS.PREFERENCES, {
          ...DEFAULT_PREFERENCES,
          ...current.preferences,
          ...validatedData.preferences,
        })
      );
    }
    if (validatedData.collections !== undefined) {
      writes.push(
        writeStorage(
          STORAGE_KEYS.COLLECTIONS,
          mergeCollectionsLists(current.collections, validatedData.collections)
        )
      );
    }
    if (validatedData.bookmarks !== undefined) {
      writes.push(
        writeStorage(
          STORAGE_KEYS.BOOKMARKS,
          mergeBookmarkLists(current.bookmarks, validatedData.bookmarks)
        )
      );
    }
    if (validatedData.highlights !== undefined) {
      writes.push(
        writeStorage(
          STORAGE_KEYS.HIGHLIGHTS,
          mergeHighlightMaps(current.highlights, validatedData.highlights)
        )
      );
    }
    if (validatedData.notes !== undefined) {
      writes.push(
        writeStorage(
          STORAGE_KEYS.NOTES,
          mergeNoteLists(current.notes, validatedData.notes)
        )
      );
    }
    if (validatedData.progress !== undefined) {
      writes.push(
        writeStorage(
          STORAGE_KEYS.PROGRESS,
          mergeProgressState(current.progress, validatedData.progress)
        )
      );
    }
    if (validatedData.plans !== undefined) {
      writes.push(
        writeStorage(
          STORAGE_KEYS.PLANS,
          mergePlansState(current.plans, validatedData.plans)
        )
      );
    }
    if (validatedData.searchHistory !== undefined) {
      writes.push(
        writeStorage(
          STORAGE_KEYS.SEARCH_HISTORY,
          Array.from(new Set([...(current.searchHistory || []), ...validatedData.searchHistory])).slice(0, 12)
        )
      );
    }
    if (validatedData.prayers !== undefined) {
      writes.push(
        writeStorage(STORAGE_KEYS.PRAYERS, mergePrayerLists(current.prayers, validatedData.prayers))
      );
    }
    if (validatedData.memorizeProgress !== undefined) {
      writes.push(
        writeStorage(
          STORAGE_KEYS.MEMORIZE_PROGRESS,
          mergeMemorizeProgress(current.memorizeProgress, validatedData.memorizeProgress)
        )
      );
    }
    if (validatedData.favoriteBooks !== undefined) {
      writes.push(
        writeStorage(
          STORAGE_KEYS.FAVORITE_BOOKS,
          Array.from(new Set([...(current.favoriteBooks || []), ...validatedData.favoriteBooks]))
        )
      );
    }
    if (validatedData.momentLikes !== undefined) {
      writes.push(
        writeStorage(
          STORAGE_KEYS.MOMENT_LIKES,
          mergeMomentLikes(current.momentLikes, validatedData.momentLikes)
        )
      );
    }
    if (validatedData.competition !== undefined) {
      writes.push(
        writeStorage(
          STORAGE_KEYS.COMPETITION,
          mergeCompetitionState(current.competition, validatedData.competition)
        )
      );
    }
  }

  const allWritten = writes.every(Boolean);
  return {
    ok: allWritten,
    mode,
    snapshotId: snapshot?.id || null,
    summary: buildUserDataBackupBundle().summary,
    error: allWritten ? null : "Some entries could not be written to browser storage (quota exceeded).",
  };
}

export async function rollbackToSnapshot(snapshotId) {
  const snapshots = await listRecoverySnapshots();
  const target = snapshots.find((s) => s.id === snapshotId) || snapshots[0];
  if (!target?.bundle?.data) {
    return { ok: false, error: "Recovery snapshot not found." };
  }
  const validated = validateBackupPayload(target.bundle);
  if (!validated.ok) {
    return { ok: false, error: "Recovery snapshot failed validation." };
  }
  return restoreUserDataBundle(validated.normalizedData, {
    mode: "replace",
    createBackupSnapshot: false,
  });
}
