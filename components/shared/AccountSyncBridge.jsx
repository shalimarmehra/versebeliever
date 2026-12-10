"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { signIn, signOut, useSession } from "next-auth/react";
import {
  getActiveStorageScope,
  isBrowser,
  setActiveStorageScope,
  subscribeUserDataChanges,
} from "@/lib/storage/localStorage";
import {
  applyAccountWorkspaceData,
  buildUserDataBackupBundle,
} from "@/lib/storage/dataBackup";
import { mergeUserDataBundles } from "@/lib/storage/syncArchitecture";

const AccountContext = createContext({
  user: null,
  status: "unauthenticated",
  isAuthenticated: false,
  syncState: "local",
  lastSyncedAt: null,
  syncError: null,
  syncNow: async () => ({ ok: false }),
  signInWithGoogle: async () => {},
  signOutAccount: async () => {},
});

export function useAccount() {
  return useContext(AccountContext);
}

function guestDataSignature(data) {
  if (!data || typeof data !== "object") return "empty";
  const hasPersonalContent =
    (data.bookmarks?.length || 0) > 0 ||
    Object.keys(data.highlights || {}).length > 0 ||
    (data.notes?.length || 0) > 0 ||
    (data.prayers?.length || 0) > 0 ||
    (data.momentLikes?.length || 0) > 0 ||
    (data.progress?.completedChapters?.length || 0) > 0 ||
    (data.progress?.history?.length || 0) > 0 ||
    (data.memorizeProgress?.masteredIds?.length || 0) > 0 ||
    (data.favoriteBooks?.length || 0) > 0 ||
    Object.keys(data.plans?.plans || {}).length > 0;

  if (!hasPersonalContent) return "empty";
  try {
    return JSON.stringify({
      b: data.bookmarks?.length || 0,
      h: Object.keys(data.highlights || {}).length,
      n: data.notes?.length || 0,
      p: data.prayers?.length || 0,
      l: data.momentLikes?.length || 0,
      c: data.progress?.completedChapters?.length || 0,
      m: data.memorizeProgress?.masteredIds?.length || 0,
      f: data.favoriteBooks?.length || 0,
      pl: Object.keys(data.plans?.plans || {}).length,
      first: [
        data.bookmarks?.[0]?.id,
        data.notes?.[0]?.id,
        data.momentLikes?.[0]?.id,
        data.prayers?.[0]?.id,
      ],
    });
  } catch {
    return String(Date.now());
  }
}

