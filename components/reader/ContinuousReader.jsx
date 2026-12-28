"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Globe,
  Loader2,
  Settings,
} from "lucide-react";
import { getBookById } from "@/data/bibleBooks";
import {
  getAdjacentChapterTarget,
  getLocalChapter,
  getNextAvailableSampleChapter,
  loadChapter,
  prefetchChapter,
} from "@/lib/bible/bibleProvider";
import {
  DEFAULT_TRANSLATION_ID,
  HINDI_TRANSLATION_ID,
  getTranslationMeta,
  resolveTranslationId,
} from "@/lib/bible/bibleTranslations";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useReadingProgress } from "@/hooks/useReadingProgress";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useHighlights } from "@/hooks/useHighlights";
import { useNotes } from "@/hooks/useNotes";
import { useAppShell } from "@/components/shared/AppContext";
import { copyToClipboard, shareContent } from "@/lib/utils/share";
import { formatSelectionReference } from "@/lib/utils/verseKey";
import ReaderToolbar from "@/components/reader/ReaderToolbar";
import ChapterSection from "@/components/reader/ChapterSection";
import VerseActionBar from "@/components/verses/VerseActionBar";

const VerseDetailsModal = dynamic(
  () => import("@/components/verses/VerseDetailsModal"),
  { ssr: false }
);
const ReaderAudioBar = dynamic(
  () => import("@/components/reader/ReaderAudioBar"),
  { ssr: false }
);
const ParallelCompareModal = dynamic(
  () => import("@/components/verses/ParallelCompareModal"),
  { ssr: false }
);

