"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { SessionProvider } from "next-auth/react";
import { Check, WifiOff, X } from "lucide-react";
import AccountSyncBridge from "@/components/shared/AccountSyncBridge";
import ScrollToTopButton from "@/components/shared/ScrollToTopButton";
import { useTheme } from "@/hooks/useTheme";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { subscribeStorageErrors } from "@/lib/storage/localStorage";
import { fetchTranslations } from "@/lib/bible/bibleProvider";
import { getLocalDateStamp } from "@/lib/utils/verseKey";
import { parseReminderTime, showGentleReminderNotification } from "@/lib/utils/reminders";

const SearchOverlay = dynamic(() => import("@/components/navigation/SearchOverlay"), {
  ssr: false,
});
const BookChapterSelector = dynamic(
  () => import("@/components/navigation/BookChapterSelector"),
  { ssr: false }
);
const NoteEditorModal = dynamic(() => import("@/components/notes/NoteEditorModal"), {
  ssr: false,
});
const VerseCardModal = dynamic(() => import("@/components/verses/VerseCardModal"), {
  ssr: false,
});

const AppContext = createContext(null);

export function useAppShell() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useAppShell must be used inside AppProviders");
  }
  return ctx;
}

export function MainShell({ children }) {
  const pathname = usePathname();
  const isMoments =
    pathname === "/moments" ||
    pathname?.startsWith("/moments/");
  return (
    <main className={isMoments ? "" : "pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-12"}>
      {children}
    </main>
  );
}

