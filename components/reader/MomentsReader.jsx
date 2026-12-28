"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import {
  Bookmark,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Columns2,
  Copy,
  Heart,
  Highlighter,
  Image as ImageIcon,
  Info,
  Languages,
  Link2,
  Loader2,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  NotebookPen,
  Pause,
  Play,
  Search,
  Share2,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Type,
  Volume2,
  VolumeX,
  Wind,
  X,
} from "lucide-react";
import {
  MOMENTS_FILTERS,
  filterVersesBySearchQuery,
  generateShuffledMomentsBatch,
  getMomentsFilterLabel,
  isValidMomentsFilterId,
} from "@/lib/bible/momentsFeed";
import {
  getPassageFromDataset,
  loadPassage,
} from "@/lib/bible/bibleProvider";
import {
  DEFAULT_TRANSLATION_ID,
  HINDI_TRANSLATION_ID,
  resolveTranslationId,
} from "@/lib/bible/bibleTranslations";
import {
  formatHindiVerseReference,
  getHindiBookName,
} from "@/data/hindiBookNames";
import { getCrossReferencesForVerse } from "@/data/crossReferences";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useMomentLikes } from "@/hooks/useMomentLikes";
import { HIGHLIGHT_COLORS, useHighlights } from "@/hooks/useHighlights";
import { useNotes } from "@/hooks/useNotes";
import { useTheme } from "@/hooks/useTheme";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";
import { useAppShell } from "@/components/shared/AppContext";
import { copyToClipboard, shareContent } from "@/lib/utils/share";
import MomentsAppearanceBody from "@/components/reader/MomentsAppearanceBody";
import MomentsFilterSheet from "@/components/reader/MomentsFilterSheet";
import MomentsMoreSheet from "@/components/reader/MomentsMoreSheet";

const VerseDetailsModal = dynamic(
  () => import("@/components/verses/VerseDetailsModal"),
  { ssr: false }
);
const ParallelCompareModal = dynamic(
  () => import("@/components/verses/ParallelCompareModal"),
  { ssr: false }
);

const AMBIENT_GLOWS = [
  "radial-gradient(circle at 75% 22%, var(--vf-gold-soft), transparent 58%)",
  "radial-gradient(circle at 25% 75%, var(--vf-sage-soft), transparent 58%)",
  "radial-gradient(circle at 78% 72%, var(--vf-forest-soft), transparent 60%)",
  "radial-gradient(circle at 24% 24%, var(--vf-gold-soft), transparent 56%)",
];

function resolveSlideBilingualMeta(
  slide,
  { showHindi, isPrimaryHindi, companionTxId, companionVerses }
) {
  if (!slide) {
    return {
      companionEntry: null,
      hindiBook: { name: "", shortName: "" },
      hindiRef: "",
      bilingualText: "",
    };
  }
  const companionKey = `${companionTxId}:${slide.bookId}:${slide.chapter}:${slide.verse}`;
  const syncCompanion = showHindi
    ? getPassageFromDataset(
        { bookId: slide.bookId, chapter: slide.chapter, verse: slide.verse },
        companionTxId,
        { skipCustom: true }
      )
    : null;
  const companionEntry = showHindi
    ? companionVerses[companionKey] ||
      (syncCompanion?.verses?.[0]?.text
        ? {
            status: "ok",
            text: syncCompanion.verses[0].text,
            wordsOfJesus: Boolean(syncCompanion.verses[0].wordsOfJesus),
          }
        : null)
    : null;
  const hindiBook = getHindiBookName(slide.bookId);
  const hindiRef = formatHindiVerseReference(slide.bookId, slide.chapter, slide.verse);
  const bilingualText = companionEntry?.text
    ? `"${slide.text}" — ${slide.reference} (${slide.translation})\n\n"${companionEntry.text}" — ${
        isPrimaryHindi ? `${slide.reference} (WEB)` : `${hindiRef} (IRV)`
      }`
    : `"${slide.text}" — ${slide.reference} (${slide.translation})`;

  return { companionEntry, hindiBook, hindiRef, bilingualText };
}

export default function MomentsReader() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--vf-bg)]" />}>
      <MomentsReaderInner />
    </Suspense>
  );
}