export default function ContinuousReader() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const { preferences, updatePreference } = useReadingPreferences();
  const {
    lastRead,
    hydrated: progressHydrated,
    recordReadingPosition,
    markChapterCompleted,
    isChapterCompleted,
  } = useReadingProgress();
  const { isBookmarked, addBookmark, removeBookmark } = useBookmarks();
  const { getHighlight, setHighlight, removeHighlight } = useHighlights();
  const { hasNotesForVerse, getNotesForVerse } = useNotes();
  const { openNoteModal, openVerseCardModal, openBookSelector, showToast, isOnline } =
    useAppShell();

  const paramBook = searchParams.get("book");
  const paramChapter = searchParams.get("chapter");
  const paramVerse = searchParams.get("verse");

  const initialBookId =
    (paramBook && getBookById(paramBook)?.id) ||
    (progressHydrated && lastRead?.bookId) ||
    "john";

  const parsedParamCh = Number(paramChapter);
  const initialChapter =
    (paramBook && parsedParamCh >= 1 ? parsedParamCh : null) ||
    (progressHydrated && lastRead?.chapter) ||
    1;

  const parsedParamV = Number(paramVerse);
  const initialVerse =
    (paramBook && parsedParamV >= 1 ? parsedParamV : null) ||
    (progressHydrated && !paramBook && lastRead?.verse ? lastRead.verse : null) ||
    1;

  const [sections, setSections] = useState([]);
  const [streamStatus, setStreamStatus] = useState("loading"); // loading | ok | not_in_sample | error
  const [unavailableMeta, setUnavailableMeta] = useState(null);
  const [loadingNext, setLoadingNext] = useState(false);
  const [loadingPrev, setLoadingPrev] = useState(false);
  const [endBoundary, setEndBoundary] = useState(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const activeTranslationId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });
  const activeTranslationMeta = getTranslationMeta(activeTranslationId);
  const activeSourceMode = preferences.dataSourceMode || "auto";
  const showHindiChapters = preferences.showHindiInChapters !== false;
  const isPrimaryHindi = activeTranslationId === HINDI_TRANSLATION_ID;
  const companionTxId = isPrimaryHindi ? DEFAULT_TRANSLATION_ID : HINDI_TRANSLATION_ID;

  const [activePosition, setActivePosition] = useState({
    book: getBookById(initialBookId),
    chapter: initialChapter,
    verse: initialVerse,
  });
  const [scrollProgress, setScrollProgress] = useState(0);
  const [highlightedVerseKey, setHighlightedVerseKey] = useState(null);
  const [selectedVersesMap, setSelectedVersesMap] = useState({});
  const [detailsVerse, setDetailsVerse] = useState(null);
  const [audioSession, setAudioSession] = useState(null);
  const [audioActiveVerse, setAudioActiveVerse] = useState(null);
  const [audioSettings, setAudioSettings] = useState({
    speedIdx: 1,
    bilingual: false,
    autoNext: true,
    sleepPreset: "off",
    sleepEndsAt: null,
  });
  const [compareTarget, setCompareTarget] = useState(null);
  const [companionChapters, setCompanionChapters] = useState({});

  const streamContainerRef = useRef(null);
  const bottomSentinelRef = useRef(null);
  const pendingScrollRestoreRef = useRef(null);
  const lastRecordedRef = useRef("");
  const pendingTargetVerseRef = useRef(null);
  const selfSyncedCoordRef = useRef(null);
  const hydratedCompanionRef = useRef(new Set());
  const activePositionRef = useRef(activePosition);
  useEffect(() => {
    activePositionRef.current = activePosition;
  }, [activePosition]);

  const scrollToVerseElement = useCallback((bookId, chapter, verseNum, behavior = "smooth") => {
    if (!verseNum || verseNum <= 1) return;
    const elId = `verse-${bookId}-${chapter}-${verseNum}`;
    const el = document.getElementById(elId);
    if (el) {
      el.scrollIntoView({ behavior, block: "center" });
      const activeSection = sections.find(
        (s) => s.book.id === bookId && s.chapter === chapter
      );
      const matchedVerse = activeSection?.verses?.find((v) => v.verse === verseNum);
      const key = matchedVerse?.key || `${activeTranslationId}:${bookId}:${chapter}:${verseNum}`;
      setHighlightedVerseKey(key);
      setTimeout(() => {
        setHighlightedVerseKey((prev) => (prev === key ? null : prev));
      }, 2400);
    }
  }, [activeTranslationId, sections]);

  // Load initial chapter whenever URL query params, active translation, source mode, or retry nonce change
  useEffect(() => {
    if (!progressHydrated && !paramBook) return;

    let cancelled = false;
    const targetBookId = initialBookId;
    const targetChapter = initialChapter;
    const targetVerse =
      paramVerse
        ? initialVerse
        : activePositionRef.current?.book?.id === targetBookId &&
          activePositionRef.current?.chapter === targetChapter &&
          activePositionRef.current?.verse > 1
        ? activePositionRef.current.verse
        : initialVerse;

    const targetCoord = `${targetBookId}:${targetChapter}:${activeTranslationId}:${activeSourceMode}`;
    if (selfSyncedCoordRef.current === targetCoord && !paramVerse && reloadNonce === 0) {
      selfSyncedCoordRef.current = null;
      return;
    }

    // If requested chapter is already in the active scroll stream in the SAME translation & source mode
    const alreadyLoaded = sections.find(
      (s) =>
        s.book.id === targetBookId &&
        s.chapter === targetChapter &&
        (s.translationId || DEFAULT_TRANSLATION_ID) === activeTranslationId &&
        s._loadedSourceMode === activeSourceMode &&
        reloadNonce === 0
    );
    if (alreadyLoaded) {
      if (targetVerse > 1) {
        setTimeout(() => scrollToVerseElement(targetBookId, targetChapter, targetVerse), 0);
      } else {
        const chEl = document.querySelector(
          `[data-chapter-section="${targetBookId}:${targetChapter}"]`
        );
        if (chEl) chEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      return;
    }

    async function initLoad() {
      setStreamStatus("loading");
      setUnavailableMeta(null);
      setEndBoundary(null);
      setSelectedVersesMap({});

      const res = await loadChapter(targetBookId, targetChapter, {
        translation: activeTranslationId,
        sourceMode: activeSourceMode,
        bypassCache: reloadNonce > 0,
      });
      if (cancelled) return;

      if (res.status === "ok") {
        const key = `${res.book.id}:${res.chapter}:${activeTranslationId}`;
        setSections([{ key, ...res, _loadedSourceMode: activeSourceMode }]);
        setActivePosition({
          book: res.book,
          chapter: res.chapter,
          verse: targetVerse || 1,
        });
        setStreamStatus("ok");
        pendingTargetVerseRef.current =
          targetVerse > 1
            ? { bookId: res.book.id, chapter: res.chapter, verse: targetVerse }
            : null;
        if (targetVerse <= 1) {
          window.scrollTo({ top: 0, behavior: "instant" });
        }

        // Warm adjacent next chapter quietly when online without blocking initial render
        const adjNext = getAdjacentChapterTarget(res.book.id, res.chapter, "next", {
          translation: activeTranslationId,
          sourceMode: activeSourceMode,
        });
        if (adjNext?.canLoad && isOnline) {
          prefetchChapter(adjNext.bookId, adjNext.chapter, {
            translation: activeTranslationId,
            sourceMode: activeSourceMode,
          });
          if (showHindiChapters) {
            prefetchChapter(adjNext.bookId, adjNext.chapter, {
              translation: companionTxId,
              sourceMode: activeSourceMode === "local" ? "local" : "auto",
            });
          }
        }
      } else {
        setSections([]);
        setUnavailableMeta(res);
        setActivePosition({
          book: res.book || getBookById(targetBookId),
          chapter: targetChapter,
          verse: 1,
        });
        setStreamStatus(res.status === "not_in_sample" ? "not_in_sample" : "error");
      }
    }

    initLoad();
    return () => {
      cancelled = true;
    };
    // Intentionally keyed on route coordinates, translation, source mode, and retry trigger
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialBookId, initialChapter, initialVerse, paramBook, paramChapter, paramVerse, progressHydrated, activeTranslationId, activeSourceMode, reloadNonce]);

  // Auto-recover chapter stream cleanly if connection restores after an offline failure
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleOnline = () => {
      if (streamStatus === "error" && unavailableMeta?.offline) {
        setReloadNonce((n) => n + 1);
      }
      hydratedCompanionRef.current.clear();
      setCompanionChapters((prev) =>
        Object.fromEntries(
          Object.entries(prev).filter(([, entry]) => entry?.status === "ok")
        )
      );
    };
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, [streamStatus, unavailableMeta?.offline]);

  // Hydrate bilingual Hindi (IRV) or English (WEB) companion chapters smoothly
  useEffect(() => {
    if (!showHindiChapters || sections.length === 0) return undefined;

    const candidates = [];
    for (const sec of sections) {
      const key = `${companionTxId}:${sec.book.id}:${sec.chapter}`;
      if (hydratedCompanionRef.current.has(key) || companionChapters[key]) continue;

      const syncHit = getLocalChapter(sec.book.id, sec.chapter, companionTxId, {
        skipCustom: true,
      });
      if (syncHit?.verses?.length > 0) {
        hydratedCompanionRef.current.add(key);
        continue;
      }
      candidates.push({ bookId: sec.book.id, chapter: sec.chapter, key });
    }

    if (candidates.length === 0) return undefined;

    let cancelled = false;
    let completed = false;
    const hydratedSet = hydratedCompanionRef.current;
    const requestedKeys = candidates.map((c) => c.key);
    for (const key of requestedKeys) {
      hydratedSet.add(key);
    }

    Promise.all(
      candidates.map((c) =>
        loadChapter(c.bookId, c.chapter, {
          translation: companionTxId,
          sourceMode: activeSourceMode === "local" ? "local" : "auto",
        }).then((res) => ({ key: c.key, res }))
      )
    ).then((results) => {
      if (cancelled) return;
      completed = true;
      const patch = {};
      for (const { key, res } of results) {
        if (res?.status === "ok" && Array.isArray(res.verses) && res.verses.length > 0) {
          patch[key] = {
            status: "ok",
            verses: res.verses,
            translation: res.translation || (isPrimaryHindi ? "WEB" : "IRV"),
          };
        } else {
          patch[key] = { status: "unavailable" };
        }
      }
      if (Object.keys(patch).length > 0) {
        setCompanionChapters((prev) => ({ ...prev, ...patch }));
      }
    });

    return () => {
      cancelled = true;
      if (!completed) {
        for (const key of requestedKeys) {
          hydratedSet.delete(key);
        }
      }
    };
  }, [
    activeSourceMode,
    companionChapters,
    companionTxId,
    isPrimaryHindi,
    sections,
    showHindiChapters,
  ]);

  // Scroll to specific verse once initial section renders (instant restore avoids multi-screen jump)
  useEffect(() => {
    const target = pendingTargetVerseRef.current;
    if (!target || streamStatus !== "ok") return;
    const timer = setTimeout(() => {
      scrollToVerseElement(target.bookId, target.chapter, target.verse, "instant");
      pendingTargetVerseRef.current = null;
    }, 60);
    return () => clearTimeout(timer);
  }, [sections, streamStatus, scrollToVerseElement]);

  // Preserve exact scroll position after prepending a previous chapter above
  useLayoutEffect(() => {
    const pending = pendingScrollRestoreRef.current;
    if (!pending || !streamContainerRef.current) return;
    const newHeight = streamContainerRef.current.scrollHeight;
    const delta = newHeight - pending.prevHeight;
    if (delta > 0) {
      window.scrollTo({
        top: pending.prevScrollY + delta,
        behavior: "instant",
      });
    }
    pendingScrollRestoreRef.current = null;
  }, [sections]);

  // Load Previous Chapter seamlessly at top of stream
  const handleLoadPrevChapter = useCallback(async () => {
    if (loadingPrev || sections.length === 0) return;
    const first = sections[0];
    const target = getAdjacentChapterTarget(first.book.id, first.chapter, "prev", {
      translation: activeTranslationId,
      sourceMode: activeSourceMode,
    });
    if (!target) return;

    if (!target.canLoad) {
      const sampleFallback = getNextAvailableSampleChapter(
        first.book.id,
        first.chapter,
        "prev"
      );
      if (sampleFallback) {
        router.push(`/read?book=${sampleFallback.bookId}&chapter=${sampleFallback.chapter}`);
      }
      return;
    }

    setLoadingPrev(true);
    const res = await loadChapter(target.bookId, target.chapter, {
      translation: activeTranslationId,
      sourceMode: activeSourceMode,
    });
    setLoadingPrev(false);

    if (res.status === "ok" && streamContainerRef.current) {
      pendingScrollRestoreRef.current = {
        prevHeight: streamContainerRef.current.scrollHeight,
        prevScrollY: window.scrollY,
      };
      setSections((prev) => {
        const key = `${res.book.id}:${res.chapter}:${activeTranslationId}`;
        if (prev.some((s) => s.key === key)) return prev;
        return [{ key, ...res, _loadedSourceMode: activeSourceMode }, ...prev];
      });
    } else if (res.status === "error") {
      showToast(res.error || "Could not load previous chapter");
    }
  }, [
    activeSourceMode,
    activeTranslationId,
    loadingPrev,
    router,
    sections,
    showToast,
  ]);

  // Append Next Chapter seamlessly at bottom of stream
  const handleLoadNextChapter = useCallback(async () => {
    if (loadingNext || sections.length === 0) return;
    const last = sections[sections.length - 1];
    const target = getAdjacentChapterTarget(last.book.id, last.chapter, "next", {
      translation: activeTranslationId,
      sourceMode: activeSourceMode,
    });
    if (!target) {
      setEndBoundary({ type: "end_of_bible" });
      return;
    }

    if (!target.canLoad) {
      const nextSample = getNextAvailableSampleChapter(
        last.book.id,
        last.chapter,
        "next"
      );
      setEndBoundary({
        type: "sample_boundary",
        missingBook: target.book,
        missingChapter: target.chapter,
        nextSample,
      });
      return;
    }

    setLoadingNext(true);
    setEndBoundary(null);
    const res = await loadChapter(target.bookId, target.chapter, {
      translation: activeTranslationId,
      sourceMode: activeSourceMode,
    });
    setLoadingNext(false);

    if (res.status === "ok") {
      setSections((prev) => {
        const key = `${res.book.id}:${res.chapter}:${activeTranslationId}`;
        if (prev.some((s) => s.key === key)) return prev;
        return [...prev, { key, ...res, _loadedSourceMode: activeSourceMode }];
      });

      const upcoming = getAdjacentChapterTarget(res.book.id, res.chapter, "next", {
        translation: activeTranslationId,
        sourceMode: activeSourceMode,
      });
      if (upcoming?.canLoad) {
        prefetchChapter(upcoming.bookId, upcoming.chapter, {
          translation: activeTranslationId,
          sourceMode: activeSourceMode,
        });
        if (showHindiChapters) {
          prefetchChapter(upcoming.bookId, upcoming.chapter, {
            translation: companionTxId,
            sourceMode: activeSourceMode === "local" ? "local" : "auto",
          });
        }
      }
    } else {
      setEndBoundary({
        type: "error",
        message: res.error || "Could not load the next chapter.",
      });
    }
  }, [
    activeSourceMode,
    activeTranslationId,
    companionTxId,
    loadingNext,
    sections,
    showHindiChapters,
  ]);

  // IntersectionObserver for Continuous Scrolling
  useEffect(() => {
    if (!preferences.autoLoadNextChapter || streamStatus !== "ok" || endBoundary) {
      return;
    }
    const sentinel = bottomSentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          handleLoadNextChapter();
        }
      },
      { rootMargin: "420px 0px" }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [endBoundary, handleLoadNextChapter, preferences.autoLoadNextChapter, streamStatus]);

  // Track active-chapter reading progress & current focal verse/chapter smoothly
  useEffect(() => {
    if (sections.length === 0) return;

    let rafId = null;
    const updatePositionOnScroll = () => {
      rafId = null;

      // Narrow lookup to the chapter section enclosing the upper-third focal reading band
      const focalY = window.innerHeight * 0.28;
      const chapterEls = document.querySelectorAll("[data-chapter-section]");
      let activeSectionEl = null;
      for (const chEl of chapterEls) {
        const rect = chEl.getBoundingClientRect();
        if (rect.top <= focalY && rect.bottom >= focalY) {
          activeSectionEl = chEl;
          break;
        }
        if (rect.top > focalY && !activeSectionEl) {
          activeSectionEl = chEl;
          break;
        }
      }

      const verseEls = activeSectionEl
        ? activeSectionEl.querySelectorAll("[data-verse-observer]")
        : document.querySelectorAll("[data-verse-observer]");
      let bestMatch = null;
      let bestDist = Infinity;

      for (const el of verseEls) {
        const rect = el.getBoundingClientRect();
        if (rect.bottom < 60) continue;
        if (rect.top > window.innerHeight) break;
        const dist = Math.abs(rect.top - focalY);
        if (dist < bestDist) {
          bestDist = dist;
          bestMatch = el.getAttribute("data-verse-observer");
        }
      }

      if (bestMatch) {
        const [bId, chStr, vStr] = bestMatch.split(":");
        const ch = Number(chStr);
        const v = Number(vStr);
        const book = getBookById(bId);
        if (book) {
          setActivePosition((prev) => {
            if (
              prev.book?.id === book.id &&
              prev.chapter === ch &&
              prev.verse === v
            ) {
              return prev;
            }
            return { book, chapter: ch, verse: v };
          });

          // Calculate progress within ONLY the active chapter so appending new chapters never jumps progress backward
          const chEl =
            activeSectionEl &&
            activeSectionEl.getAttribute("data-chapter-section") === `${bId}:${ch}`
              ? activeSectionEl
              : document.querySelector(`[data-chapter-section="${bId}:${ch}"]`);
          if (chEl) {
            const rect = chEl.getBoundingClientRect();
            const readableSpan = Math.max(rect.height - window.innerHeight * 0.45, 1);
            const passed = Math.max(focalY - rect.top, 0);
            setScrollProgress(Math.min(Math.max(passed / readableSpan, 0.02), 1));
          } else {
            const matchedSec = sections.find(
              (s) => s.book.id === bId && s.chapter === ch
            );
            const totalV = matchedSec?.verses?.length || 1;
            setScrollProgress(Math.min(Math.max(v / totalV, 0.02), 1));
          }
        }
      }
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updatePositionOnScroll);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    updatePositionOnScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [sections]);

  // Debounced LocalStorage progress recording & clean URL sync
  useEffect(() => {
    if (!progressHydrated || !activePosition.book || streamStatus !== "ok") return;
    const signature = `${activeTranslationId}:${activePosition.book.id}:${activePosition.chapter}:${activePosition.verse}`;
    if (lastRecordedRef.current === signature) return;

    const timer = setTimeout(() => {
      lastRecordedRef.current = signature;
      recordReadingPosition({
        translationId: activeTranslationId,
        translation: activeTranslationMeta?.abbreviation || "WEB",
        bookId: activePosition.book.id,
        bookName: activePosition.book.name,
        chapter: activePosition.chapter,
        verse: activePosition.verse,
      });

      const nextUrl = `/read?book=${activePosition.book.id}&chapter=${activePosition.chapter}`;
      if (window.location.pathname === "/read") {
        const currentSearch = window.location.search;
        const targetSearch = `?book=${activePosition.book.id}&chapter=${activePosition.chapter}`;
        if (currentSearch !== targetSearch) {
          selfSyncedCoordRef.current = `${activePosition.book.id}:${activePosition.chapter}:${activeTranslationId}:${activeSourceMode}`;
          window.history.replaceState(null, "", nextUrl);
        }
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [
    activePosition,
    activeSourceMode,
    activeTranslationId,
    activeTranslationMeta?.abbreviation,
    progressHydrated,
    recordReadingPosition,
    streamStatus,
  ]);

  // Verse selection helpers
  const selectedKeys = useMemo(
    () => new Set(Object.keys(selectedVersesMap)),
    [selectedVersesMap]
  );

  const selectedVerses = useMemo(
    () =>
      Object.values(selectedVersesMap).sort((a, b) => {
        if (a.bookOrder !== b.bookOrder) return a.bookOrder - b.bookOrder;
        if (a.chapter !== b.chapter) return a.chapter - b.chapter;
        return a.verse - b.verse;
      }),
    [selectedVersesMap]
  );

  const toggleSelectVerse = useCallback((verse) => {
    setSelectedVersesMap((prev) => {
      const next = { ...prev };
      if (next[verse.key]) {
        delete next[verse.key];
      } else {
        next[verse.key] = verse;
      }
      return next;
    });
  }, []);

  const clearSelection = useCallback(() => setSelectedVersesMap({}), []);

  // Keyboard shortcuts: Escape clears selection (or exits Focus); F toggles Distraction-Free Focus
  useEffect(() => {
    const onKeyDown = (e) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }
      if (e.key === "Escape") {
        if (selectedVerses.length > 0) {
          clearSelection();
        } else if (preferences.distractionFree) {
          updatePreference("distractionFree", false);
        }
      } else if (e.key.toLowerCase() === "f") {
        updatePreference("distractionFree", !preferences.distractionFree);
      } else if (e.key.toLowerCase() === "g") {
        e.preventDefault();
        openBookSelector({
          bookId: activePosition.book?.id || initialBookId,
          chapter: activePosition.chapter || initialChapter,
        });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activePosition.book?.id,
    activePosition.chapter,
    clearSelection,
    initialBookId,
    initialChapter,
    openBookSelector,
    preferences.distractionFree,
    selectedVerses.length,
    updatePreference,
  ]);

  const isAllBookmarked = useMemo(
    () =>
      selectedVerses.length > 0 &&
      selectedVerses.every((v) => isBookmarked(v.key)),
    [isBookmarked, selectedVerses]
  );

  const activeHighlightColor = useMemo(() => {
    if (selectedVerses.length === 0) return null;
    const first = getHighlight(selectedVerses[0].key);
    return first?.color || null;
  }, [getHighlight, selectedVerses]);

  const handleCopyPlain = async () => {
    const txt = selectedVerses.map((v) => v.text).join(" ");
    const ok = await copyToClipboard(txt);
    if (ok) showToast("Copied verse text");
  };

  const activeTxBadge = activeTranslationMeta?.abbreviation || "WEB";

  const handleCopyWithReference = async () => {
    const ref = formatSelectionReference(selectedVerses);
    const txt = `"${selectedVerses.map((v) => v.text).join(" ")}" — ${ref} (${activeTxBadge})`;
    const ok = await copyToClipboard(txt);
    if (ok) showToast(`Copied ${ref}`);
  };

  const handleToggleSelectedBookmarks = () => {
    if (isAllBookmarked) {
      selectedVerses.forEach((v) => removeBookmark(v.key));
      showToast("Removed from bookmarks");
    } else {
      selectedVerses.forEach((v) => addBookmark(v, { collectionId: "favorites" }));
      showToast(`Saved ${formatSelectionReference(selectedVerses)}`);
    }
  };

  const handleSelectHighlight = (colorId) => {
    selectedVerses.forEach((v) => setHighlight(v, colorId));
    showToast("Highlight applied");
  };

  const handleRemoveHighlight = () => {
    selectedVerses.forEach((v) => removeHighlight(v.key));
    showToast("Highlight removed");
  };

  const handleShareSelected = async () => {
    const ref = formatSelectionReference(selectedVerses);
    const txt = `"${selectedVerses.map((v) => v.text).join(" ")}" — ${ref} (${activeTxBadge})`;
    const res = await shareContent({ title: ref, text: txt });
    if (res.ok && res.method === "clipboard") {
      showToast(`Copied ${ref} to share`);
    }
  };

  const handleQuickBookmark = useCallback(
    (verse) => {
      if (isBookmarked(verse.key)) {
        removeBookmark(verse.key);
        showToast("Bookmark removed");
      } else {
        addBookmark(verse, { collectionId: "favorites" });
        showToast(`Saved ${verse.reference}`);
      }
    },
    [addBookmark, isBookmarked, removeBookmark, showToast]
  );

  const handleQuickCopy = useCallback(
    async (verse) => {
      const ok = await copyToClipboard(
        `"${verse.text}" — ${verse.reference} (${verse.translation})`
      );
      if (ok) showToast(`Copied ${verse.reference}`);
    },
    [showToast]
  );

  const handleOpenNote = useCallback(
    (verse) => {
      const existing = getNotesForVerse(verse.key);
      openNoteModal(verse, existing[0] || null);
    },
    [getNotesForVerse, openNoteModal]
  );

  // Explicit Toolbar Prev / Next chapter jumps
  const handleToolbarStep = (direction) => {
    if (!activePosition.book) return;
    const adj = getAdjacentChapterTarget(
      activePosition.book.id,
      activePosition.chapter,
      direction,
      { translation: activeTranslationId, sourceMode: activeSourceMode }
    );
    if (!adj) return;
    if (adj.canLoad) {
      router.push(`/read?book=${adj.bookId}&chapter=${adj.chapter}`);
    } else {
      const fallback = getNextAvailableSampleChapter(
        activePosition.book.id,
        activePosition.chapter,
        direction
      );
      if (fallback) {
        router.push(`/read?book=${fallback.bookId}&chapter=${fallback.chapter}`);
        showToast(`Offline mode: jumped to ${fallback.book.name} ${fallback.chapter}`);
      }
    }
  };

  const handleJumpToVerse = (verseNum) => {
    if (!activePosition.book) return;
    const section = sections.find(
      (s) =>
        s.book.id === activePosition.book.id &&
        s.chapter === activePosition.chapter
    );
    const maxV = section?.verses?.length || 1;
    const clamped = Math.min(Math.max(1, verseNum), maxV);
    scrollToVerseElement(activePosition.book.id, activePosition.chapter, clamped);
  };

  const widthClass = preferences.distractionFree
    ? "w-full max-w-[720px]"
    : preferences.readingWidth === "narrow"
    ? "w-full max-w-[540px]"
    : preferences.readingWidth === "wide"
    ? "w-full max-w-[780px]"
    : "w-full max-w-[650px]";

  const firstSection = sections[0];
  const lastSection = sections[sections.length - 1];

  const prevTarget = firstSection
    ? getAdjacentChapterTarget(firstSection.book.id, firstSection.chapter, "prev", {
        translation: activeTranslationId,
        sourceMode: activeSourceMode,
      })
    : null;

  const nextTarget = lastSection
    ? getAdjacentChapterTarget(lastSection.book.id, lastSection.chapter, "next", {
        translation: activeTranslationId,
        sourceMode: activeSourceMode,
      })
    : null;

  const activeSectionObj = sections.find(
    (s) =>
      s.book.id === activePosition.book?.id &&
      s.chapter === activePosition.chapter
  );

  const handleToggleAudio = useCallback(() => {
    if (audioSession) {
      setAudioSession(null);
      setAudioActiveVerse(null);
      return;
    }
    const target = activeSectionObj || sections[0];
    if (target) {
      setAudioSession({
        section: target,
        startVerseNum: activePosition.verse || 1,
      });
    }
  }, [activePosition.verse, activeSectionObj, audioSession, sections]);

  const handleStartAudioForSection = useCallback((section) => {
    if (!section) return;
    setAudioSession({ section, startVerseNum: 1 });
  }, []);

  const handleUpdateAudioSettings = useCallback((patch) => {
    setAudioSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleAudioAdvanceChapter = useCallback(
    async (completedSection) => {
      if (!completedSection?.book?.id) return;
      const adj = getAdjacentChapterTarget(
        completedSection.book.id,
        completedSection.chapter,
        "next",
        { translation: activeTranslationId, sourceMode: activeSourceMode }
      );
      if (!adj || !adj.canLoad) {
        setAudioSession(null);
        setAudioActiveVerse(null);
        return;
      }
      const existing = sections.find(
        (s) => s.book.id === adj.bookId && s.chapter === adj.chapter
      );
      let nextSec = existing;
      if (!nextSec) {
        const res = await loadChapter(adj.bookId, adj.chapter, {
          translation: activeTranslationId,
          sourceMode: activeSourceMode,
        });
        if (res?.status !== "ok") {
          setAudioSession(null);
          setAudioActiveVerse(null);
          showToast(res?.error || "Could not load next chapter for audio");
          return;
        }
        const key = `${res.book.id}:${res.chapter}:${activeTranslationId}`;
        nextSec = { key, ...res, _loadedSourceMode: activeSourceMode };
        setSections((prev) =>
          prev.some((s) => s.key === key) ? prev : [...prev, nextSec]
        );
      }
      setAudioSession({ section: nextSec, startVerseNum: 1 });
      showToast(`Playing ${nextSec.book.name} ${nextSec.chapter}`);
    },
    [activeSourceMode, activeTranslationId, sections, showToast]
  );

  const audioCompanionSection = useMemo(() => {
    if (!audioSession?.section) return null;
    const sec = audioSession.section;
    const compKey = `${companionTxId}:${sec.book.id}:${sec.chapter}`;
    return (
      companionChapters[compKey] ||
      getLocalChapter(sec.book.id, sec.chapter, companionTxId, { skipCustom: true })
    );
  }, [audioSession, companionChapters, companionTxId]);

  const audioCanGoNextChapter = useMemo(() => {
    if (!audioSession?.section) return false;
    const adj = getAdjacentChapterTarget(
      audioSession.section.book.id,
      audioSession.section.chapter,
      "next",
      { translation: activeTranslationId, sourceMode: activeSourceMode }
    );
    return Boolean(adj?.canLoad);
  }, [activeSourceMode, activeTranslationId, audioSession]);

  const handleOpenCompare = useCallback(
    (section, selectedList = []) => {
      if (!section) return;
      setCompareTarget({
        book: section.book,
        chapter: section.chapter,
        primaryVerses: section.verses,
        selectedVerses: selectedList,
      });
    },
    []
  );

  return (
    <div className="min-h-screen">
      <ReaderToolbar
        activeBook={activePosition.book}
        activeChapter={activePosition.chapter}
        activeVerse={activePosition.verse}
        scrollProgress={scrollProgress}
        verseCountInActiveChapter={activeSectionObj?.verses?.length}
        canGoPrev={Boolean(
          activePosition.book &&
            !(activePosition.book.order === 1 && activePosition.chapter === 1)
        )}
        canGoNext={Boolean(
          activePosition.book &&
            !(
              activePosition.book.order === 66 &&
              activePosition.chapter === activePosition.book.chapters
            )
        )}
        onPrevChapter={() => handleToolbarStep("prev")}
        onNextChapter={() => handleToolbarStep("next")}
        onJumpToVerse={handleJumpToVerse}
        isAudioOpen={Boolean(audioSession)}
        hideMobileBottomDock={selectedVerses.length > 0 || Boolean(audioSession)}
        isActiveChapterCompleted={
          activePosition.book
            ? isChapterCompleted(activePosition.book.id, activePosition.chapter)
            : false
        }
        onToggleActiveChapterCompleted={
          activePosition.book
            ? () =>
                markChapterCompleted(
                  activePosition.book.id,
                  activePosition.chapter,
                  !isChapterCompleted(activePosition.book.id, activePosition.chapter)
                )
            : undefined
        }
        onToggleAudio={sections.length > 0 ? handleToggleAudio : undefined}
        onOpenCompare={
          sections.length > 0
            ? () => handleOpenCompare(activeSectionObj || sections[0], selectedVerses)
            : undefined
        }
      />

      <div className="vf-container pb-44 md:pb-24">
        <div
          ref={streamContainerRef}
          className={`mx-auto ${widthClass} transition-[max-width] duration-300`}
        >
        {/* Editorial Loading Rhythm Placeholder */}
        {streamStatus === "loading" && (
          <div className="py-12 space-y-5 animate-pulse" aria-label="Loading Scripture">
            <div className="h-2.5 w-28 rounded-full bg-[var(--vf-surface)]" />
            <div className="h-9 w-44 rounded-lg bg-[var(--vf-surface)]" />
            <div className="h-px w-full bg-[var(--vf-border)]" />
            <div className="space-y-4 pt-2">
              {Array.from({ length: 7 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <div className="h-4 w-full rounded bg-[var(--vf-surface)]/80" />
                  <div className="h-4 w-4/5 rounded bg-[var(--vf-surface)]/60" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Requested chapter outside sample dataset */}
        {streamStatus === "not_in_sample" && unavailableMeta && (
          <div className="my-12 rounded-3xl vf-card p-7 sm:p-10 text-center space-y-5">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--vf-gold-soft)] text-[var(--vf-gold)]">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[var(--vf-muted)]">
                Bundled Sample Coverage
              </p>
              <h1 className="font-serif-display text-3xl font-medium text-[var(--vf-text)] mt-1">
                {unavailableMeta.book?.name} {unavailableMeta.chapter}
              </h1>
              <p className="mt-2.5 text-sm text-[var(--vf-muted)] max-w-md mx-auto leading-relaxed">
                This chapter is not included in the offline development sample dataset.
                You can read any bundled sample chapter immediately, or connect the
                public-domain World English Bible web source.
              </p>
            </div>

            {unavailableMeta.availableInBook?.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs text-[var(--vf-muted)]">
                  Available chapters in {unavailableMeta.book?.name}:
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {unavailableMeta.availableInBook.map((ch) => (
                    <Link
                      key={ch}
                      href={`/read?book=${unavailableMeta.book.id}&chapter=${ch}`}
                      className="rounded-full border border-[var(--vf-gold)]/50 bg-[var(--vf-surface)] px-3.5 py-1 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                    >
                      Chapter {ch}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => updatePreference("onlineSourceEnabled", true)}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2.5 text-xs font-medium hover:opacity-95 active:scale-[0.98] transition-all"
              >
                <Globe className="h-3.5 w-3.5" />
                Load via Public-Domain WEB Source
              </button>

              {(() => {
                const nextAvail = getNextAvailableSampleChapter(
                  unavailableMeta.book?.id || initialBookId,
                  unavailableMeta.chapter || 1,
                  "next"
                );
                if (!nextAvail) return null;
                return (
                  <Link
                    href={`/read?book=${nextAvail.bookId}&chapter=${nextAvail.chapter}`}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-4 py-2.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.98] transition-all"
                  >
                    <span>
                      Jump to {nextAvail.book.name} {nextAvail.chapter}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                );
              })()}
            </div>
          </div>
        )}

        {/* Network / Translation / Invalid Reference Error State */}
        {streamStatus === "error" && unavailableMeta && (
          <div className="my-12 rounded-3xl vf-card p-7 sm:p-9 text-center space-y-4">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--vf-gold)]">
              {unavailableMeta.code === "OFFLINE_ONLY"
                ? "Offline Mode Active"
                : unavailableMeta.code === "INVALID_TRANSLATION"
                ? "Translation Unavailable"
                : unavailableMeta.code === "MISSING_CHAPTER" ||
                  unavailableMeta.code === "INVALID_BOOK"
                ? "Reference Out of Range"
                : "Scripture Source Unavailable"}
            </p>
            <h1 className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--vf-text)]">
              Could not load {unavailableMeta.book?.name || "passage"}{" "}
              {Number.isFinite(unavailableMeta.chapter) ? unavailableMeta.chapter : ""}
            </h1>
            <p className="text-sm text-[var(--vf-muted)] max-w-md mx-auto leading-relaxed">
              {unavailableMeta.error}
            </p>
            <div className="flex flex-wrap justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setReloadNonce((n) => n + 1)}
                className="min-h-[40px] rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2 text-xs font-medium hover:opacity-95 transition-opacity"
              >
                Retry Loading
              </button>
              {activeTranslationId !== DEFAULT_TRANSLATION_ID && (
                <button
                  type="button"
                  onClick={() => {
                    updatePreference("translation", DEFAULT_TRANSLATION_ID);
                    showToast("Switched to World English Bible (Local WEB)");
                  }}
                  className="min-h-[40px] rounded-full border border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] px-4 py-2 text-xs font-medium text-[var(--vf-text)]"
                >
                  Use Local WEB ({DEFAULT_TRANSLATION_ID})
                </button>
              )}
              {activeSourceMode === "local" && (
                <button
                  type="button"
                  onClick={() => updatePreference("dataSourceMode", "auto")}
                  className="min-h-[40px] rounded-full border border-[var(--vf-border-strong)] px-4 py-2 text-xs font-medium text-[var(--vf-text)]"
                >
                  Switch to Auto Source
                </button>
              )}
              <Link
                href="/read?book=john&chapter=1"
                className="inline-flex min-h-[40px] items-center rounded-full border border-[var(--vf-border)] px-4 py-2 text-xs font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              >
                Open John 1
              </Link>
              <Link
                href="/settings"
                className="inline-flex min-h-[40px] items-center rounded-full border border-[var(--vf-border)] px-4 py-2 text-xs font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              >
                Data Settings
              </Link>
            </div>
          </div>
        )}

        {/* Active Continuous Scroll Chapters Stream */}
        {streamStatus === "ok" && (
          <>
            {(!isOnline || firstSection?.offlineFallback) && (
              <div className="pt-6 flex justify-center">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vf-gold)]/45 bg-[var(--vf-gold-soft)]/55 px-3.5 py-1 text-[11px] font-medium text-[var(--vf-text)]">
                  Offline — reading saved local copy
                </span>
              </div>
            )}

            {/* Quiet Previous Chapter Control */}
            {prevTarget && (
              <div className="pt-8 flex justify-center">
                <button
                  type="button"
                  disabled={loadingPrev}
                  onClick={handleLoadPrevChapter}
                  className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)]/75 transition-colors"
                >
                  {loadingPrev ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ArrowUp className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {prevTarget.canLoad
                      ? `Previous: ${prevTarget.book.name} ${prevTarget.chapter}`
                      : `Previous available chapter`}
                  </span>
                </button>
              </div>
            )}

            {sections.map((section, idx) => {
              const companionKey = `${companionTxId}:${section.book.id}:${section.chapter}`;
              const syncCompanion = showHindiChapters
                ? getLocalChapter(section.book.id, section.chapter, companionTxId, {
                    skipCustom: true,
                  })
                : null;
              const companionSection = showHindiChapters
                ? companionChapters[companionKey] ||
                  (syncCompanion?.verses?.length
                    ? {
                        status: "ok",
                        verses: syncCompanion.verses,
                        translation: syncCompanion.translation || (isPrimaryHindi ? "WEB" : "IRV"),
                      }
                    : { status: "loading" })
                : null;

              return (
                <ChapterSection
                  key={section.key}
                  section={section}
                  companionSection={companionSection}
                  showHindi={showHindiChapters}
                  isPrimaryHindi={isPrimaryHindi}
                  onToggleHindi={() =>
                    updatePreference("showHindiInChapters", !showHindiChapters)
                  }
                  isFirst={idx === 0}
                  preferences={preferences}
                  selectedKeys={selectedKeys}
                  highlightedVerseKey={highlightedVerseKey}
                  audioActiveVerseKey={audioActiveVerse?.key || null}
                  isBookmarked={isBookmarked}
                  getHighlight={getHighlight}
                  hasNotesForVerse={hasNotesForVerse}
                  isCompleted={isChapterCompleted(section.book.id, section.chapter)}
                  onToggleCompleted={markChapterCompleted}
                  onToggleSelectVerse={toggleSelectVerse}
                  onQuickBookmark={handleQuickBookmark}
                  onQuickCopy={handleQuickCopy}
                  onOpenNote={handleOpenNote}
                  onOpenDetails={setDetailsVerse}
                  onStartAudio={handleStartAudioForSection}
                  onOpenCompareChapter={(s) => handleOpenCompare(s)}
                />
              );
            })}

            {/* Auto-Load Bottom Sentinel */}
            {preferences.autoLoadNextChapter && !endBoundary && (
              <div ref={bottomSentinelRef} className="h-12 flex items-center justify-center">
                {loadingNext && (
                  <div className="inline-flex items-center gap-2 text-xs text-[var(--vf-muted)]">
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--vf-gold)]" />
                    <span>Loading next chapter...</span>
                  </div>
                )}
              </div>
            )}

            {/* Manual Next Chapter Button when Auto-Load is Disabled */}
            {!preferences.autoLoadNextChapter && nextTarget && !endBoundary && (
              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  disabled={loadingNext}
                  onClick={handleLoadNextChapter}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-6 py-3 text-sm font-medium hover:opacity-95 transition-opacity"
                >
                  {loadingNext ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ArrowDown className="h-4 w-4" />
                  )}
                  <span>
                    {nextTarget.canLoad
                      ? `Continue to ${nextTarget.book.name} ${nextTarget.chapter}`
                      : `View next options`}
                  </span>
                </button>
              </div>
            )}

            {/* End of Bundled Sample Boundary or End of Canon */}
            {endBoundary && (
              <div className="mt-10 rounded-3xl vf-surface p-6 sm:p-8 text-center space-y-4">
                {endBoundary.type === "sample_boundary" ? (
                  <>
                    <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--vf-gold)]">
                      Sample Boundary Reached
                    </p>
                    <h3 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
                      {endBoundary.missingBook.name} {endBoundary.missingChapter} is outside the local sample
                    </h3>
                    <p className="text-xs sm:text-sm text-[var(--vf-muted)] max-w-md mx-auto leading-relaxed">
                      You have read to the end of this contiguous bundled section. Continue to
                      another bundled chapter or enable the online Public-Domain WEB source.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                      {endBoundary.nextSample && (
                        <Link
                          href={`/read?book=${endBoundary.nextSample.bookId}&chapter=${endBoundary.nextSample.chapter}`}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2.5 text-xs font-medium"
                        >
                          <span>
                            Continue to {endBoundary.nextSample.book.name}{" "}
                            {endBoundary.nextSample.chapter}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => updatePreference("onlineSourceEnabled", true)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-4 py-2.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                      >
                        <Globe className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
                        Enable Public-Domain Web Source
                      </button>
                      <Link
                        href="/settings"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vf-border)] px-3.5 py-2.5 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                      >
                        <Settings className="h-3.5 w-3.5" />
                        Dataset Settings
                      </Link>
                    </div>
                  </>
                ) : endBoundary.type === "end_of_bible" ? (
                  <>
                    <h3 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
                      End of Revelation 22
                    </h3>
                    <p className="text-sm text-[var(--vf-muted)]">
                      You have reached the closing verse of Scripture.
                    </p>
                    <Link
                      href="/read?book=genesis&chapter=1"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2.5 text-xs font-medium"
                    >
                      Return to Genesis 1
                    </Link>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-[var(--vf-muted)]">{endBoundary.message}</p>
                    <button
                      type="button"
                      onClick={handleLoadNextChapter}
                      className="rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-2 text-xs font-medium"
                    >
                      Retry Loading Next Chapter
                    </button>
                  </>
                )}
              </div>
            )}
          </>
        )}
        </div>
      </div>

      {/* Floating Verse Action Toolbar (Desktop) & Bottom Action Sheet (Mobile) */}
      {selectedVerses.length > 0 && (
        <VerseActionBar
          selectedVerses={selectedVerses}
          isAllBookmarked={isAllBookmarked}
          activeHighlightColor={activeHighlightColor}
          distractionFree={preferences.distractionFree}
          onClearSelection={clearSelection}
          onCopyPlain={handleCopyPlain}
          onCopyWithReference={handleCopyWithReference}
          onToggleBookmark={handleToggleSelectedBookmarks}
          onSelectHighlight={handleSelectHighlight}
          onRemoveHighlight={handleRemoveHighlight}
          onAddNote={(v) => openNoteModal(v, getNotesForVerse(v.key)[0] || null)}
          onShare={handleShareSelected}
          onCreateCard={() =>
            openVerseCardModal(selectedVerses, formatSelectionReference(selectedVerses))
          }
          onCompare={() => {
            const firstSel = selectedVerses[0];
            const sec =
              sections.find(
                (s) => s.book.id === firstSel.bookId && s.chapter === firstSel.chapter
              ) ||
              activeSectionObj ||
              sections[0];
            if (sec) handleOpenCompare(sec, selectedVerses);
          }}
          onOpenDetails={(v) => setDetailsVerse(v)}
        />
      )}

      {selectedVerses.length === 0 && audioSession && (
        <ReaderAudioBar
          key={`${audioSession.section.key}:${audioSession.startVerseNum}`}
          section={audioSession.section}
          startVerseNum={audioSession.startVerseNum}
          activeTranslationId={activeTranslationId}
          companionSection={audioCompanionSection}
          sourceMode={activeSourceMode}
          canGoNextChapter={audioCanGoNextChapter}
          audioSettings={audioSettings}
          onUpdateAudioSettings={handleUpdateAudioSettings}
          onAdvanceChapter={handleAudioAdvanceChapter}
          onSleepTimerEnd={showToast}
          distractionFree={preferences.distractionFree}
          onActiveVerseChange={setAudioActiveVerse}
          onClose={() => {
            setAudioSession(null);
            setAudioActiveVerse(null);
          }}
        />
      )}

      {compareTarget && (
        <ParallelCompareModal
          book={compareTarget.book}
          chapter={compareTarget.chapter}
          selectedVerses={compareTarget.selectedVerses}
          primaryVerses={compareTarget.primaryVerses}
          primaryTxId={activeTranslationId}
          sourceMode={activeSourceMode}
          onClose={() => setCompareTarget(null)}
        />
      )}

      {detailsVerse && (
        <VerseDetailsModal
          verse={detailsVerse}
          onClose={() => setDetailsVerse(null)}
        />
      )}
    </div>
  );
}
