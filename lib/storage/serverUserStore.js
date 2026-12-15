import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { mergeUserDataBundles, SYNC_SCHEMA_VERSION } from "@/lib/storage/syncArchitecture";

const USERS_DIR = path.join(process.cwd(), ".data", "users");
const writeQueues = new Map();

function userStorageFilePath(userId) {
  const hash = crypto
    .createHash("sha256")
    .update(String(userId || "").trim().toLowerCase())
    .digest("hex");
  return path.join(USERS_DIR, `${hash}.json`);
}

function withUserWriteLock(userId, task) {
  const key = String(userId || "").trim().toLowerCase();
  const prev = writeQueues.get(key) || Promise.resolve();
  const next = prev.then(task, task);
  writeQueues.set(
    key,
    next.finally(() => {
      if (writeQueues.get(key) === next) {
        writeQueues.delete(key);
      }
    })
  );
  return next;
}

function sanitizeWorkspaceData(raw) {
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  return {
    preferences:
      src.preferences && typeof src.preferences === "object" && !Array.isArray(src.preferences)
        ? src.preferences
        : undefined,
    bookmarks: Array.isArray(src.bookmarks) ? src.bookmarks : [],
    collections: Array.isArray(src.collections) ? src.collections : [],
    highlights:
      src.highlights && typeof src.highlights === "object" && !Array.isArray(src.highlights)
        ? src.highlights
        : {},
    notes: Array.isArray(src.notes) ? src.notes : [],
    progress:
      src.progress && typeof src.progress === "object" && !Array.isArray(src.progress)
        ? src.progress
        : {},
    plans:
      src.plans && typeof src.plans === "object" && !Array.isArray(src.plans)
        ? src.plans
        : {},
    searchHistory: Array.isArray(src.searchHistory) ? src.searchHistory.slice(0, 20) : [],
    favoriteBooks: Array.isArray(src.favoriteBooks) ? src.favoriteBooks : [],
    prayers: Array.isArray(src.prayers) ? src.prayers : [],
    memorizeProgress:
      src.memorizeProgress &&
      typeof src.memorizeProgress === "object" &&
      !Array.isArray(src.memorizeProgress)
        ? src.memorizeProgress
        : {},
    momentLikes: Array.isArray(src.momentLikes) ? src.momentLikes : [],
    competition:
      src.competition && typeof src.competition === "object" && !Array.isArray(src.competition)
        ? src.competition
        : undefined,
  };
}

export async function readUserAccountWorkspace(userId) {
  if (!userId) return null;
  const filePath = userStorageFilePath(userId);
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw);
    return {
      userId: parsed.userId || String(userId),
      email: parsed.email || null,
      name: parsed.name || null,
      syncVersion: parsed.syncVersion || SYNC_SCHEMA_VERSION,
      revision: Number(parsed.revision) || 1,
      updatedAt: parsed.updatedAt || null,
      data: sanitizeWorkspaceData(parsed.data),
    };
  } catch (err) {
    if (err?.code === "ENOENT") {
      return {
        userId: String(userId),
        email: null,
        name: null,
        syncVersion: SYNC_SCHEMA_VERSION,
        revision: 0,
        updatedAt: null,
        data: sanitizeWorkspaceData({}),
      };
    }
    throw err;
  }
}

export async function mergeAndSaveUserWorkspace(
  userId,
  incomingData,
  { mode = "merge", baseUpdatedAt = null, profile = null } = {}
) {
  if (!userId) {
    throw new Error("Missing userId for workspace save.");
  }

  return withUserWriteLock(userId, async () => {
    await fs.mkdir(USERS_DIR, { recursive: true });
    const filePath = userStorageFilePath(userId);
    const existing = await readUserAccountWorkspace(userId);
    const cleanIncoming = sanitizeWorkspaceData(incomingData);

    const serverTs = existing?.updatedAt ? new Date(existing.updatedAt).getTime() : 0;
    const baseTs = baseUpdatedAt ? new Date(baseUpdatedAt).getTime() : 0;
    const serverHasNewerChanges = serverTs > 0 && baseTs > 0 && serverTs > baseTs;

    let nextData;
    let mergedWithConcurrentUpdate = false;

    if (mode === "push" && !serverHasNewerChanges && existing.revision > 0) {
      nextData = cleanIncoming;
    } else if (mode === "push" && serverHasNewerChanges) {
      nextData = mergeUserDataBundles(existing.data, cleanIncoming);
      mergedWithConcurrentUpdate = true;
    } else {
      nextData = mergeUserDataBundles(existing.data, cleanIncoming);
      mergedWithConcurrentUpdate = true;
    }

    const nowIso = new Date().toISOString();
    const record = {
      userId: String(userId),
      email: profile?.email || existing.email || null,
      name: profile?.name || existing.name || null,
      syncVersion: SYNC_SCHEMA_VERSION,
      revision: (Number(existing.revision) || 0) + 1,
      updatedAt: nowIso,
      data: sanitizeWorkspaceData(nextData),
    };

    const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tempPath, JSON.stringify(record), "utf8");
    await fs.rename(tempPath, filePath);

    return {
      ...record,
      mergedWithConcurrentUpdate,
    };
  });
}