function MomentsReaderInner() {
  const { preferences, updatePreference } = useReadingPreferences();
  const { theme, setTheme } = useTheme();
  const { bookmarks, isBookmarked, addBookmark, removeBookmark } = useBookmarks();
  const { likedMoments, isLiked, likeMoment, toggleLike } = useMomentLikes();
  const { getHighlight, setHighlight, removeHighlight } = useHighlights();
  const { getNotesForVerse } = useNotes();
  const hydrated = useIsHydrated();
  const { openNoteModal, openVerseCardModal, showToast } = useAppShell();

  const searchParams = useSearchParams();
  const rawUrlFilter = searchParams.get("filter");
  const activeUrlFilter =
    rawUrlFilter && isValidMomentsFilterId(rawUrlFilter)
      ? rawUrlFilter
      : null;
  const [filterOverride, setFilterOverride] = useState({
    urlFilter: null,
    filterId: null,
  });
  const filterId =
    filterOverride.urlFilter === activeUrlFilter && filterOverride.filterId
      ? filterOverride.filterId
      : activeUrlFilter ?? "featured";
  const setFilterId = useCallback(
    (nextId) => {
      setFilterOverride({ urlFilter: activeUrlFilter, filterId: nextId });
    },
    [activeUrlFilter]
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [slides, setSlides] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [showAppearance, setShowAppearance] = useState(false);
  const [showHighlightPalette, setShowHighlightPalette] = useState(false);
  const [showFilterSheet, setShowFilterSheet] = useState(false);
  const [showMoreSheet, setShowMoreSheet] = useState(false);
  const [detailsVerse, setDetailsVerse] = useState(null);
  const [compareVerse, setCompareVerse] = useState(null);

  // Enhanced Focus & Meditation features
  const [focusHudVisible, setFocusHudVisible] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [autoAdvanceMs, setAutoAdvanceMs] = useState(0); // 0 | 8000 | 15000
  const [breathGuide, setBreathGuide] = useState(false);
  const [heartBurst, setHeartBurst] = useState(null); // { slideId, nonce }
  const [companionVerses, setCompanionVerses] = useState({});

  const feedRef = useRef(null);
  const appearanceRef = useRef(null);
  const mobileAppearanceRef = useRef(null);
  const hydratedSlidesRef = useRef(new Set());
  const hydratedCompanionRef = useRef(new Set());
  const buildSavedSlidesRef = useRef(null);
  const buildLikedSlidesRef = useRef(null);
  const lastTapRef = useRef({ time: 0, slideId: null });
  const singleTapTimerRef = useRef(null);
  const heartBurstTimerRef = useRef(null);

  const activeTxId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });
  const showHindi = preferences.showHindiInMoments !== false;
  const isPrimaryHindi = activeTxId === HINDI_TRANSLATION_ID;
  const companionTxId = isPrimaryHindi ? DEFAULT_TRANSLATION_ID : HINDI_TRANSLATION_ID;

  const isFocus = Boolean(preferences.distractionFree);
  const speechSupported =
    hydrated && typeof window !== "undefined" && "speechSynthesis" in window;

  const buildSavedSlides = useCallback(() => {
    const nonce = Date.now().toString(36);
    const filtered = filterVersesBySearchQuery(bookmarks, searchQuery);
    return filtered.map((bm, i) => ({
      ...bm,
      key: bm.key || `${bm.translationId || activeTxId}:${bm.bookId}:${bm.chapter}:${bm.verse}`,
      categoryLabel: "Saved Verse",
      slideId: `moment:saved:${bm.id || bm.bookId}:${nonce}:${i}`,
    }));
  }, [activeTxId, bookmarks, searchQuery]);

  const buildLikedSlides = useCallback(() => {
    const nonce = Date.now().toString(36);
    const filtered = filterVersesBySearchQuery(likedMoments, searchQuery);
    return filtered.map((item, i) => ({
      ...item,
      key:
        item.key ||
        `${item.translationId || activeTxId}:${item.bookId}:${item.chapter}:${item.verse}`,
      categoryLabel: "Liked Moment",
      slideId: `moment:liked:${item.canonicalId || item.id || i}:${nonce}:${i}`,
    }));
  }, [activeTxId, likedMoments, searchQuery]);

  useEffect(() => {
    buildSavedSlidesRef.current = buildSavedSlides;
    buildLikedSlidesRef.current = buildLikedSlides;
  }, [buildLikedSlides, buildSavedSlides]);

  useEffect(() => {
    return () => {
      if (singleTapTimerRef.current) clearTimeout(singleTapTimerRef.current);
      if (heartBurstTimerRef.current) clearTimeout(heartBurstTimerRef.current);
    };
  }, []);

  const triggerHeartBurst = useCallback((slideId, coords = null) => {
    if (heartBurstTimerRef.current) {
      clearTimeout(heartBurstTimerRef.current);
    }
    const xPct = coords?.xPct ?? 50;
    const yPct = coords?.yPct ?? 46;
    setHeartBurst({ slideId, nonce: Date.now(), xPct, yPct });
    heartBurstTimerRef.current = setTimeout(() => {
      setHeartBurst(null);
      heartBurstTimerRef.current = null;
    }, 940);
  }, []);

  const handleSlideTap = useCallback(
    (slide, event) => {
      const target = event?.target;
      if (
        target instanceof Element &&
        target.closest("button, a, input, select, textarea, [role='dialog']")
      ) {
        return;
      }
      if (typeof window !== "undefined" && window.getSelection?.()?.toString()) {
        return;
      }

      let tapCoords = null;
      if (
        event?.currentTarget instanceof Element &&
        typeof event.clientX === "number" &&
        typeof event.clientY === "number" &&
        (event.clientX > 0 || event.clientY > 0)
      ) {
        const rect = event.currentTarget.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          tapCoords = {
            xPct: Math.min(88, Math.max(12, ((event.clientX - rect.left) / rect.width) * 100)),
            yPct: Math.min(82, Math.max(16, ((event.clientY - rect.top) / rect.height) * 100)),
          };
        }
      }

      const now = Date.now();
      const prev = lastTapRef.current;
      const isDoubleTap =
        prev.slideId === slide.slideId && now - prev.time > 0 && now - prev.time <= 320;

      if (isDoubleTap) {
        if (singleTapTimerRef.current) {
          clearTimeout(singleTapTimerRef.current);
          singleTapTimerRef.current = null;
        }
        lastTapRef.current = { time: 0, slideId: null };
        const res = likeMoment(slide);
        triggerHeartBurst(slide.slideId, tapCoords);
        if (!res.alreadyLiked) {
          showToast(`Liked ${slide.reference}`);
        }
        return;
      }

      lastTapRef.current = { time: now, slideId: slide.slideId };
      if (singleTapTimerRef.current) {
        clearTimeout(singleTapTimerRef.current);
      }
      singleTapTimerRef.current = setTimeout(() => {
        singleTapTimerRef.current = null;
        if (showHighlightPalette) {
          setShowHighlightPalette(false);
        } else if (isFocus) {
          setFocusHudVisible((p) => !p);
        }
      }, 250);
    },
    [isFocus, likeMoment, showHighlightPalette, showToast, triggerHeartBurst]
  );

  useEffect(() => {
    if (!showAppearance && !showHighlightPalette && !showFilterSheet && !showMoreSheet) return;
    const handleOutside = (e) => {
      const target = e.target;
      const inDesktopPopover = appearanceRef.current?.contains(target);
      const inMobileSheet = mobileAppearanceRef.current?.contains(target);
      if (showAppearance && !inDesktopPopover && !inMobileSheet) {
        setShowAppearance(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") {
        if (showAppearance || showHighlightPalette || showFilterSheet || showMoreSheet) {
          e.stopImmediatePropagation();
          setShowAppearance(false);
          setShowHighlightPalette(false);
          setShowFilterSheet(false);
          setShowMoreSheet(false);
        } else if (isFocus) {
          updatePreference("distractionFree", false);
        }
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    window.addEventListener("keydown", handleEsc, { capture: true });
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
      window.removeEventListener("keydown", handleEsc, { capture: true });
    };
  }, [
    isFocus,
    showAppearance,
    showFilterSheet,
    showHighlightPalette,
    showMoreSheet,
    updatePreference,
  ]);

  useEffect(() => {
    hydratedSlidesRef.current.clear();
    const timer = setTimeout(() => {
      const initialBatch =
        filterId === "saved"
          ? (buildSavedSlidesRef.current ? buildSavedSlidesRef.current() : [])
          : filterId === "liked"
          ? (buildLikedSlidesRef.current ? buildLikedSlidesRef.current() : [])
          : generateShuffledMomentsBatch(filterId, 24, null, activeTxId, searchQuery);
      setSlides(initialBatch);
      setActiveIndex(0);
      if (feedRef.current) {
        feedRef.current.scrollTo({ top: 0, behavior: "instant" });
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [activeTxId, filterId, hydrated, searchQuery]);

  const handleApplyFilterSelection = useCallback(
    ({ filterId: nextFilterId, searchQuery: nextQuery = "" }) => {
      setShowHighlightPalette(false);
      setFilterId(nextFilterId);
      setSearchQuery(nextQuery);
      const label = getMomentsFilterLabel(nextFilterId);
      if (nextQuery.trim()) {
        showToast(`Filtered "${nextQuery.trim()}" in ${label}`);
      } else {
        showToast(`Moments: ${label}`);
      }
    },
    [setFilterId, showToast]
  );

  const handleReshuffle = useCallback(() => {
    hydratedSlidesRef.current.clear();
    setIsSpeaking(false);
    const fresh =
      filterId === "saved"
        ? [...buildSavedSlides()].sort(() => Math.random() - 0.5)
        : filterId === "liked"
        ? [...buildLikedSlides()].sort(() => Math.random() - 0.5)
        : generateShuffledMomentsBatch(filterId, 24, null, activeTxId, searchQuery);
    setSlides(fresh);
    setActiveIndex(0);
    setShowHighlightPalette(false);
    if (feedRef.current) {
      feedRef.current.scrollTo({ top: 0, behavior: "instant" });
    }
    showToast(
      filterId === "saved"
        ? "Shuffled your Saved Verses"
        : filterId === "liked"
        ? "Shuffled your Liked Moments"
        : "Shuffled fresh Scripture Moments"
    );
  }, [activeTxId, buildLikedSlides, buildSavedSlides, filterId, searchQuery, showToast]);

  const appendMoreShuffled = useCallback(() => {
    if (filterId === "saved" || filterId === "liked") return;
    setSlides((prev) => {
      if (prev.length === 0) return prev;
      const lastKey = prev[prev.length - 1]?.key;
      const nextBatch = generateShuffledMomentsBatch(
        filterId,
        24,
        lastKey,
        activeTxId,
        searchQuery
      );
      if (nextBatch.length === 0) return prev;
      const combined = [...prev, ...nextBatch];
      return combined.length > 220 ? combined.slice(combined.length - 180) : combined;
    });
  }, [activeTxId, filterId, searchQuery]);

  const handleFeedScroll = useCallback(() => {
    const container = feedRef.current;
    if (!container || container.clientHeight === 0 || slides.length === 0) return;
    const idx = Math.round(container.scrollTop / container.clientHeight);
    const clamped = Math.min(Math.max(idx, 0), slides.length - 1);
    setActiveIndex((prev) => {
      if (prev !== clamped) {
        setShowHighlightPalette(false);
      }
      return clamped;
    });
    if (clamped >= slides.length - 5) {
      appendMoreShuffled();
    }
  }, [appendMoreShuffled, slides.length]);

  const activeSlide = slides[activeIndex] || null;
  const nextSlide = slides[activeIndex + 1] || null;
  const preloadSlide = slides[activeIndex + 2] || null;
  const activeCoord = activeSlide
    ? `${activeSlide.bookId}:${activeSlide.chapter}:${activeSlide.verse}`
    : "";
  const nextCoord = nextSlide
    ? `${nextSlide.bookId}:${nextSlide.chapter}:${nextSlide.verse}`
    : "";
  const preloadCoord = preloadSlide
    ? `${preloadSlide.bookId}:${preloadSlide.chapter}:${preloadSlide.verse}`
    : "";

  // Hydrate active and next Moments slide once per primary translation
  useEffect(() => {
    const candidates = [activeSlide, nextSlide].filter((s) => {
      if (!s) return false;
      const sig = `${activeTxId}:${s.slideId}`;
      if (s.translationId === activeTxId && typeof s.wordsOfJesus === "boolean") {
        return false;
      }
      return !hydratedSlidesRef.current.has(sig);
    });
    if (candidates.length === 0) return;

    let cancelled = false;
    for (const s of candidates) {
      hydratedSlidesRef.current.add(`${activeTxId}:${s.slideId}`);
    }

    Promise.all(
      candidates.map((s) =>
        loadPassage(
          { bookId: s.bookId, chapter: s.chapter, verse: s.verse },
          { translation: activeTxId, sourceMode: preferences.dataSourceMode || "auto" }
        ).then((res) => ({ slideId: s.slideId, res }))
      )
    ).then((results) => {
      if (cancelled) return;
      const patchMap = new Map();
      for (const { slideId, res } of results) {
        if (res?.status === "ok" && res.verses?.[0]) {
          patchMap.set(slideId, res.verses[0]);
        }
      }
      if (patchMap.size === 0) return;
      setSlides((prev) =>
        prev.map((s) => {
          const updated = patchMap.get(s.slideId);
          return updated ? { ...s, ...updated } : s;
        })
      );
    });

    return () => {
      cancelled = true;
    };
  }, [activeSlide, activeTxId, nextSlide, preferences.dataSourceMode]);

  // Hydrate companion Hindi (or English fallback) verses for non-bundled slides safely
  useEffect(() => {
    if (!showHindi) return undefined;

    const coords = [activeCoord, nextCoord, preloadCoord].filter(Boolean);
    const candidates = [];
    const seen = new Set();

    for (const coord of coords) {
      if (seen.has(coord)) continue;
      seen.add(coord);
      const [bookId, chStr, vStr] = coord.split(":");
      const key = `${companionTxId}:${coord}`;
      if (hydratedCompanionRef.current.has(key)) continue;

      const syncHit = getPassageFromDataset(
        { bookId, chapter: Number(chStr), verse: Number(vStr) },
        companionTxId,
        { skipCustom: true }
      );
      if (syncHit?.verses?.[0]?.text) {
        hydratedCompanionRef.current.add(key);
        continue;
      }
      candidates.push({ bookId, chapter: Number(chStr), verse: Number(vStr), key });
    }

    if (candidates.length === 0) return undefined;

    let cancelled = false;
    let completed = false;
    const hydratedMap = hydratedCompanionRef.current;
    const requestedKeys = candidates.map((c) => c.key);
    for (const key of requestedKeys) {
      hydratedMap.add(key);
    }

    Promise.all(
      candidates.map((c) =>
        loadPassage(
          { bookId: c.bookId, chapter: c.chapter, verse: c.verse },
          {
            translation: companionTxId,
            sourceMode: preferences.dataSourceMode === "local" ? "local" : "auto",
          }
        ).then((res) => ({ key: c.key, res }))
      )
    ).then((results) => {
      if (cancelled) return;
      completed = true;
      const patch = {};
      for (const { key, res } of results) {
        if (res?.status === "ok" && res.verses?.[0]?.text) {
          patch[key] = {
            status: "ok",
            text: res.verses[0].text,
            wordsOfJesus: Boolean(res.verses[0].wordsOfJesus),
          };
        } else {
          patch[key] = { status: "unavailable" };
        }
      }
      if (Object.keys(patch).length > 0) {
        setCompanionVerses((prev) => ({ ...prev, ...patch }));
      }
    });

    return () => {
      cancelled = true;
      if (!completed) {
        for (const key of requestedKeys) {
          hydratedMap.delete(key);
        }
      }
    };
  }, [
    activeCoord,
    companionTxId,
    nextCoord,
    preferences.dataSourceMode,
    preloadCoord,
    showHindi,
  ]);

  const stepToIndex = useCallback(
    (nextIdx) => {
      const container = feedRef.current;
      if (!container || slides.length === 0) return;
      const clamped = Math.min(Math.max(nextIdx, 0), slides.length - 1);
      container.scrollTo({
        top: clamped * container.clientHeight,
        behavior: "smooth",
      });
    },
    [slides.length]
  );

  // Spoken Audio for Active Moment Slide
  useEffect(() => {
    if (!speechSupported) return;
    if (!isSpeaking || !activeSlide?.text) {
      window.speechSynthesis.cancel();
      return;
    }

    let cancelled = false;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      `${activeSlide.text}. ${activeSlide.reference}`
    );
    utterance.rate = 0.94;
    utterance.onend = () => {
      if (!cancelled) {
        setTimeout(() => setIsSpeaking(false), 0);
      }
    };
    utterance.onerror = () => {
      if (!cancelled) {
        setTimeout(() => setIsSpeaking(false), 0);
      }
    };
    window.speechSynthesis.speak(utterance);

    return () => {
      cancelled = true;
      window.speechSynthesis.cancel();
    };
  }, [activeSlide?.reference, activeSlide?.text, isSpeaking, speechSupported]);

  // Gentle Auto-Advance Meditation Slideshow Timer
  useEffect(() => {
    if (!autoAdvanceMs || slides.length <= 1) return;
    const timer = setInterval(() => {
      const next = activeIndex + 1 >= slides.length ? 0 : activeIndex + 1;
      stepToIndex(next);
    }, autoAdvanceMs);
    return () => clearInterval(timer);
  }, [activeIndex, autoAdvanceMs, slides.length, stepToIndex]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === "j") {
        e.preventDefault();
        stepToIndex(activeIndex + 1);
      } else if (e.key === "ArrowUp" || e.key === "PageUp" || e.key === "k") {
        e.preventDefault();
        stepToIndex(activeIndex - 1);
      } else if (e.key === " ") {
        e.preventDefault();
        stepToIndex(activeIndex + (e.shiftKey ? -1 : 1));
      } else if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        handleReshuffle();
      } else if (e.key.toLowerCase() === "f") {
        const entering = !isFocus;
        updatePreference("distractionFree", entering);
        if (entering) setFocusHudVisible(true);
      } else if (e.key.toLowerCase() === "a" && speechSupported) {
        e.preventDefault();
        setIsSpeaking((p) => !p);
      } else if (e.key.toLowerCase() === "c" && activeSlide) {
        e.preventDefault();
        setCompareVerse(activeSlide);
      } else if (e.key.toLowerCase() === "l" && activeSlide) {
        e.preventDefault();
        const res = toggleLike(activeSlide);
        if (res.liked) triggerHeartBurst(activeSlide.slideId);
        showToast(res.liked ? `Liked ${activeSlide.reference}` : "Removed from Liked Moments");
      } else if (e.key.toLowerCase() === "b" && activeSlide) {
        if (isBookmarked(activeSlide.key)) {
          removeBookmark(activeSlide.key);
          showToast("Bookmark removed");
        } else {
          addBookmark(activeSlide, { collectionId: "favorites" });
          showToast(`Saved ${activeSlide.reference}`);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeIndex,
    activeSlide,
    addBookmark,
    handleReshuffle,
    isBookmarked,
    isFocus,
    removeBookmark,
    showToast,
    speechSupported,
    stepToIndex,
    toggleLike,
    triggerHeartBurst,
    updatePreference,
  ]);

  const toggleFocusMode = useCallback(() => {
    setShowAppearance(false);
    setShowHighlightPalette(false);
    const nextFocus = !isFocus;
    updatePreference("distractionFree", nextFocus);
    if (nextFocus) {
      setFocusHudVisible(true);
      showToast("Sanctuary Focus Mode active — tap backdrop to toggle controls");
    }
  }, [isFocus, showToast, updatePreference]);

  const fontClass =
    preferences.fontFamily === "serif-lora"
      ? "font-scripture-lora"
      : preferences.fontFamily === "serif-georgia"
      ? "font-scripture-georgia"
      : preferences.fontFamily === "sans-clean"
      ? "font-scripture-sans"
      : "font-scripture-newsreader";

  const showRedLetter = preferences.redLetter !== false;
  const viewportHeightClass = isFocus
    ? "h-dvh"
    : "h-[calc(100dvh-7.5rem-env(safe-area-inset-bottom))] md:h-[calc(100dvh-4rem)]";

  const visibleFilterList = useMemo(() => {
    const base =
      filterId.startsWith("book:")
        ? [
            MOMENTS_FILTERS[0],
            { id: filterId, label: getMomentsFilterLabel(filterId) },
            ...MOMENTS_FILTERS.slice(1),
          ]
        : MOMENTS_FILTERS;
    if (!hydrated) return base;
    const personal = [];
    if (likedMoments.length > 0 || filterId === "liked") {
      personal.push({ id: "liked", label: `♥ Liked (${likedMoments.length})` });
    }
    if (bookmarks.length > 0 || filterId === "saved") {
      personal.push({ id: "saved", label: `Saved (${bookmarks.length})` });
    }
    if (personal.length === 0) return base;
    return [base[0], ...personal, ...base.slice(1)];
  }, [bookmarks.length, filterId, hydrated, likedMoments.length]);

  const progressPct =
    slides.length > 0 ? Math.round(((activeIndex + 1) / slides.length) * 100) : 0;

  const activeFilterLabel = getMomentsFilterLabel(filterId);
  const hasActiveFilterOrSearch = filterId !== "featured" || Boolean(searchQuery.trim());

  const activeSlideLiked = activeSlide ? isLiked(activeSlide) : false;
  const activeSlideBookmarked = activeSlide ? isBookmarked(activeSlide.key) : false;
  const activeSlideHighlight = activeSlide ? getHighlight(activeSlide.key) : null;
  const activeSlideNotes = activeSlide ? getNotesForVerse(activeSlide.key) : [];
  const activeSlideCrossRefs = activeSlide
    ? getCrossReferencesForVerse(activeSlide.bookId, activeSlide.chapter, activeSlide.verse)
    : [];
  const activeSlideMeta = useMemo(
    () =>
      resolveSlideBilingualMeta(activeSlide, {
        showHindi,
        isPrimaryHindi,
        companionTxId,
        companionVerses,
      }),
    [activeSlide, companionTxId, companionVerses, isPrimaryHindi, showHindi]
  );

  return (
    <div className={`relative w-full ${viewportHeightClass} overflow-hidden bg-[var(--vf-bg)]`}>
      {/* Minimal Progress Hairline */}
      {slides.length > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-0 z-30 h-[2px] bg-[var(--vf-border)]/40"
        >
          <div
            className="h-full bg-[var(--vf-gold)] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}

      {/* Floating Top Bar Inside Moments */}
      {(!isFocus || focusHudVisible) && (
        <div className="pointer-events-none absolute top-2.5 sm:top-4 inset-x-0 z-20 vf-animate-fade">
          <div className="vf-container flex flex-col gap-1.5">
            {/* Mobile Single-Row Ergonomic Top Bar */}
            <div className="flex md:hidden items-center justify-between gap-1.5">
              <div className="pointer-events-auto flex items-center gap-1.5 min-w-0 flex-1">
                {!isFocus ? (
                  <button
                    type="button"
                    onClick={() => setShowFilterSheet(true)}
                    aria-label="Open Moments filters and search"
                    className={`min-w-0 max-w-full inline-flex h-9 items-center gap-1.5 rounded-full vf-glass px-3 text-xs font-medium shadow-[var(--vf-shadow-soft)] transition-colors ${
                      hasActiveFilterOrSearch
                        ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                        : "text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                    }`}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-[var(--vf-gold)]" />
                    <span className="truncate">
                      {searchQuery.trim() ? `“${searchQuery.trim()}”` : activeFilterLabel}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--vf-muted)]" />
                  </button>
                ) : (
                  <span className="inline-flex h-9 items-center rounded-full vf-glass px-3 text-xs font-medium text-[var(--vf-muted)] tabular-nums">
                    {slides.length > 0 ? `${activeIndex + 1} / ${slides.length}` : "Focus"}
                  </span>
                )}

                <button
                  type="button"
                  onClick={handleReshuffle}
                  aria-label="Shuffle new verses"
                  title="Shuffle new verses"
                  className="shrink-0 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] shadow-[var(--vf-shadow-soft)] active:scale-95 transition-transform"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="pointer-events-auto flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  aria-pressed={showHindi}
                  onClick={() => {
                    const nextVal = !showHindi;
                    updatePreference("showHindiInMoments", nextVal);
                    showToast(
                      nextVal ? "Hindi below English enabled" : "English-only Moments active"
                    );
                  }}
                  aria-label={
                    showHindi ? "Hide Hindi verse below English" : "Show Hindi verse below English"
                  }
                  className={`inline-flex h-9 items-center gap-1 rounded-full vf-glass px-2.5 text-xs font-medium shadow-[var(--vf-shadow-soft)] transition-colors ${
                    showHindi
                      ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                      : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  <Languages className="h-3.5 w-3.5 text-[var(--vf-gold)] shrink-0" />
                  <span>हिन्दी</span>
                </button>

                {speechSupported && (
                  <button
                    type="button"
                    aria-pressed={isSpeaking}
                    onClick={() => setIsSpeaking((p) => !p)}
                    aria-label={isSpeaking ? "Stop spoken verse" : "Listen to moment"}
                    className={`flex h-9 w-9 items-center justify-center rounded-full vf-glass shadow-[var(--vf-shadow-soft)] transition-colors ${
                      isSpeaking
                        ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                        : "text-[var(--vf-text)]"
                    }`}
                  >
                    {isSpeaking ? (
                      <VolumeX className="h-3.5 w-3.5 text-[var(--vf-crimson)]" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
                    )}
                  </button>
                )}

                {isFocus && (
                  <button
                    type="button"
                    onClick={() => setShowAppearance((p) => !p)}
                    aria-label="Typography and focus controls"
                    className="flex h-9 w-9 items-center justify-center rounded-full vf-glass text-xs font-medium text-[var(--vf-text)] shadow-[var(--vf-shadow-soft)]"
                  >
                    <Type className="h-3.5 w-3.5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={toggleFocusMode}
                  aria-label={isFocus ? "Exit Focus mode" : "Enter Sanctuary Focus mode"}
                  className={`inline-flex h-9 items-center justify-center gap-1 rounded-full vf-glass shadow-[var(--vf-shadow-soft)] ${
                    isFocus
                      ? "px-2.5 text-xs font-medium border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                      : "w-9 text-[var(--vf-text)]"
                  }`}
                >
                  {isFocus ? (
                    <>
                      <Minimize2 className="h-3.5 w-3.5" />
                      <span>Exit</span>
                    </>
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Desktop Top Bar */}
            <div className="hidden md:flex items-center justify-between gap-2">
              <div className="pointer-events-auto flex items-center gap-1.5 min-w-0 flex-1 overflow-x-auto vf-no-scrollbar">
                <button
                  type="button"
                  onClick={handleReshuffle}
                  title="Shuffle new verses (R)"
                  className="shrink-0 inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-3.5 text-xs font-medium shadow-[var(--vf-shadow-soft)] hover:opacity-95 transition-opacity"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>Shuffle</span>
                </button>

                {!isFocus && (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowFilterSheet(true)}
                      aria-label="Open Moments Filters and Keyword Search"
                      title="Browse Topics, Books & Search"
                      className={`shrink-0 inline-flex h-9 items-center gap-1.5 rounded-full vf-glass px-3 text-xs font-medium shadow-[var(--vf-shadow-soft)] transition-colors ${
                        searchQuery.trim()
                          ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                          : "text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                      }`}
                    >
                      <Search className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
                      <span>Browse &amp; Search</span>
                    </button>

                    <div className="flex items-center gap-1 rounded-full vf-glass p-0.5 shadow-[var(--vf-shadow-soft)]">
                      {visibleFilterList.map((f) => {
                        const active = f.id === filterId && !searchQuery.trim();
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => {
                              setSearchQuery("");
                              setFilterId(f.id);
                            }}
                            className={`shrink-0 rounded-full px-3 py-1 text-xs transition-colors ${
                              active
                                ? "bg-[var(--vf-gold-soft)] text-[var(--vf-text)] font-medium"
                                : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                            }`}
                          >
                            {f.label}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                {isFocus && slides.length > 0 && (
                  <span className="inline-flex items-center rounded-full vf-glass px-3 py-1 text-[11px] font-medium text-[var(--vf-muted)] tabular-nums">
                    {activeIndex + 1} / {slides.length}
                  </span>
                )}
              </div>

              {/* Desktop Right Controls: Bilingual Hindi, Listen, Auto-Flow, Breath, Aa, Pure Focus */}
              <div className="pointer-events-auto flex items-center gap-1.5 shrink-0 relative">
                <button
                  type="button"
                  aria-pressed={showHindi}
                  onClick={() => {
                    const nextVal = !showHindi;
                    updatePreference("showHindiInMoments", nextVal);
                    showToast(
                      nextVal
                        ? "Hindi below English enabled"
                        : "English-only Moments active"
                    );
                  }}
                  aria-label={
                    showHindi ? "Hide Hindi verse below English" : "Show Hindi verse below English"
                  }
                  title={showHindi ? "Hindi + English active" : "Show Hindi below English"}
                  className={`inline-flex h-9 items-center gap-1 rounded-full vf-glass px-3 text-xs font-medium shadow-[var(--vf-shadow-soft)] transition-colors ${
                    showHindi
                      ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                      : "text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                  }`}
                >
                  <Languages className="h-3.5 w-3.5 text-[var(--vf-gold)] shrink-0" />
                  <span>हिन्दी</span>
                </button>

                {speechSupported && (
                  <button
                    type="button"
                    aria-pressed={isSpeaking}
                    onClick={() => setIsSpeaking((p) => !p)}
                    aria-label={isSpeaking ? "Stop spoken verse" : "Listen to moment"}
                    title={isSpeaking ? "Stop Audio (A)" : "Listen (A)"}
                    className={`inline-flex h-9 items-center gap-1 rounded-full vf-glass px-3 text-xs font-medium shadow-[var(--vf-shadow-soft)] transition-colors ${
                      isSpeaking
                        ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                        : "text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                    }`}
                  >
                    {isSpeaking ? (
                      <VolumeX className="h-3.5 w-3.5 text-[var(--vf-crimson)]" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
                    )}
                    <span>{isSpeaking ? "Stop" : "Listen"}</span>
                  </button>
                )}

                <button
                  type="button"
                  aria-pressed={autoAdvanceMs > 0}
                  onClick={() =>
                    setAutoAdvanceMs((prev) =>
                      prev === 0 ? 15000 : prev === 15000 ? 8000 : 0
                    )
                  }
                  aria-label="Auto-Advance Meditation Flow"
                  title="Cycle Auto-Advance Flow (Off / 15s / 8s)"
                  className={`inline-flex h-9 items-center gap-1 rounded-full vf-glass px-3 text-xs font-medium shadow-[var(--vf-shadow-soft)] transition-colors ${
                    autoAdvanceMs > 0
                      ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                      : "text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                  }`}
                >
                  {autoAdvanceMs > 0 ? (
                    <>
                      <Pause className="h-3 w-3 text-[var(--vf-gold)]" />
                      <span>{autoAdvanceMs / 1000}s</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3" />
                      <span className="hidden lg:inline">Auto Flow</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  aria-pressed={breathGuide}
                  onClick={() => setBreathGuide((p) => !p)}
                  aria-label="Toggle stillness breath halo"
                  title="Stillness Breath Halo"
                  className={`flex h-9 w-9 items-center justify-center rounded-full vf-glass shadow-[var(--vf-shadow-soft)] transition-colors ${
                    breathGuide
                      ? "border-[var(--vf-sage)] bg-[var(--vf-sage-soft)] text-[var(--vf-forest)]"
                      : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  <Wind className="h-3.5 w-3.5" />
                </button>

                <div className="relative" ref={appearanceRef}>
                  <button
                    type="button"
                    onClick={() => setShowAppearance((p) => !p)}
                    aria-label="Typography and focus controls"
                    className="relative flex h-9 px-3 items-center justify-center gap-1.5 rounded-full vf-glass text-xs font-medium text-[var(--vf-text)] shadow-[var(--vf-shadow-soft)] hover:border-[var(--vf-gold)]"
                  >
                    <Type className="h-3.5 w-3.5" />
                    <span>Aa</span>
                  </button>

                  {showAppearance && (
                    <div className="vf-animate-pop absolute right-0 mt-2 w-72 rounded-3xl vf-card p-4 shadow-[var(--vf-shadow-float)] z-30">
                      <MomentsAppearanceBody
                        preferences={preferences}
                        theme={theme}
                        setTheme={setTheme}
                        updatePreference={updatePreference}
                        autoAdvanceMs={autoAdvanceMs}
                        onChangeAutoAdvance={setAutoAdvanceMs}
                        breathGuide={breathGuide}
                        onToggleBreathGuide={() => setBreathGuide((p) => !p)}
                        onClose={() => setShowAppearance(false)}
                      />
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={toggleFocusMode}
                  aria-label={isFocus ? "Exit Focus mode" : "Enter Sanctuary Focus mode"}
                  title={isFocus ? "Exit Focus (F / Esc)" : "Sanctuary Focus Mode (F)"}
                  className={`inline-flex h-9 items-center gap-1 rounded-full vf-glass px-3 text-xs font-medium shadow-[var(--vf-shadow-soft)] hover:border-[var(--vf-gold)] ${
                    isFocus ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]" : "text-[var(--vf-text)]"
                  }`}
                >
                  {isFocus ? (
                    <>
                      <Minimize2 className="h-3.5 w-3.5" />
                      <span>Exit</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-3.5 w-3.5" />
                      <span>Focus</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Active Keyword Search Banner */}
            {!isFocus && searchQuery.trim() && (
              <div className="pointer-events-auto flex items-center justify-between gap-2 rounded-full vf-glass border border-[var(--vf-gold)]/45 px-3 py-1 text-xs shadow-xs md:self-start">
                <span className="inline-flex items-center gap-1.5 min-w-0 text-[var(--vf-text)]">
                  <Search className="h-3 w-3 shrink-0 text-[var(--vf-gold)]" />
                  <span className="truncate">
                    Search: <strong className="font-medium">&ldquo;{searchQuery.trim()}&rdquo;</strong> in{" "}
                    {activeFilterLabel} ({slides.length})
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear active search"
                  className="shrink-0 inline-flex items-center gap-0.5 rounded-full bg-[var(--vf-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                >
                  <X className="h-3 w-3" />
                  <span>Clear</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Focus Bottom Interactive HUD (1-handed mobile + desktop quick access when HUD visible) */}
      {isFocus && focusHudVisible && activeSlide && (
        <div className="pointer-events-none absolute bottom-[max(1rem,env(safe-area-inset-bottom))] inset-x-0 z-20 flex justify-center px-3 vf-animate-fade">
          <div className="pointer-events-auto inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-full vf-glass px-2 sm:px-3 py-1.5 shadow-[var(--vf-shadow-float)] border border-[var(--vf-border-strong)] max-w-[calc(100vw-1.5rem)] overflow-x-auto vf-no-scrollbar">
            <button
              type="button"
              onClick={() => stepToIndex(activeIndex - 1)}
              disabled={activeIndex === 0}
              aria-label="Previous moment"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--vf-muted)] hover:text-[var(--vf-text)] disabled:opacity-30"
            >
              <ChevronUp className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                const res = toggleLike(activeSlide);
                if (res.liked) triggerHeartBurst(activeSlide.slideId);
                showToast(
                  res.liked ? `Liked ${activeSlide.reference}` : "Removed from Liked Moments"
                );
              }}
              aria-label="Like moment"
              aria-pressed={activeSlideLiked}
              className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-medium transition-colors ${
                activeSlideLiked
                  ? "bg-[var(--vf-crimson-soft)] text-[var(--vf-crimson)]"
                  : "text-[var(--vf-text-soft)] hover:text-[var(--vf-text)]"
              }`}
            >
              <Heart
                key={
                  heartBurst?.slideId === activeSlide.slideId
                    ? `focus-heart-${heartBurst.nonce}`
                    : "focus-heart"
                }
                className={`h-3.5 w-3.5 ${
                  heartBurst?.slideId === activeSlide.slideId ? "vf-animate-heart-pop" : ""
                }`}
                fill={activeSlideLiked ? "currentColor" : "none"}
              />
              <span className="hidden sm:inline">
                {activeSlideLiked ? "Liked" : "Like"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (activeSlideBookmarked) {
                  removeBookmark(activeSlide.key);
                  showToast("Bookmark removed");
                } else {
                  addBookmark(activeSlide, { collectionId: "favorites" });
                  showToast(`Saved ${activeSlide.reference}`);
                }
              }}
              aria-label="Save moment bookmark"
              className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-medium transition-colors ${
                activeSlideBookmarked
                  ? "bg-[var(--vf-gold-soft)] text-[var(--vf-gold)]"
                  : "text-[var(--vf-text-soft)] hover:text-[var(--vf-text)]"
              }`}
            >
              <Bookmark
                className="h-3.5 w-3.5"
                fill={activeSlideBookmarked ? "currentColor" : "none"}
              />
              <span className="hidden sm:inline">
                {activeSlideBookmarked ? "Saved" : "Save"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCompareVerse(activeSlide)}
              aria-label="Compare translation"
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-medium text-[var(--vf-text-soft)] hover:text-[var(--vf-text)]"
            >
              <Columns2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Compare</span>
            </button>

            <button
              type="button"
              onClick={() => openNoteModal(activeSlide, activeSlideNotes[0] || null)}
              aria-label="Edit or write note on this verse"
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-medium text-[var(--vf-text-soft)] hover:text-[var(--vf-text)]"
            >
              <NotebookPen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Note</span>
            </button>

            <button
              type="button"
              onClick={() => stepToIndex(activeIndex + 1)}
              aria-label="Next moment"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Subtle Corner Restore Pill When Pure Focus HUD is Tucked Away */}
      {isFocus && !focusHudVisible && (
        <div className="absolute bottom-5 inset-x-0 z-20 flex justify-center pointer-events-none">
          <button
            type="button"
            onClick={() => setFocusHudVisible(true)}
            className="pointer-events-auto rounded-full vf-glass px-4 py-1.5 text-[11px] font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)] shadow-[var(--vf-shadow-soft)] transition-opacity opacity-70 hover:opacity-100"
          >
            Tap for Focus controls · Esc to exit
          </button>
        </div>
      )}

      {/* Feed Content */}
      {slides.length === 0 ? (
        searchQuery.trim() ? (
          <div className="h-full flex flex-col items-center justify-center gap-3 px-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--vf-surface)] text-[var(--vf-gold)]">
              <Search className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-[var(--vf-text)]">
              No verses matched &ldquo;{searchQuery.trim()}&rdquo;
            </p>
            <p className="max-w-xs text-xs text-[var(--vf-muted)]">
              Current filter is {activeFilterLabel}. Try searching across all verses or clear the search query.
            </p>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
              {filterId !== "all" && (
                <button
                  type="button"
                  onClick={() => setFilterId("all")}
                  className="rounded-full bg-[var(--vf-forest)] px-4 py-2 text-xs font-medium text-[var(--vf-accent-text)] hover:opacity-95 transition-opacity"
                >
                  Search All Verses
                </button>
              )}
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-4 py-2 text-xs font-medium text-[var(--vf-text)]"
              >
                Clear Search
              </button>
            </div>
          </div>
        ) : filterId === "liked" || filterId === "saved" ? (
          <div className="h-full flex flex-col items-center justify-center gap-3 px-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--vf-surface)] text-[var(--vf-muted)]">
              {filterId === "liked" ? (
                <Heart className="h-5 w-5" />
              ) : (
                <Bookmark className="h-5 w-5" />
              )}
            </div>
            <p className="text-sm font-medium text-[var(--vf-text)]">
              {filterId === "liked"
                ? "No Liked Moments yet"
                : "No Saved Verses yet"}
            </p>
            <p className="max-w-xs text-xs text-[var(--vf-muted)]">
              {filterId === "liked"
                ? "Double-tap any Scripture moment or tap Heart to collect verses you love in this account."
                : "Tap Save on any verse to build your personal saved library."}
            </p>
            <button
              type="button"
              onClick={() => setFilterId("featured")}
              className="mt-1 rounded-full bg-[var(--vf-forest)] px-4 py-2 text-xs font-medium text-[var(--vf-accent-text)] hover:opacity-95 transition-opacity"
            >
              Browse Featured Moments
            </button>
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center gap-3 text-sm text-[var(--vf-muted)]">
            <Loader2 className="h-6 w-6 animate-spin text-[var(--vf-gold)]" />
            <span>Gathering Scripture Moments...</span>
          </div>
        )
      ) : (
        <div
          ref={feedRef}
          onScroll={handleFeedScroll}
          tabIndex={0}
          aria-label="Shuffled Scripture Moments Stream"
          className="h-full w-full overflow-y-scroll snap-y snap-mandatory overscroll-y-contain vf-no-scrollbar focus:outline-none"
        >
          {slides.map((slide, idx) => {
            const liked = isLiked(slide);
            const bookmarked = isBookmarked(slide.key);
            const highlight = getHighlight(slide.key);
            const notes = getNotesForVerse(slide.key);
            const crossRefs = getCrossReferencesForVerse(
              slide.bookId,
              slide.chapter,
              slide.verse
            );
            const isLongVerse = slide.text.length > 220;
            const computedSize = showHindi
              ? isLongVerse
                ? Math.max(15, preferences.fontSize - 1)
                : Math.min(26, preferences.fontSize + (isFocus ? 3 : 2))
              : isLongVerse
              ? Math.max(17, preferences.fontSize + 1)
              : Math.min(34, preferences.fontSize + (isFocus ? 8 : 6));
            const hindiSize = Math.max(15, Math.round(computedSize * 0.9));
            const { companionEntry, hindiBook, hindiRef, bilingualText } =
              resolveSlideBilingualMeta(slide, {
                showHindi,
                isPrimaryHindi,
                companionTxId,
                companionVerses,
              });
            const glowIdx = ((slide.bookOrder || 1) + slide.chapter + slide.verse) % AMBIENT_GLOWS.length;
            const isJesusWords = showRedLetter && Boolean(slide.wordsOfJesus);
            const baseGlow = AMBIENT_GLOWS[glowIdx];
            const slideBackground = liked
              ? `radial-gradient(circle at 50% 42%, var(--vf-crimson-soft), transparent 52%), ${baseGlow}`
              : baseGlow;

            return (
              <section
                key={slide.slideId}
                aria-label={slide.reference}
                onClick={(e) => handleSlideTap(slide, e)}
                className={`relative h-full w-full snap-start snap-always shrink-0 flex items-center justify-center overflow-hidden touch-manipulation ${
                  isFocus
                    ? "pt-16 pb-20 sm:py-16"
                    : searchQuery.trim()
                    ? "pt-24 pb-24 md:py-16"
                    : "pt-16 pb-24 md:py-16"
                }`}
                style={{
                  backgroundImage: slideBackground,
                }}
              >
                {/* Coordinate-Aware Radiant Heart Burst Animation */}
                {heartBurst?.slideId === slide.slideId && (
                  <HeartBurstOverlay burst={heartBurst} />
                )}

                {/* Contemplative Breathing Halo When Enabled */}
                {breathGuide && idx === activeIndex && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  >
                    <div className="vf-breath-halo h-72 w-72 sm:h-96 sm:w-96 rounded-full border border-[var(--vf-gold)]/25 bg-[var(--vf-gold-soft)]/30 blur-2xl" />
                  </div>
                )}

                <div className="relative z-10 vf-container flex justify-center">
                  <div
                    className={`w-full max-w-2xl flex flex-col items-start md:items-center md:text-center ${
                      isFocus ? "" : "md:pr-20 lg:pr-0"
                    }`}
                  >
                    {/* Topic Pill (hidden in Pure Focus) */}
                    {!isFocus && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="mb-3 sm:mb-4 flex flex-wrap items-center md:justify-center gap-2"
                      >
                        <button
                          type="button"
                          onClick={() => setShowFilterSheet(true)}
                          title="Switch topic or filter"
                          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--vf-gold-soft)] px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--vf-text)] active:scale-95 transition-transform"
                        >
                          <Sparkles className="h-3 w-3 text-[var(--vf-gold)]" />
                          <span>{slide.categoryLabel || "Scripture"}</span>
                        </button>

                        <span className="text-[11px] font-medium text-[var(--vf-muted)] tabular-nums">
                          {idx + 1} / {slides.length}
                        </span>

                        {liked && (
                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery("");
                              setFilterId("liked");
                            }}
                            title="View all Liked Moments"
                            className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-crimson-soft)] border border-[var(--vf-crimson)]/35 px-2.5 py-0.5 text-[11px] font-medium text-[var(--vf-crimson)] hover:border-[var(--vf-crimson)] active:scale-95 transition-all"
                          >
                            <Heart className="h-3 w-3" fill="currentColor" />
                            <span>Liked</span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Scripture Quote (Primary + Bilingual Companion Below) */}
                    <div
                      className={`w-full overflow-y-auto vf-no-scrollbar rounded-3xl px-1 sm:px-3 py-1 transition-colors touch-manipulation ${
                        showHindi
                          ? isFocus
                            ? "max-h-[56dvh] sm:max-h-[64dvh]"
                            : "max-h-[43dvh] sm:max-h-[48dvh] md:max-h-[58dvh]"
                          : isFocus
                          ? "max-h-[58dvh]"
                          : "max-h-[50dvh] md:max-h-[54vh]"
                      } ${highlight ? `hl-${highlight.color} px-4 py-3.5 sm:px-6 sm:py-5` : ""}`}
                    >
                      <blockquote
                        lang={isPrimaryHindi ? "hi" : "en"}
                        className={`${
                          isPrimaryHindi ? "font-scripture-hindi" : fontClass
                        } vf-scripture-body leading-[1.6] tracking-[-0.01em] ${
                          isJesusWords ? "vf-jesus-words" : "text-[var(--vf-text)]"
                        }`}
                        style={{ fontSize: `${computedSize}px` }}
                      >
                        &ldquo;{slide.text}&rdquo;
                      </blockquote>

                      {showHindi && (
                        <div className="mt-3 sm:mt-4">
                          <div className="mb-2.5 sm:mb-3 flex items-center md:justify-center gap-2.5">
                            <span className="h-px w-6 sm:w-10 bg-[var(--vf-gold)]/45 shrink-0" />
                            <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-gold)]">
                              {isPrimaryHindi ? "English · WEB" : "हिन्दी · IRV"}
                            </span>
                            <span className="h-px flex-1 md:flex-none md:w-10 bg-[var(--vf-border-strong)]/60" />
                          </div>

                          {companionEntry?.status === "ok" && companionEntry.text ? (
                            <blockquote
                              lang={isPrimaryHindi ? "en" : "hi"}
                              className={`vf-animate-fade ${
                                isPrimaryHindi ? fontClass : "font-scripture-hindi"
                              } ${
                                showRedLetter && companionEntry.wordsOfJesus
                                  ? "vf-jesus-words"
                                  : "text-[var(--vf-text-soft)]"
                              }`}
                              style={{ fontSize: `${hindiSize}px` }}
                            >
                              &ldquo;{companionEntry.text}&rdquo;
                            </blockquote>
                          ) : companionEntry?.status === "unavailable" ? (
                            <p className="text-xs italic text-[var(--vf-muted)]">
                              {isPrimaryHindi
                                ? "English verse loads when online."
                                : "हिन्दी वचन ऑनलाइन होने पर लोड होगा।"}
                            </p>
                          ) : (
                            <div
                              aria-hidden="true"
                              className="space-y-2 py-1 md:mx-auto max-w-md animate-pulse"
                            >
                              <div className="h-3.5 w-full rounded-full bg-[var(--vf-border-strong)]/40" />
                              <div className="h-3.5 w-4/5 md:mx-auto rounded-full bg-[var(--vf-border-strong)]/30" />
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Reference + Attribution (English + Hindi Book Name) */}
                    <div className="mt-4 sm:mt-5 flex flex-wrap items-center md:justify-center gap-x-2.5 gap-y-1.5">
                      <span className="h-px w-5 sm:w-8 bg-[var(--vf-gold)] shrink-0" />
                      {isPrimaryHindi ? (
                        <>
                          {hindiRef && (
                            <cite
                              lang="hi"
                              className="not-italic font-scripture-hindi text-xs sm:text-sm font-semibold text-[var(--vf-forest)]"
                            >
                              {hindiRef} · IRV
                            </cite>
                          )}
                          {showHindi && (
                            <>
                              <span aria-hidden="true" className="text-xs text-[var(--vf-gold)]">
                                •
                              </span>
                              <span className="text-xs sm:text-sm font-semibold uppercase tracking-[0.12em] text-[var(--vf-text)]/85">
                                {slide.reference} · WEB
                              </span>
                            </>
                          )}
                        </>
                      ) : (
                        <>
                          <cite className="not-italic text-xs sm:text-sm font-semibold uppercase tracking-[0.12em] text-[var(--vf-forest)]">
                            {slide.reference} · {slide.translation}
                          </cite>
                          {showHindi && hindiRef && (
                            <>
                              <span aria-hidden="true" className="text-xs text-[var(--vf-gold)]">
                                •
                              </span>
                              <span
                                lang="hi"
                                className="font-scripture-hindi text-xs sm:text-sm font-semibold text-[var(--vf-text)]/90"
                              >
                                {hindiRef} · हिन्दी
                              </span>
                            </>
                          )}
                        </>
                      )}
                      {isFocus && liked && (
                        <Heart
                          aria-label="Liked verse"
                          className="h-3.5 w-3.5 text-[var(--vf-crimson)] shrink-0"
                          fill="currentColor"
                        />
                      )}
                      <span className="hidden md:inline-block h-px w-8 bg-[var(--vf-gold)] shrink-0" />
                    </div>

                    {/* Quick Study Badges (hidden in Pure Focus) */}
                    {!isFocus && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="mt-4 flex flex-wrap items-center md:justify-center gap-2"
                      >
                        <Link
                          href={`/read?book=${slide.bookId}&chapter=${slide.chapter}&verse=${slide.verse}`}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)]/90 px-4 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.98] transition-all"
                        >
                          <BookOpen className="h-3.5 w-3.5 text-[var(--vf-sage)] shrink-0" />
                          <span>
                            Read {slide.bookName} {slide.chapter}
                            {showHindi && hindiBook.name ? ` · ${hindiBook.name}` : ""}
                          </span>
                        </Link>

                        {crossRefs.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setDetailsVerse(slide)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--vf-gold)]/45 bg-[var(--vf-gold-soft)]/60 px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.98] transition-all"
                          >
                            <Link2 className="h-3 w-3 text-[var(--vf-gold)]" />
                            <span>Connected ({crossRefs.length})</span>
                          </button>
                        )}

                        {notes.length > 0 && (
                          <button
                            type="button"
                            onClick={() => openNoteModal(slide, notes[0])}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--vf-sage)]/50 bg-[var(--vf-sage-soft)] px-3.5 py-1.5 text-xs text-[var(--vf-text)] active:scale-[0.98] transition-all"
                          >
                            <NotebookPen className="h-3 w-3 text-[var(--vf-sage)]" />
                            <span>
                              {notes.length} {notes.length === 1 ? "note" : "notes"}
                            </span>
                          </button>
                        )}
                      </div>
                    )}

                    {idx === 0 && !isFocus && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          stepToIndex(1);
                        }}
                        className="mt-6 inline-flex items-center gap-1.5 text-xs text-[var(--vf-muted)] opacity-75 hover:opacity-100 hover:text-[var(--vf-text)] transition-all"
                      >
                        <span>Double-tap to Like · Scroll or press Space for next moment</span>
                        <ChevronDown className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Desktop Right-Side Vertical Moments Action Rail (hidden on mobile; replaced by bottom thumb dock) */}
                {!isFocus && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="hidden md:flex absolute right-[5%] bottom-8 z-10 flex-col items-center gap-2 max-h-[calc(100%-7.5rem)] overflow-y-auto vf-no-scrollbar py-1"
                  >
                    <button
                      type="button"
                      onClick={() => stepToIndex(idx - 1)}
                      disabled={idx === 0}
                      aria-label="Previous moment"
                      className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full vf-glass text-[var(--vf-muted)] hover:text-[var(--vf-text)] disabled:opacity-30 shadow-xs transition-colors"
                    >
                      <ChevronUp className="h-4 w-4" />
                    </button>

                    <RailButton
                      icon={Heart}
                      label={liked ? "Liked" : "Like"}
                      active={liked}
                      activeTone="crimson"
                      fillIcon={liked}
                      popNonce={heartBurst?.slideId === slide.slideId ? heartBurst.nonce : 0}
                      onClick={() => {
                        const res = toggleLike(slide);
                        if (res.liked) triggerHeartBurst(slide.slideId);
                        showToast(
                          res.liked ? `Liked ${slide.reference}` : "Removed from Liked Moments"
                        );
                      }}
                    />

                    <RailButton
                      icon={Bookmark}
                      label={bookmarked ? "Saved" : "Save"}
                      active={bookmarked}
                      fillIcon={bookmarked}
                      onClick={() => {
                        if (bookmarked) {
                          removeBookmark(slide.key);
                          showToast("Bookmark removed");
                        } else {
                          addBookmark(slide, { collectionId: "favorites" });
                          showToast(`Saved ${slide.reference}`);
                        }
                      }}
                    />

                    <div className="relative">
                      <RailButton
                        icon={Highlighter}
                        label="Highlight"
                        active={Boolean(highlight)}
                        onClick={() => setShowHighlightPalette((p) => !p)}
                      />
                      {showHighlightPalette && idx === activeIndex && (
                        <div className="vf-animate-pop absolute right-12 top-1/2 -translate-y-1/2 flex items-center gap-1.5 rounded-full vf-glass px-3 py-2 shadow-[var(--vf-shadow-float)]">
                          {HIGHLIGHT_COLORS.map((color) => (
                            <button
                              key={color.id}
                              type="button"
                              aria-label={`Highlight ${color.label}`}
                              onClick={() => {
                                setHighlight(slide, color.id);
                                setShowHighlightPalette(false);
                                showToast(`Highlighted in ${color.label}`);
                              }}
                              className={`h-5 w-5 rounded-full border ${
                                highlight?.color === color.id
                                  ? "border-[var(--vf-text)] scale-110"
                                  : "border-black/15"
                              }`}
                              style={{ backgroundColor: color.swatch }}
                            />
                          ))}
                          {highlight && (
                            <button
                              type="button"
                              onClick={() => {
                                removeHighlight(slide.key);
                                setShowHighlightPalette(false);
                                showToast("Highlight cleared");
                              }}
                              className="ml-1 text-[11px] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <RailButton
                      icon={Columns2}
                      label="Compare"
                      onClick={() => setCompareVerse(slide)}
                    />

                    <RailButton
                      icon={NotebookPen}
                      label="Note"
                      active={notes.length > 0}
                      onClick={() => openNoteModal(slide, notes[0] || null)}
                    />

                    <RailButton
                      icon={ImageIcon}
                      label="Card"
                      onClick={() => openVerseCardModal([slide], slide.reference)}
                    />

                    <RailButton
                      icon={Copy}
                      label="Copy"
                      onClick={async () => {
                        await copyToClipboard(bilingualText);
                        showToast(
                          showHindi && companionEntry?.text
                            ? `Copied ${slide.reference} (EN + HI)`
                            : `Copied ${slide.reference}`
                        );
                      }}
                    />

                    <RailButton
                      icon={Share2}
                      label="Share"
                      onClick={async () => {
                        const res = await shareContent({
                          title: slide.reference,
                          text: bilingualText,
                        });
                        if (res.ok && res.method === "clipboard") {
                          showToast(`Copied ${slide.reference} to share`);
                        }
                      }}
                    />

                    <RailButton
                      icon={Info}
                      label="Details"
                      onClick={() => setDetailsVerse(slide)}
                    />

                    <button
                      type="button"
                      onClick={() => stepToIndex(idx + 1)}
                      aria-label="Next moment"
                      className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full vf-glass text-[var(--vf-muted)] hover:text-[var(--vf-text)] shadow-xs transition-colors"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Mobile Floating Highlight Picker + One-Handed Thumb Action Dock */}
      {!isFocus && activeSlide && (
        <>
          {showHighlightPalette && (
            <div className="md:hidden absolute bottom-[4.85rem] inset-x-4 z-30 flex justify-center vf-animate-pop">
              <div className="inline-flex items-center gap-2 rounded-full vf-glass border border-[var(--vf-border-strong)] px-3.5 py-2 shadow-[var(--vf-shadow-float)]">
                <span className="text-[11px] font-medium text-[var(--vf-muted)] mr-0.5">
                  Tint
                </span>
                {HIGHLIGHT_COLORS.map((color) => (
                  <button
                    key={color.id}
                    type="button"
                    aria-label={`Highlight ${color.label}`}
                    onClick={() => {
                      setHighlight(activeSlide, color.id);
                      setShowHighlightPalette(false);
                      showToast(`Highlighted in ${color.label}`);
                    }}
                    className={`h-7 w-7 rounded-full border transition-transform active:scale-95 ${
                      activeSlideHighlight?.color === color.id
                        ? "border-[var(--vf-text)] scale-110 ring-2 ring-[var(--vf-gold)]/50"
                        : "border-black/15"
                    }`}
                    style={{ backgroundColor: color.swatch }}
                  />
                ))}
                {activeSlideHighlight && (
                  <button
                    type="button"
                    onClick={() => {
                      removeHighlight(activeSlide.key);
                      setShowHighlightPalette(false);
                      showToast("Highlight cleared");
                    }}
                    className="ml-0.5 rounded-full bg-[var(--vf-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--vf-text)]"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowHighlightPalette(false)}
                  aria-label="Close highlight colors"
                  className="flex h-6 w-6 items-center justify-center rounded-full text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          <div className="md:hidden pointer-events-none absolute bottom-2.5 inset-x-3 z-20 flex justify-center">
            <div className="pointer-events-auto w-full max-w-md grid grid-cols-6 gap-0.5 rounded-2xl vf-glass border border-[var(--vf-border-strong)] p-1 shadow-[var(--vf-shadow-float)]">
              <MobileDockButton
                icon={SlidersHorizontal}
                label="Filters"
                active={hasActiveFilterOrSearch}
                onClick={() => {
                  setShowHighlightPalette(false);
                  setShowFilterSheet(true);
                }}
              />

              <MobileDockButton
                icon={Heart}
                label={activeSlideLiked ? "Liked" : "Like"}
                active={activeSlideLiked}
                activeTone="crimson"
                fillIcon={activeSlideLiked}
                popNonce={
                  heartBurst?.slideId === activeSlide.slideId ? heartBurst.nonce : 0
                }
                onClick={() => {
                  const res = toggleLike(activeSlide);
                  if (res.liked) triggerHeartBurst(activeSlide.slideId);
                  showToast(
                    res.liked
                      ? `Liked ${activeSlide.reference}`
                      : "Removed from Liked Moments"
                  );
                }}
              />

              <MobileDockButton
                icon={Bookmark}
                label={activeSlideBookmarked ? "Saved" : "Save"}
                active={activeSlideBookmarked}
                fillIcon={activeSlideBookmarked}
                onClick={() => {
                  if (activeSlideBookmarked) {
                    removeBookmark(activeSlide.key);
                    showToast("Bookmark removed");
                  } else {
                    addBookmark(activeSlide, { collectionId: "favorites" });
                    showToast(`Saved ${activeSlide.reference}`);
                  }
                }}
              />

              <MobileDockButton
                icon={Highlighter}
                label="Highlight"
                active={Boolean(activeSlideHighlight) || showHighlightPalette}
                onClick={() => setShowHighlightPalette((p) => !p)}
              />

              <MobileDockButton
                icon={Type}
                label="Style"
                active={showAppearance}
                badgeDot={autoAdvanceMs > 0 || breathGuide}
                onClick={() => {
                  setShowHighlightPalette(false);
                  setShowAppearance(true);
                }}
              />

              <MobileDockButton
                icon={MoreHorizontal}
                label="More"
                active={showMoreSheet}
                badgeDot={activeSlideNotes.length > 0 || activeSlideCrossRefs.length > 0}
                onClick={() => {
                  setShowHighlightPalette(false);
                  setShowMoreSheet(true);
                }}
              />
            </div>
          </div>
        </>
      )}

      {showFilterSheet && (
        <MomentsFilterSheet
          filterId={filterId}
          searchQuery={searchQuery}
          activeTxId={activeTxId}
          likedCount={likedMoments.length}
          savedCount={bookmarks.length}
          onApplySelection={handleApplyFilterSelection}
          onClose={() => setShowFilterSheet(false)}
        />
      )}

      {showMoreSheet && activeSlide && (
        <MomentsMoreSheet
          slide={activeSlide}
          hindiRef={activeSlideMeta.hindiRef}
          hindiBookName={activeSlideMeta.hindiBook.name}
          showHindi={showHindi}
          hasCompanionText={Boolean(activeSlideMeta.companionEntry?.text)}
          notesCount={activeSlideNotes.length}
          crossRefsCount={activeSlideCrossRefs.length}
          activeIndex={activeIndex}
          slidesLength={slides.length}
          autoAdvanceMs={autoAdvanceMs}
          breathGuide={breathGuide}
          onPrev={() => stepToIndex(activeIndex - 1)}
          onNext={() => stepToIndex(activeIndex + 1)}
          onShuffle={handleReshuffle}
          onOpenNote={() => openNoteModal(activeSlide, activeSlideNotes[0] || null)}
          onOpenCompare={() => setCompareVerse(activeSlide)}
          onOpenCard={() => openVerseCardModal([activeSlide], activeSlide.reference)}
          onCopy={async () => {
            await copyToClipboard(activeSlideMeta.bilingualText);
            showToast(
              showHindi && activeSlideMeta.companionEntry?.text
                ? `Copied ${activeSlide.reference} (EN + HI)`
                : `Copied ${activeSlide.reference}`
            );
          }}
          onShare={async () => {
            const res = await shareContent({
              title: activeSlide.reference,
              text: activeSlideMeta.bilingualText,
            });
            if (res.ok && res.method === "clipboard") {
              showToast(`Copied ${activeSlide.reference} to share`);
            }
          }}
          onOpenDetails={() => setDetailsVerse(activeSlide)}
          onChangeAutoAdvance={setAutoAdvanceMs}
          onToggleBreathGuide={() => setBreathGuide((p) => !p)}
          onClose={() => setShowMoreSheet(false)}
        />
      )}

      {detailsVerse && (
        <VerseDetailsModal
          verse={detailsVerse}
          onClose={() => setDetailsVerse(null)}
        />
      )}

      {compareVerse && (
        <ParallelCompareModal
          book={{ id: compareVerse.bookId, name: compareVerse.bookName }}
          chapter={compareVerse.chapter}
          selectedVerses={[compareVerse.verse]}
          primaryVerses={[compareVerse]}
          primaryTxId={activeTxId}
          sourceMode={preferences.dataSourceMode || "auto"}
          onClose={() => setCompareVerse(null)}
        />
      )}

      {/* Mobile Bottom Sheet for Moments Typography & Meditation */}
      {showAppearance && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Moments Appearance"
          className="md:hidden fixed inset-0 z-50 flex items-end bg-black/45 backdrop-blur-xs vf-animate-fade"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAppearance(false);
          }}
        >
          <div
            ref={mobileAppearanceRef}
            className="w-full max-h-[82dvh] overflow-y-auto vf-animate-sheet rounded-t-3xl vf-card p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
          >
            <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-[var(--vf-border-strong)]" />
            <MomentsAppearanceBody
              preferences={preferences}
              theme={theme}
              setTheme={setTheme}
              updatePreference={updatePreference}
              autoAdvanceMs={autoAdvanceMs}
              onChangeAutoAdvance={setAutoAdvanceMs}
              breathGuide={breathGuide}
              onToggleBreathGuide={() => setBreathGuide((p) => !p)}
              onClose={() => setShowAppearance(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function HeartBurstOverlay({ burst }) {
  return (
    <div
      key={burst.nonce}
      aria-hidden="true"
      className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2"
      style={{
        left: `${burst.xPct}%`,
        top: `${burst.yPct}%`,
      }}
    >
      {/* Expanding halo ring */}
      <span className="vf-animate-heart-ring absolute left-1/2 top-1/2 -ml-12 -mt-12 h-24 w-24 rounded-full border-2 border-[var(--vf-crimson)]/55 bg-[var(--vf-gold-soft)]/35" />

      {/* Ascending mini hearts & gold sparkles */}
      <span className="vf-animate-heart-float-1 absolute left-1/2 top-1/2 -ml-2.5 -mt-2.5 text-[var(--vf-crimson)]">
        <Heart className="h-5 w-5" fill="currentColor" />
      </span>
      <span className="vf-animate-heart-float-2 absolute left-1/2 top-1/2 -ml-2 -mt-2 text-[var(--vf-crimson)]">
        <Heart className="h-4 w-4" fill="currentColor" />
      </span>
      <span className="vf-animate-heart-float-3 absolute left-1/2 top-1/2 -ml-2 -mt-2 text-[var(--vf-gold)]">
        <Sparkles className="h-4 w-4" />
      </span>
      <span className="vf-animate-heart-float-4 absolute left-1/2 top-1/2 -ml-2 -mt-2 text-[var(--vf-gold)]">
        <Heart className="h-3.5 w-3.5" fill="currentColor" />
      </span>

      {/* Primary Hero Heart */}
      <div className="vf-animate-heart-burst relative flex h-24 w-24 items-center justify-center rounded-full bg-[var(--vf-crimson-soft)]/90 backdrop-blur-xs shadow-[var(--vf-shadow-float)] border border-[var(--vf-crimson)]/45">
        <Heart
          className="h-12 w-12 text-[var(--vf-crimson)] drop-shadow-sm"
          fill="currentColor"
        />
      </div>
    </div>
  );
}

function MobileDockButton({
  icon: Icon,
  label,
  active = false,
  activeTone = "gold",
  fillIcon = false,
  badgeDot = false,
  popNonce = 0,
  onClick,
}) {
  const activeColor =
    activeTone === "crimson"
      ? "bg-[var(--vf-crimson-soft)] text-[var(--vf-crimson)]"
      : "bg-[var(--vf-gold-soft)] text-[var(--vf-gold)]";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-medium transition-all active:scale-95 ${
        active ? activeColor : "text-[var(--vf-text-soft)] hover:text-[var(--vf-text)]"
      }`}
    >
      <span className="relative flex h-5 w-5 items-center justify-center">
        <Icon
          key={popNonce ? `dock-pop-${popNonce}` : "dock-icon"}
          className={`h-4 w-4 ${popNonce ? "vf-animate-heart-pop" : ""}`}
          fill={fillIcon ? "currentColor" : "none"}
          strokeWidth={active ? 2.1 : 1.85}
        />
        {badgeDot && (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-0.5 h-1.5 w-1.5 rounded-full bg-[var(--vf-gold)]"
          />
        )}
      </span>
      <span className="truncate max-w-full leading-none">{label}</span>
    </button>
  );
}

function RailButton({
  icon: Icon,
  label,
  active = false,
  activeTone = "gold",
  fillIcon = false,
  popNonce = 0,
  onClick,
}) {
  const activeClasses =
    activeTone === "crimson"
      ? "border-[var(--vf-crimson)] text-[var(--vf-crimson)] bg-[var(--vf-crimson-soft)] shadow-[0_0_0_2px_rgba(143,57,61,0.12)]"
      : "border-[var(--vf-gold)] text-[var(--vf-gold)]";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className="group flex flex-col items-center gap-0.5 active:scale-95 transition-transform"
    >
      <span
        className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full vf-glass shadow-xs transition-all group-hover:scale-105 ${
          active
            ? activeClasses
            : "text-[var(--vf-text-soft)] hover:text-[var(--vf-text)]"
        }`}
      >
        <Icon
          key={popNonce ? `pop-${popNonce}` : "icon"}
          className={`h-4 w-4 ${popNonce ? "vf-animate-heart-pop" : ""}`}
          fill={fillIcon ? "currentColor" : "none"}
        />
      </span>
      <span className="hidden sm:block text-[10px] font-medium text-[var(--vf-muted)]">
        {label}
      </span>
    </button>
  );
}