export function AppProviders({ children }) {
  useTheme();
  const { preferences } = useReadingPreferences();
  const { isOnline } = useNetworkStatus();
  const pathname = usePathname();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInitialQuery, setSearchInitialQuery] = useState("");
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [selectorTarget, setSelectorTarget] = useState(null);
  const [noteTarget, setNoteTarget] = useState(null); // { verse, existingNote }
  const [cardTarget, setCardTarget] = useState(null); // { verses, reference }
  const [toast, setToast] = useState(null);
  const [offlineDismissed, setOfflineDismissed] = useState(false);
  const toastTimerRef = useRef(null);
  const previousFocusRef = useRef(null);
  const wasOfflineRef = useRef(false);

  const captureFocusOrigin = useCallback(() => {
    if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
      previousFocusRef.current = document.activeElement;
    }
  }, []);

  const restoreFocusOrigin = useCallback(() => {
    const el = previousFocusRef.current;
    previousFocusRef.current = null;
    if (el && el.isConnected && typeof el.focus === "function") {
      setTimeout(() => el.focus(), 10);
    }
  }, []);

  const showToast = useCallback((message, tone = "default") => {
    if (!message) return;
    setToast({ id: Date.now(), message, tone });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Notify cleanly on storage quota/corruption events and reconnect transitions
  useEffect(() => {
    return subscribeStorageErrors((detail) => {
      if (detail?.reason === "quota_exceeded") {
        showToast("Browser storage limit reached — export a backup in Settings");
      } else if (detail?.reason === "parse_error") {
        showToast("Corrupted storage entry quarantined cleanly for safety");
      }
    });
  }, [showToast]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      wasOfflineRef.current = true;
    }
    const handleOffline = () => {
      wasOfflineRef.current = true;
      setOfflineDismissed(false);
    };
    const handleOnline = () => {
      if (wasOfflineRef.current) {
        wasOfflineRef.current = false;
        showToast("Back online");
      }
    };
    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, [showToast]);

  // Register lightweight runtime Service Worker only in production
  useEffect(() => {
    if (
      process.env.NODE_ENV === "production" &&
      typeof window !== "undefined" &&
      "serviceWorker" in navigator
    ) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  // Warm translations metadata quietly during browser idle so picker modals open instantly
  useEffect(() => {
    if (typeof window === "undefined") return;
    const warm = () => {
      fetchTranslations({ sourceMode: preferences.dataSourceMode || "auto" }).catch(() => {});
    };
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(warm, { timeout: 2000 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(warm, 1200);
    return () => clearTimeout(timer);
  }, [preferences.dataSourceMode]);

  // Global Cmd+K / Ctrl+K shortcut for Search
  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (event.key === "Escape") {
        if (cardTarget) {
          event.stopImmediatePropagation();
          setCardTarget(null);
          restoreFocusOrigin();
        } else if (noteTarget) {
          event.stopImmediatePropagation();
          setNoteTarget(null);
          restoreFocusOrigin();
        } else if (selectorOpen) {
          event.stopImmediatePropagation();
          setSelectorOpen(false);
          restoreFocusOrigin();
        } else if (searchOpen) {
          event.stopImmediatePropagation();
          setSearchOpen(false);
          restoreFocusOrigin();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [cardTarget, noteTarget, restoreFocusOrigin, searchOpen, selectorOpen]);

  // Subtle in-app reminder notification when enabled and tab is active at reminder time
  useEffect(() => {
    if (!preferences.reminderEnabled || typeof window === "undefined") return;

    const checkReminder = () => {
      const now = new Date();
      const today = getLocalDateStamp(now);
      const { hour, minute } = parseReminderTime(preferences.reminderTime);
      const nowMinutes = now.getHours() * 60 + now.getMinutes();
      const targetMinutes = hour * 60 + minute;

      if (nowMinutes >= targetMinutes && nowMinutes <= targetMinutes + 5) {
        try {
          const storageKey = "verseflow:reminder-fired-date";
          if (window.localStorage.getItem(storageKey) === today) return;
          window.localStorage.setItem(storageKey, today);
        } catch {
          // Ignore storage error
        }
        const msg = preferences.reminderLabel || "Time for quiet Scripture reading";
        showGentleReminderNotification(msg);
        showToast(msg);
      }
    };

    const timer = setInterval(checkReminder, 30000);
    const initTimer = setTimeout(checkReminder, 2000);
    return () => {
      clearInterval(timer);
      clearTimeout(initTimer);
    };
  }, [preferences.reminderEnabled, preferences.reminderLabel, preferences.reminderTime, showToast]);

  const openSearch = useCallback(
    (initialQuery = "") => {
      captureFocusOrigin();
      setSearchInitialQuery(typeof initialQuery === "string" ? initialQuery : "");
      setSearchOpen(true);
    },
    [captureFocusOrigin]
  );

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    setSearchInitialQuery("");
    restoreFocusOrigin();
  }, [restoreFocusOrigin]);

  const openBookSelector = useCallback(
    (initial = null) => {
      captureFocusOrigin();
      setSelectorTarget(initial);
      setSelectorOpen(true);
    },
    [captureFocusOrigin]
  );

  const closeBookSelector = useCallback(() => {
    setSelectorOpen(false);
    restoreFocusOrigin();
  }, [restoreFocusOrigin]);

  const openNoteModal = useCallback(
    (verse, existingNote = null) => {
      captureFocusOrigin();
      setNoteTarget({ verse, existingNote });
    },
    [captureFocusOrigin]
  );

  const closeNoteModal = useCallback(() => {
    setNoteTarget(null);
    restoreFocusOrigin();
  }, [restoreFocusOrigin]);

  const openVerseCardModal = useCallback(
    (verses, reference, options = {}) => {
      const list = Array.isArray(verses) ? verses : [verses];
      if (!list.length || !list[0]) return;
      captureFocusOrigin();
      setCardTarget({
        verses: list,
        reference: reference || list[0].reference,
        defaultTemplateId: options?.defaultTemplateId || null,
        defaultFormatId: options?.defaultFormatId || null,
        defaultGreeting: options?.defaultGreeting || null,
      });
    },
    [captureFocusOrigin]
  );

  const closeVerseCardModal = useCallback(() => {
    setCardTarget(null);
    restoreFocusOrigin();
  }, [restoreFocusOrigin]);

  const isReaderRoute = pathname?.startsWith("/read");
  const isDistractionFree = Boolean(isReaderRoute && preferences.distractionFree);

  const contextValue = useMemo(
    () => ({
      openSearch,
      closeSearch,
      openBookSelector,
      closeBookSelector,
      openNoteModal,
      closeNoteModal,
      openVerseCardModal,
      closeVerseCardModal,
      showToast,
      isDistractionFree,
      isOnline,
    }),
    [
      openSearch,
      closeSearch,
      openBookSelector,
      closeBookSelector,
      openNoteModal,
      closeNoteModal,
      openVerseCardModal,
      closeVerseCardModal,
      showToast,
      isDistractionFree,
      isOnline,
    ]
  );

  return (
    <SessionProvider basePath="/api/auth" refetchOnWindowFocus={false}>
      <AccountSyncBridge>
        <AppContext.Provider value={contextValue}>
          {children}

      {!isOnline && !offlineDismissed && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-6 left-4 sm:left-6 z-40 vf-animate-pop flex items-center gap-2 rounded-full border border-[var(--vf-gold)]/55 vf-glass px-3.5 py-2 text-xs text-[var(--vf-text)] shadow-[var(--vf-shadow-soft)] max-w-[calc(100vw-2rem)]"
        >
          <WifiOff className="h-3.5 w-3.5 text-[var(--vf-gold)] shrink-0" />
          <span className="truncate">Offline — reading cached Scripture &amp; local library</span>
          <button
            type="button"
            onClick={() => setOfflineDismissed(true)}
            aria-label="Dismiss offline status"
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {searchOpen && (
        <SearchOverlay initialQuery={searchInitialQuery} onClose={closeSearch} />
      )}
      {selectorOpen && (
        <BookChapterSelector
          initialBookId={selectorTarget?.bookId}
          initialChapter={selectorTarget?.chapter}
          onClose={closeBookSelector}
        />
      )}
      {noteTarget && (
        <NoteEditorModal
          verse={noteTarget.verse}
          existingNote={noteTarget.existingNote}
          onClose={closeNoteModal}
        />
      )}
      {cardTarget && (
        <VerseCardModal
          verses={cardTarget.verses}
          reference={cardTarget.reference}
          defaultTemplateId={cardTarget.defaultTemplateId}
          defaultFormatId={cardTarget.defaultFormatId}
          defaultGreeting={cardTarget.defaultGreeting}
          onClose={closeVerseCardModal}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-6 left-1/2 -translate-x-1/2 z-50 vf-animate-pop flex items-center gap-2.5 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full vf-glass shadow-[var(--vf-shadow-float)] text-xs sm:text-sm font-medium text-[var(--vf-text)] max-w-[calc(100vw-2rem)]"
        >
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)]">
            <Check className="h-3 w-3" />
          </span>
          <span className="truncate">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="ml-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)] transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <ScrollToTopButton
        hidden={Boolean(searchOpen || selectorOpen || noteTarget || cardTarget)}
        isDistractionFree={isDistractionFree}
      />
        </AppContext.Provider>
      </AccountSyncBridge>
    </SessionProvider>
  );
}