export default function AccountSyncBridge({ children }) {
  const { data: session, status } = useSession();
  const user = session?.user || null;
  const userId = user?.id || null;
  const isAuthenticated = status === "authenticated" && Boolean(userId);

  const [syncState, setSyncState] = useState("local"); // local | syncing | synced | offline | error
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [syncError, setSyncError] = useState(null);

  const activeAccountRef = useRef(null);
  const pushTimerRef = useRef(null);
  const lastSyncedAtRef = useRef(null);

  const performServerSync = useCallback(
    async ({ mode = "push", dataOverride = null } = {}) => {
      if (!isAuthenticated || !userId) {
        return { ok: false, reason: "unauthenticated" };
      }

      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        setSyncState("offline");
        return { ok: false, reason: "offline" };
      }

      setSyncState("syncing");
      setSyncError(null);

      try {
        const payloadData = dataOverride || buildUserDataBackupBundle().data;
        const res = await fetch("/api/user/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode,
            baseUpdatedAt: lastSyncedAtRef.current,
            data: payloadData,
          }),
        });

        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.ok) {
          throw new Error(json?.error || `Sync failed (${res.status})`);
        }

        if (
          json.workspace?.data &&
          (mode === "merge" || json.mergedWithConcurrentUpdate)
        ) {
          applyAccountWorkspaceData(json.workspace.data);
        }

        const syncedIso = json.workspace?.updatedAt || new Date().toISOString();
        lastSyncedAtRef.current = syncedIso;
        setLastSyncedAt(syncedIso);
        setSyncState("synced");
        return { ok: true, workspace: json.workspace };
      } catch (err) {
        setSyncState("error");
        setSyncError(err?.message || "Sync paused — local changes saved safely.");
        return { ok: false, error: err?.message };
      }
    },
    [isAuthenticated, userId]
  );

  // Switch LocalStorage scope and sync workspace when auth status settles
  useEffect(() => {
    if (status === "loading") return undefined;

    if (!isAuthenticated || !userId) {
      if (pushTimerRef.current) {
        clearTimeout(pushTimerRef.current);
        pushTimerRef.current = null;
      }
      activeAccountRef.current = null;
      lastSyncedAtRef.current = null;
      setActiveStorageScope("guest");
      const timer = setTimeout(() => {
        setSyncState("local");
        setLastSyncedAt(null);
        setSyncError(null);
      }, 0);
      return () => clearTimeout(timer);
    }

    if (activeAccountRef.current === userId) {
      return undefined;
    }

    let cancelled = false;
    activeAccountRef.current = userId;

    const hydrateAccount = async () => {
      // Snapshot current guest workspace before isolating into signed-in user scope
      setActiveStorageScope("guest");
      const guestData = buildUserDataBackupBundle().data;
      const guestSig = guestDataSignature(guestData);

      const scope = setActiveStorageScope(userId);
      const accountLocalData = buildUserDataBackupBundle().data;

      const markerKey = `verseflow:guest-import-sig:u:${scope}`;
      let prevGuestSig = null;
      if (isBrowser()) {
        try {
          prevGuestSig = window.localStorage.getItem(markerKey);
        } catch {
          prevGuestSig = null;
        }
      }

      const shouldMergeGuest =
        guestSig !== "empty" && guestSig !== prevGuestSig;

      const initialPayload = shouldMergeGuest
        ? mergeUserDataBundles(accountLocalData, guestData)
        : accountLocalData;

      if (shouldMergeGuest) {
        applyAccountWorkspaceData(initialPayload);
        if (isBrowser()) {
          try {
            window.localStorage.setItem(markerKey, guestSig);
          } catch {
            // Ignore marker write error
          }
        }
      }

      const result = await performServerSync({
        mode: "merge",
        dataOverride: initialPayload,
      });

      if (cancelled) return;
      if (!result.ok && result.reason === "offline") {
        setSyncState("offline");
      }
    };

    const timer = setTimeout(hydrateAccount, 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isAuthenticated, performServerSync, status, userId]);

  // Debounced background push when signed-in user updates bookmarks, likes, notes, prayers, etc.
  useEffect(() => {
    if (!isAuthenticated || !userId) return undefined;

    const unsubscribe = subscribeUserDataChanges(() => {
      if (activeAccountRef.current !== userId || getActiveStorageScope() === "guest") {
        return;
      }
      if (pushTimerRef.current) {
        clearTimeout(pushTimerRef.current);
      }
      pushTimerRef.current = setTimeout(() => {
        pushTimerRef.current = null;
        performServerSync({ mode: "push" });
      }, 900);
    });

    const handleOnline = () => {
      if (activeAccountRef.current === userId) {
        performServerSync({ mode: "merge" });
      }
    };

    window.addEventListener("online", handleOnline);
    return () => {
      unsubscribe();
      window.removeEventListener("online", handleOnline);
      if (pushTimerRef.current) {
        clearTimeout(pushTimerRef.current);
        pushTimerRef.current = null;
      }
    };
  }, [isAuthenticated, performServerSync, userId]);

  const syncNow = useCallback(
    async (mode = "merge") => performServerSync({ mode }),
    [performServerSync]
  );

  const signInWithGoogle = useCallback(async (callbackUrl = "/") => {
    await signIn("google", { callbackUrl });
  }, []);

  const signOutAccount = useCallback(async (callbackUrl = "/") => {
    if (pushTimerRef.current) {
      clearTimeout(pushTimerRef.current);
      pushTimerRef.current = null;
    }
    activeAccountRef.current = null;
    setActiveStorageScope("guest");
    await signOut({ callbackUrl });
  }, []);

  const value = useMemo(
    () => ({
      user,
      status,
      isAuthenticated,
      syncState,
      lastSyncedAt,
      syncError,
      syncNow,
      signInWithGoogle,
      signOutAccount,
    }),
    [
      isAuthenticated,
      lastSyncedAt,
      signInWithGoogle,
      signOutAccount,
      status,
      syncError,
      syncNow,
      syncState,
      user,
    ]
  );

  return (
    <AccountContext.Provider value={value}>{children}</AccountContext.Provider>
  );
}
