"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Bookmark,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Copy,
  Crown,
  Film,
  Flame,
  Heart,
  HeartHandshake,
  Image as ImageIcon,
  Languages,
  Music,
  Pause,
  Play,
  Shuffle,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import VideoReelsView from "@/components/reels/VideoReelsView";
import {
  JESUS_REEL_CHANNELS,
  buildPrayBackToJesusTemplate,
} from "@/data/jesusGloryData";
import { buildJesusReelsFeed } from "@/lib/bible/jesusReelsFeed";
import { loadPassage } from "@/lib/bible/bibleProvider";
import { makeVerseKey } from "@/lib/bible/bibleReferences";
import { getTranslationMeta, resolveTranslationId } from "@/lib/bible/bibleTranslations";
import { createWorshipAmbientPlayer } from "@/lib/audio/worshipAmbient";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useCompetitionPrep } from "@/hooks/useCompetitionPrep";
import { useMomentLikes } from "@/hooks/useMomentLikes";
import { usePrayers } from "@/hooks/usePrayers";
import { useReelAmens } from "@/hooks/useReelAmens";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";
import { useAppShell } from "@/components/shared/AppContext";
import { HindiCompanionBlock, HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";
import { copyToClipboard } from "@/lib/utils/share";

const VALID_CHANNEL_IDS = new Set(JESUS_REEL_CHANNELS.map((c) => c.id));

const GLOW_STYLES = {
  gold: "radial-gradient(circle at 50% 20%, rgba(201, 155, 65, 0.24), transparent 55%), radial-gradient(circle at 80% 78%, rgba(46, 98, 72, 0.22), transparent 55%)",
  crimson:
    "radial-gradient(circle at 50% 18%, rgba(185, 72, 72, 0.26), transparent 55%), radial-gradient(circle at 22% 82%, rgba(201, 155, 65, 0.18), transparent 56%)",
  emerald:
    "radial-gradient(circle at 48% 22%, rgba(46, 114, 82, 0.26), transparent 56%), radial-gradient(circle at 78% 80%, rgba(201, 155, 65, 0.2), transparent 54%)",
};

function fisherYatesShuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function JesusReelsClient() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0b0e0d]" />}>
      <JesusReelsRouter />
    </Suspense>
  );
}

function JesusReelsRouter() {
  const searchParams = useSearchParams();
  const rawMode = searchParams.get("mode");
  const rawUrlChannel = searchParams.get("channel");
  const activeUrlChannel =
    rawUrlChannel && VALID_CHANNEL_IDS.has(rawUrlChannel) ? rawUrlChannel : null;

  const urlDerivedMode =
    rawMode === "scripture" || (Boolean(activeUrlChannel) && rawMode !== "video")
      ? "scripture"
      : "video";

  const [modeOverride, setModeOverride] = useState({
    urlMode: null,
    mode: null,
  });

  const activeMode =
    modeOverride.urlMode === urlDerivedMode && modeOverride.mode
      ? modeOverride.mode
      : urlDerivedMode;

  const selectMode = useCallback(
    (nextMode) => {
      setModeOverride({ urlMode: urlDerivedMode, mode: nextMode });
    },
    [urlDerivedMode]
  );

  const isDarkVideo = activeMode === "video";
  const modeSwitcher = (
    <div
      role="tablist"
      aria-label="Reels Mode"
      className={`inline-flex items-center rounded-full border p-0.5 shrink-0 ${
        isDarkVideo
          ? "border-white/20 bg-black/70 text-white"
          : "border-[var(--vf-border)] vf-glass text-[var(--vf-text)] shadow-[var(--vf-shadow-soft)]"
      }`}
    >
      <button
        type="button"
        role="tab"
        aria-selected={activeMode === "video"}
        onClick={() => selectMode("video")}
        className={`inline-flex items-center gap-1 rounded-full px-2.5 sm:px-3 py-0.5 sm:py-1 text-[11px] sm:text-xs font-semibold transition-all ${
          activeMode === "video"
            ? "bg-[#c8a96a] text-[#111513] shadow-xs"
            : isDarkVideo
            ? "text-white/75 hover:text-white"
            : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
        }`}
      >
        <Film className="h-3 w-3" />
        <span>Video</span>
        <span className="hidden sm:inline">Reels</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeMode === "scripture"}
        onClick={() => selectMode("scripture")}
        className={`inline-flex items-center gap-1 rounded-full px-2.5 sm:px-3 py-0.5 sm:py-1 text-[11px] sm:text-xs font-semibold transition-all ${
          activeMode === "scripture"
            ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] shadow-xs"
            : isDarkVideo
            ? "text-white/75 hover:text-white"
            : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
        }`}
      >
        <Crown className="h-3 w-3" />
        <span>Verses</span>
      </button>
    </div>
  );

  if (activeMode === "video") {
    return <VideoReelsView modeSwitcher={modeSwitcher} />;
  }

  return (
    <ScriptureReelsView
      activeUrlChannel={activeUrlChannel}
      modeSwitcher={modeSwitcher}
    />
  );
}

function ScriptureReelsView({ activeUrlChannel, modeSwitcher }) {
  const [channelOverride, setChannelOverride] = useState({
    urlChannel: null,
    channelId: null,
  });

  const channelId =
    channelOverride.urlChannel === activeUrlChannel && channelOverride.channelId
      ? channelOverride.channelId
      : activeUrlChannel ?? "all-glory";

  const setChannelId = useCallback(
    (nextId) => {
      setChannelOverride({ urlChannel: activeUrlChannel, channelId: nextId });
    },
    [activeUrlChannel]
  );

  const hydrated = useIsHydrated();
  const { preferences, setShowHindiCompanion } = useReadingPreferences();
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const { isLiked, likeMoment } = useMomentLikes();
  const { getAmenCount, hasAmened, addAmen } = useReelAmens();
  const { addPrayer } = usePrayers();
  const { importVersesBatch } = useCompetitionPrep();
  const { openVerseCardModal, showToast } = useAppShell();

  const activeTxId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });
  const activeTxAbbr = getTranslationMeta(activeTxId)?.abbreviation || "WEB";
  const showHindi = hydrated ? preferences.showHindiCompanion !== false : true;
  const showRedLetter = hydrated ? preferences.redLetter !== false : true;

  const baseReels = useMemo(() => {
    const opts = hydrated ? {} : { skipCustom: true, skipClientCache: true };
    const tx = hydrated ? activeTxId : "ENGWEBP";
    return buildJesusReelsFeed(channelId, tx, opts);
  }, [activeTxId, channelId, hydrated]);

  const [shuffledState, setShuffledState] = useState({
    key: "",
    orderIds: null,
  });
  const feedSignature = `${channelId}:${activeTxId}`;

  const reels = useMemo(() => {
    if (
      shuffledState.key === feedSignature &&
      Array.isArray(shuffledState.orderIds)
    ) {
      const byId = new Map(baseReels.map((r) => [r.reelId, r]));
      const ordered = shuffledState.orderIds
        .map((id) => byId.get(id))
        .filter(Boolean);
      if (ordered.length > 0) return ordered;
    }
    return baseReels;
  }, [baseReels, feedSignature, shuffledState]);

  const [activeIndexState, setActiveIndexState] = useState({
    signature: feedSignature,
    idx: 0,
  });
  const activeIndex =
    activeIndexState.signature === feedSignature
      ? Math.min(activeIndexState.idx, Math.max(0, reels.length - 1))
      : 0;

  const setActiveIndex = useCallback(
    (next) => {
      setActiveIndexState((prev) => {
        const current = prev.signature === feedSignature ? prev.idx : 0;
        const resolved = typeof next === "function" ? next(current) : next;
        return {
          signature: feedSignature,
          idx: Math.max(0, Math.min(Math.max(0, reels.length - 1), resolved)),
        };
      });
    },
    [feedSignature, reels.length]
  );

  // Resolved passages cache for verses outside bundled chapters (cross/risen/prophecy/signs)
  const [resolvedPassages, setResolvedPassages] = useState({});
  const [ambientPlaying, setAmbientPlaying] = useState(false);
  const [handsFreeStream, setHandsFreeStream] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [holdingPause, setHoldingPause] = useState(false);
  const [heartBurst, setHeartBurst] = useState(null);
  const [prayDrawerReel, setPrayDrawerReel] = useState(null);
  const [prayForm, setPrayForm] = useState({ title: "", details: "" });

  const containerRef = useRef(null);
  const ambientRef = useRef(null);
  const lastTapRef = useRef({ time: 0, slideId: null });
  const holdTimerRef = useRef(null);
  const holdActiveRef = useRef(false);
  const advanceTimerRef = useRef(null);

  const currentReel = reels[activeIndex] || null;

  // Scroll container reset when switching channel
  useEffect(() => {
    const el = containerRef.current;
    if (el) el.scrollTo({ top: 0, behavior: "auto" });
  }, [feedSignature]);

  // Clean up Web Audio + SpeechSynthesis on unmount
  useEffect(() => {
    return () => {
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      ambientRef.current?.destroy();
      ambientRef.current = null;
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Hydrate nearby reels (primary & secondary specs) asynchronously
  useEffect(() => {
    if (!hydrated || reels.length === 0) return;
    let cancelled = false;
    const targets = reels.slice(Math.max(0, activeIndex - 1), Math.min(reels.length, activeIndex + 3));

    const fetchSpec = async (spec, tx) => {
      if (!spec?.bookId) return;
      const cacheKey = `${tx}:${spec.bookId}:${spec.chapter}:${spec.verse}:${spec.endVerse || spec.verse}`;
      const res = await loadPassage(spec, {
        translation: tx,
        sourceMode: preferences.dataSourceMode || "auto",
      });
      if (!cancelled && res?.status === "ok") {
        setResolvedPassages((prev) =>
          prev[cacheKey] ? prev : { ...prev, [cacheKey]: res }
        );
      }
    };

    for (const r of targets) {
      fetchSpec(r.spec, activeTxId);
      if (r.secondarySpec) fetchSpec(r.secondarySpec, activeTxId);
    }

    return () => {
      cancelled = true;
    };
  }, [activeIndex, activeTxId, hydrated, preferences.dataSourceMode, reels]);

  const getResolvedSpec = useCallback(
    (spec, fallbackText, fallbackRef) => {
      if (!spec?.bookId) {
        return { text: fallbackText, reference: fallbackRef, translation: activeTxAbbr, verses: null };
      }
      const key = `${activeTxId}:${spec.bookId}:${spec.chapter}:${spec.verse}:${spec.endVerse || spec.verse}`;
      const hit = hydrated ? resolvedPassages[key] : null;
      if (hit?.status === "ok") {
        return {
          text: hit.text,
          reference: hit.reference,
          translation: hit.translation || activeTxAbbr,
          translationId: hit.translationId || activeTxId,
          wordsOfJesus: Boolean(hit.verses?.[0]?.wordsOfJesus),
          verses: hit.verses,
        };
      }
      return {
        text: fallbackText,
        reference: fallbackRef,
        translation: activeTxAbbr,
        translationId: activeTxId,
        wordsOfJesus: false,
        verses: null,
      };
    },
    [activeTxAbbr, activeTxId, hydrated, resolvedPassages]
  );

  const stepToIndex = useCallback(
    (targetIdx) => {
      const container = containerRef.current;
      if (!container || reels.length === 0) return;
      const clamped = Math.max(0, Math.min(reels.length - 1, targetIdx));
      const slideHeight = container.clientHeight;
      if (!slideHeight) return;
      container.scrollTo({
        top: clamped * slideHeight,
        behavior: "smooth",
      });
      setActiveIndex(clamped);
    },
    [reels.length, setActiveIndex]
  );

  const handleScroll = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const h = container.clientHeight || 1;
    const nextIdx = Math.round(container.scrollTop / h);
    if (nextIdx >= 0 && nextIdx < reels.length && nextIdx !== activeIndex) {
      setActiveIndex(nextIdx);
    }
  }, [activeIndex, reels.length, setActiveIndex]);

  // Speak single reel with optional auto-advance callback
  const stopSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const speakReel = useCallback(
    (reel, onComplete = null) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        showToast("Voice narration is not supported in this browser");
        onComplete?.();
        return;
      }
      const resolved = getResolvedSpec(reel.spec, reel.text, reel.reference);
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(
        `${reel.jesusTitle}. ${resolved.text}. ${resolved.reference}.`
      );
      utterance.rate = 0.88;
      utterance.pitch = 0.98;
      utterance.onend = () => {
        setIsSpeaking(false);
        onComplete?.();
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
      };
      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    },
    [getResolvedSpec, showToast]
  );

  // Hands-free Worship Stream: Voice + Auto-Advance cleanly pauses on Hold or Drawer Open
  useEffect(() => {
    if (advanceTimerRef.current) {
      clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    if (!handsFreeStream || holdingPause || prayDrawerReel || !currentReel) {
      return;
    }

    let cancelled = false;
    const goNext = () => {
      if (cancelled) return;
      advanceTimerRef.current = setTimeout(() => {
        if (cancelled) return;
        const nextIdx = activeIndex + 1 >= reels.length ? 0 : activeIndex + 1;
        stepToIndex(nextIdx);
      }, 1800);
    };

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      speakReel(currentReel, goNext);
    } else {
      advanceTimerRef.current = setTimeout(() => {
        if (cancelled) return;
        const nextIdx = activeIndex + 1 >= reels.length ? 0 : activeIndex + 1;
        stepToIndex(nextIdx);
      }, 10000);
    }

    return () => {
      cancelled = true;
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    };
  }, [
    activeIndex,
    currentReel,
    handsFreeStream,
    holdingPause,
    prayDrawerReel,
    reels.length,
    speakReel,
    stepToIndex,
  ]);

  const toggleAmbientPad = () => {
    if (!ambientRef.current) {
      ambientRef.current = createWorshipAmbientPlayer();
    }
    if (ambientPlaying) {
      ambientRef.current.stop();
      setAmbientPlaying(false);
      showToast("Worship pad paused");
    } else {
      const ok = ambientRef.current.start();
      if (ok) {
        setAmbientPlaying(true);
        showToast("Gentle worship pad playing");
      } else {
        showToast("Audio unavailable in this browser");
      }
    }
  };

  const toggleHandsFreeStream = () => {
    if (handsFreeStream) {
      setHandsFreeStream(false);
      stopSpeech();
      showToast("Auto Worship Stream paused");
    } else {
      setHandsFreeStream(true);
      showToast("Hands-free Jesus Stream active");
    }
  };

  const triggerLikeBurst = useCallback(
    (reel, clientX, clientY) => {
      const resolved = getResolvedSpec(reel.spec, reel.text, reel.reference);
      const alreadyLiked = isLiked(reel.canonicalId);
      likeMoment({
        canonicalId: reel.canonicalId,
        bookId: reel.spec.bookId,
        chapter: reel.spec.chapter,
        verse: reel.spec.verse,
        translationId: resolved.translationId || activeTxId,
        translation: resolved.translation || activeTxAbbr,
        reference: resolved.reference,
        text: resolved.text,
      });
      setHeartBurst({
        reelId: reel.reelId,
        id: Date.now(),
        x: clientX ?? null,
        y: clientY ?? null,
      });
      setTimeout(() => setHeartBurst(null), 820);
      showToast(alreadyLiked ? `Liked · ${resolved.reference}` : `Loved ${resolved.reference}`);
    },
    [activeTxAbbr, activeTxId, getResolvedSpec, isLiked, likeMoment, showToast]
  );

  // Hold-to-Pause + Double-Tap Like pointer handling
  const handlePointerDown = useCallback((e) => {
    if (e.target.closest("button, a, input, textarea")) return;
    holdActiveRef.current = false;
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    holdTimerRef.current = setTimeout(() => {
      holdActiveRef.current = true;
      setHoldingPause(true);
    }, 240);
  }, []);

  const releaseHold = useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (holdActiveRef.current) {
      setHoldingPause(false);
    }
  }, []);

  const handleSlideTap = useCallback(
    (reel, e) => {
      if (e.target.closest("button, a, input, textarea")) return;
      if (holdActiveRef.current) {
        holdActiveRef.current = false;
        return;
      }
      const now = Number(e.timeStamp) || 0;
      const isDouble =
        lastTapRef.current.reelId === reel.reelId &&
        now > 0 &&
        now - lastTapRef.current.time < 340;
      if (isDouble) {
        lastTapRef.current = { time: 0, reelId: null };
        const rect = e.currentTarget.getBoundingClientRect();
        const x = typeof e.clientX === "number" && e.clientX > 0 ? e.clientX - rect.left : null;
        const y = typeof e.clientY === "number" && e.clientY > 0 ? e.clientY - rect.top : null;
        triggerLikeBurst(reel, x, y);
      } else {
        lastTapRef.current = { time: now, reelId: reel.reelId };
      }
    },
    [triggerLikeBurst]
  );

  const handleAmen = (reel) => {
    const nextCount = addAmen(reel.canonicalId);
    showToast(`Amen · ${reel.jesusTitle} (${nextCount})`);
  };

  const handleAddToComp = (reel) => {
    const resolved = getResolvedSpec(reel.spec, reel.text, reel.reference);
    const res = importVersesBatch([
      {
        bookId: reel.spec.bookId,
        bookName: reel.spec.bookId,
        chapter: reel.spec.chapter,
        verse: reel.spec.verse,
        reference: resolved.reference,
        text: resolved.text,
      },
    ]);
    const added = res.addedNew + res.enabledExisting;
    showToast(
      added > 0
        ? `Added ${resolved.reference} to Competition Sheet`
        : `${resolved.reference} is already in Competition Sheet`
    );
  };

  const openPrayDrawer = (reel) => {
    const resolved = getResolvedSpec(reel.spec, reel.text, reel.reference);
    const draft = buildPrayBackToJesusTemplate({
      reference: resolved.reference,
      text: resolved.text,
      jesusTitle: reel.jesusTitle,
      prayerPrompt: reel.prayerPrompt,
    });
    setPrayForm({ title: draft.title, details: draft.details });
    setPrayDrawerReel({ reel, resolved });
  };

  const handleSavePrayer = (e) => {
    e.preventDefault();
    if (!prayDrawerReel) return;
    addPrayer({
      title: prayForm.title,
      details: prayForm.details,
      category: "praise",
      anchorRef: prayDrawerReel.resolved.reference,
      bookId: prayDrawerReel.reel.spec.bookId,
      chapter: prayDrawerReel.reel.spec.chapter,
      verse: prayDrawerReel.reel.spec.verse,
    });
    showToast("Saved worship prayer to Prayer Journal");
    setPrayDrawerReel(null);
  };

  const activeChannelObj =
    JESUS_REEL_CHANNELS.find((c) => c.id === channelId) || JESUS_REEL_CHANNELS[0];

  const progressPct =
    reels.length > 0 ? Math.round(((activeIndex + 1) / reels.length) * 100) : 0;

  return (
    <div className="relative flex flex-col h-[calc(100dvh-7.5rem-env(safe-area-inset-bottom))] md:h-[calc(100dvh-4rem)] w-full overflow-hidden bg-[var(--vf-bg)]">
      {/* Top Story Segment Progress Bar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 z-40 h-0.5 bg-[var(--vf-border)]/50"
      >
        <div
          className="h-full bg-gradient-to-r from-[var(--vf-gold)] via-[var(--vf-crimson)] to-[var(--vf-gold)] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Compact Top Control Header (aligned to .vf-container, cleanly above Verses stage) */}
      <div className="shrink-0 border-b border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/90 backdrop-blur-md z-30">
        <div className="vf-container py-1.5 flex flex-col gap-1">
          {/* Row 1: Mode Pill + Crisp Icon Controls */}
          <div className="flex items-center justify-between gap-1.5">
            <div>{modeSwitcher}</div>

            <div className="flex items-center gap-0.5 rounded-full border border-[var(--vf-border)] bg-[var(--vf-bg)]/80 px-1 py-0.5">
              <button
                type="button"
                aria-pressed={ambientPlaying}
                onClick={toggleAmbientPad}
                title="Toggle soft offline worship pad"
                aria-label="Toggle worship pad"
                className={`flex h-6 w-6 sm:h-7 sm:w-auto sm:px-2 items-center justify-center gap-1 rounded-full text-[11px] font-medium transition-colors ${
                  ambientPlaying
                    ? "bg-[var(--vf-gold-soft)] text-[var(--vf-gold)] border border-[var(--vf-gold)]/45"
                    : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                <Music className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{ambientPlaying ? "Pad On" : "Pad"}</span>
              </button>

              <button
                type="button"
                aria-pressed={handsFreeStream}
                onClick={toggleHandsFreeStream}
                title="Hands-free voice & auto-next Jesus stream"
                aria-label="Toggle auto stream"
                className={`flex h-6 w-6 sm:h-7 sm:w-auto sm:px-2 items-center justify-center gap-1 rounded-full text-[11px] font-medium transition-colors ${
                  handsFreeStream
                    ? "bg-[var(--vf-crimson-soft)] text-[var(--vf-crimson)] border border-[var(--vf-crimson)]/40"
                    : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                {handsFreeStream ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{handsFreeStream ? "Stream" : "Auto"}</span>
              </button>

              <button
                type="button"
                aria-pressed={showHindi}
                onClick={() => setShowHindiCompanion(!showHindi)}
                title="Toggle Hindi companion text"
                aria-label="Toggle Hindi text"
                className={`flex h-6 w-6 sm:h-7 sm:w-auto sm:px-2 items-center justify-center gap-1 rounded-full text-[11px] font-medium transition-colors ${
                  showHindi
                    ? "bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                    : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                <Languages className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
                <span className="hidden md:inline font-scripture-hindi">हिन्दी</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShuffledState({
                    key: feedSignature,
                    orderIds: fisherYatesShuffle(baseReels.map((r) => r.reelId)),
                  });
                  setActiveIndex(0);
                  showToast(`Shuffled ${activeChannelObj.label} Reels`);
                }}
                aria-label="Shuffle reels"
                title="Shuffle Jesus Reels"
                className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)] transition-colors"
              >
                <Shuffle className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Row 2: Single-Line Horizontal Scrollable Channel Strip */}
          <div className="flex items-center gap-1 overflow-x-auto vf-no-scrollbar">
            {JESUS_REEL_CHANNELS.map((ch) => {
              const active = ch.id === channelId;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setChannelId(ch.id)}
                  className={`rounded-full px-2.5 py-0.5 text-[10px] sm:text-[11px] font-medium whitespace-nowrap transition-all shrink-0 ${
                    active
                      ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] shadow-xs"
                      : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {ch.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Subtle Pause / Hold Status Badge */}
      {holdingPause && (
        <div className="pointer-events-none absolute top-28 inset-x-0 z-30 flex justify-center">
          <span className="rounded-full bg-black/70 text-white px-3 py-1 text-[11px] font-medium backdrop-blur-xs">
            Paused while holding
          </span>
        </div>
      )}

      {/* Main Snap-Scroll Reel Viewport */}
      <div className="relative flex-1 min-h-0 w-full overflow-hidden">
      <div
        ref={containerRef}
        onScroll={handleScroll}
        tabIndex={0}
        aria-label="Jesus Glorifying Scripture Reels"
        className="absolute inset-0 overflow-y-scroll snap-y snap-mandatory scroll-smooth vf-no-scrollbar focus:outline-none touch-pan-y"
      >
        {reels.map((reel, idx) => {
          const resolved = getResolvedSpec(reel.spec, reel.text, reel.reference);
          const secondaryResolved = reel.secondarySpec
            ? getResolvedSpec(
                reel.secondarySpec,
                reel.otText || "",
                reel.otRefLabel || ""
              )
            : null;
          const liked = isLiked(reel.canonicalId);
          const amenCount = getAmenCount(reel.canonicalId);
          const amened = hasAmened(reel.canonicalId);
          const isJesusWords = showRedLetter && (Boolean(reel.wordsOfJesus) || Boolean(resolved.wordsOfJesus));

          return (
            <section
              key={reel.reelId}
              aria-label={reel.heading || reel.jesusTitle}
              onPointerDown={handlePointerDown}
              onPointerUp={releaseHold}
              onPointerCancel={releaseHold}
              onPointerLeave={releaseHold}
              onClick={(e) => handleSlideTap(reel, e)}
              className="relative h-full w-full snap-start snap-always shrink-0 flex items-center justify-center overflow-hidden py-4 select-none"
              style={{
                backgroundImage: GLOW_STYLES[reel.glowTone] || GLOW_STYLES.gold,
              }}
            >
              {/* Double-tap heart burst overlay */}
              {heartBurst?.reelId === reel.reelId && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
                >
                  <div
                    className="vf-animate-heart-burst flex h-24 w-24 items-center justify-center rounded-full bg-[var(--vf-crimson-soft)]/90 border border-[var(--vf-crimson)]/45 shadow-[var(--vf-shadow-float)]"
                    style={
                      heartBurst.x !== null && heartBurst.y !== null
                        ? { position: "absolute", left: heartBurst.x - 48, top: heartBurst.y - 48 }
                        : undefined
                    }
                  >
                    <Heart className="h-12 w-12 text-[var(--vf-crimson)]" fill="currentColor" />
                  </div>
                </div>
              )}

              {/* Animated Sanctuary Radiance Ring during Stream */}
              {(handsFreeStream || ambientPlaying) && idx === activeIndex && !holdingPause && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                >
                  <div className="vf-breath-halo h-72 w-72 sm:h-[26rem] sm:w-[26rem] rounded-full border border-[var(--vf-gold)]/25 bg-[var(--vf-gold-soft)]/20 blur-2xl" />
                </div>
              )}

              <div className="relative z-10 vf-container flex justify-center">
                <div className="w-full max-w-2xl flex flex-col items-start md:items-center md:text-center pr-14 sm:pr-16 md:pr-20 lg:pr-0">
                  {/* Reverence Pill & Counter */}
                  <div className="mb-3 flex flex-wrap items-center md:justify-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/45 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-text)]">
                      <Crown className="h-3 w-3 text-[var(--vf-gold)]" />
                      <span>{reel.jesusTitle}</span>
                    </span>
                    <span className="text-[11px] font-medium text-[var(--vf-muted)] tabular-nums">
                      {idx + 1} / {reels.length}
                    </span>
                    {amened && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-forest-soft)] border border-[var(--vf-forest)]/30 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--vf-forest)]">
                        <Flame className="h-3 w-3 text-[var(--vf-gold)]" />
                        Amen ×{amenCount}
                      </span>
                    )}
                  </div>

                  {reel.heading && (
                    <h2 className="font-serif-display text-lg sm:text-xl font-medium text-[var(--vf-gold)] mb-2.5">
                      {reel.heading}
                    </h2>
                  )}

                  {/* Paired Prophecy Promise Card when present */}
                  {reel.otRefLabel && secondaryResolved?.text && (
                    <div className="mb-3 w-full rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/75 px-3.5 py-2.5 text-left backdrop-blur-xs">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--vf-gold)]">
                        OT Promise ({reel.otRefLabel})
                      </span>
                      <p className="text-xs sm:text-sm text-[var(--vf-text-soft)] leading-relaxed mt-0.5 line-clamp-3">
                        &ldquo;{secondaryResolved.text}&rdquo;
                      </p>
                    </div>
                  )}

                  {/* Main Bilingual Verse */}
                  <div className="w-full max-h-[44dvh] sm:max-h-[48dvh] overflow-y-auto vf-no-scrollbar rounded-3xl px-1 sm:px-3 py-1">
                    <blockquote
                      className={`font-scripture-newsreader text-lg sm:text-2xl md:text-[1.65rem] leading-[1.6] tracking-[-0.01em] ${
                        isJesusWords ? "vf-jesus-words" : "text-[var(--vf-text)]"
                      }`}
                    >
                      &ldquo;{resolved.text}&rdquo;
                    </blockquote>

                    {showHindi && (
                      <div className="mt-3 pt-3 border-t border-[var(--vf-border)]/55">
                        <HindiCompanionBlock
                          bookId={reel.spec.bookId}
                          chapter={reel.spec.chapter}
                          verse={reel.spec.verse}
                          endVerse={reel.spec.endVerse}
                          primaryTranslationId={resolved.translationId || activeTxId}
                          showReference={false}
                        />
                      </div>
                    )}
                  </div>

                  {/* Reference + Compact Quick Pills */}
                  <div className="mt-3.5 flex flex-wrap items-center md:justify-center gap-2">
                    <cite className="not-italic text-xs sm:text-sm font-semibold uppercase tracking-[0.12em] text-[var(--vf-gold)]">
                      {resolved.reference} ({resolved.translation})
                      <HindiReferenceTag
                        bookId={reel.spec.bookId}
                        chapter={reel.spec.chapter}
                        verse={reel.spec.verse}
                        endVerse={reel.spec.endVerse}
                        prefix=" · "
                      />
                    </cite>
                    <Link
                      href={`/read?book=${reel.spec.bookId}&chapter=${reel.spec.chapter}&verse=${reel.spec.verse}`}
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)]/80 px-2.5 py-0.5 text-[11px] font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                    >
                      <BookOpen className="h-3 w-3 text-[var(--vf-sage)]" />
                      Read
                    </Link>
                    <button
                      type="button"
                      onClick={() => (isSpeaking ? stopSpeech() : speakReel(reel))}
                      aria-label={isSpeaking ? "Stop narration" : "Listen to verse"}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/80 text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                    >
                      {isSpeaking ? (
                        <VolumeX className="h-3 w-3 text-[var(--vf-gold)]" />
                      ) : (
                        <Volume2 className="h-3 w-3 text-[var(--vf-muted)]" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await copyToClipboard(
                          `"${resolved.text}" — ${resolved.reference} (${resolved.translation}) | All Glory to ${reel.jesusTitle}`
                        );
                        if (ok) showToast(`Copied ${resolved.reference}`);
                      }}
                      aria-label="Copy verse"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/80 text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddToComp(reel)}
                      aria-label="Add to competition sheet"
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/80 px-2 py-0.5 text-[10px] font-semibold text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                    >
                      <Trophy className="h-2.5 w-2.5 text-[var(--vf-gold)]" />
                      +Comp
                    </button>
                  </div>

                  {/* 1-Line Worship Insight (compact on desktop/tablet) */}
                  {reel.worshipInsight && (
                    <p className="mt-2 hidden sm:block max-w-xl text-xs sm:text-sm text-[var(--vf-muted)] leading-relaxed line-clamp-2">
                      {reel.worshipInsight}
                    </p>
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Focused Right Action Rail (5 buttons cleanly anchored) */}
      {currentReel && (
        <aside
          aria-label="Jesus Reel actions"
          className="absolute right-[4%] sm:right-5 bottom-4 md:top-1/2 md:-translate-y-1/2 md:bottom-auto z-30 flex flex-col items-center gap-2.5"
        >
          <button
            type="button"
            onClick={() => stepToIndex(activeIndex - 1)}
            disabled={activeIndex === 0}
            aria-label="Previous Reel"
            className="hidden md:flex h-8 w-8 items-center justify-center rounded-full border border-[var(--vf-border)] vf-glass text-[var(--vf-text)] disabled:opacity-30"
          >
            <ChevronUp className="h-4 w-4" />
          </button>

          <ReelRailBtn
            icon={Heart}
            label={isLiked(currentReel.canonicalId) ? "Loved" : "Love"}
            active={isLiked(currentReel.canonicalId)}
            activeClass="bg-[var(--vf-crimson-soft)] border-[var(--vf-crimson)]/50 text-[var(--vf-crimson)]"
            fillIcon={isLiked(currentReel.canonicalId)}
            onClick={() => triggerLikeBurst(currentReel, null, null)}
          />

          <ReelRailBtn
            icon={Flame}
            label={
              getAmenCount(currentReel.canonicalId) > 0
                ? `${getAmenCount(currentReel.canonicalId)}`
                : "Amen"
            }
            active={hasAmened(currentReel.canonicalId)}
            activeClass="bg-[var(--vf-gold-soft)] border-[var(--vf-gold)]/55 text-[var(--vf-gold)]"
            onClick={() => handleAmen(currentReel)}
          />

          <ReelRailBtn
            icon={HeartHandshake}
            label="Pray"
            onClick={() => openPrayDrawer(currentReel)}
          />

          <ReelRailBtn
            icon={ImageIcon}
            label="Card"
            onClick={() => {
              const resolved = getResolvedSpec(
                currentReel.spec,
                currentReel.text,
                currentReel.reference
              );
              const verseObj = resolved.verses?.[0] || {
                key: makeVerseKey({
                  translation: resolved.translationId || activeTxId,
                  bookId: currentReel.spec.bookId,
                  chapter: currentReel.spec.chapter,
                  verse: currentReel.spec.verse,
                }),
                bookId: currentReel.spec.bookId,
                chapter: currentReel.spec.chapter,
                verse: currentReel.spec.verse,
                text: resolved.text,
                reference: resolved.reference,
                translation: resolved.translation,
                translationId: resolved.translationId,
              };
              openVerseCardModal(resolved.verses || [verseObj], resolved.reference, {
                defaultTemplateId: "bethlehem-night",
                defaultFormatId: "story",
                defaultGreeting: `Glory to ${currentReel.jesusTitle}`,
              });
            }}
          />

          <ReelRailBtn
            icon={Bookmark}
            label={
              isBookmarked(
                makeVerseKey({
                  translation: activeTxId,
                  bookId: currentReel.spec.bookId,
                  chapter: currentReel.spec.chapter,
                  verse: currentReel.spec.verse,
                })
              )
                ? "Saved"
                : "Save"
            }
            active={isBookmarked(
              makeVerseKey({
                translation: activeTxId,
                bookId: currentReel.spec.bookId,
                chapter: currentReel.spec.chapter,
                verse: currentReel.spec.verse,
              })
            )}
            fillIcon={isBookmarked(
              makeVerseKey({
                translation: activeTxId,
                bookId: currentReel.spec.bookId,
                chapter: currentReel.spec.chapter,
                verse: currentReel.spec.verse,
              })
            )}
            onClick={() => {
              const resolved = getResolvedSpec(
                currentReel.spec,
                currentReel.text,
                currentReel.reference
              );
              const nowSaved = toggleBookmark(
                {
                  key: makeVerseKey({
                    translation: resolved.translationId || activeTxId,
                    bookId: currentReel.spec.bookId,
                    chapter: currentReel.spec.chapter,
                    verse: currentReel.spec.verse,
                  }),
                  canonicalId: currentReel.canonicalId,
                  bookId: currentReel.spec.bookId,
                  chapter: currentReel.spec.chapter,
                  verse: currentReel.spec.verse,
                  reference: resolved.reference,
                  text: resolved.text,
                  translation: resolved.translation,
                  translationId: resolved.translationId,
                },
                { collectionId: "favorites" }
              );
              showToast(nowSaved ? `Saved ${resolved.reference}` : "Removed bookmark");
            }}
          />

          <button
            type="button"
            onClick={() => stepToIndex(activeIndex + 1)}
            disabled={activeIndex >= reels.length - 1}
            aria-label="Next Reel"
            className="hidden md:flex h-8 w-8 items-center justify-center rounded-full border border-[var(--vf-border)] vf-glass text-[var(--vf-text)] disabled:opacity-30"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
        </aside>
      )}
      </div>

      {/* Pray This Verse Back to Jesus Drawer */}
      {prayDrawerReel && (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 backdrop-blur-xs p-0 md:p-6 vf-animate-fade"
          role="dialog"
          aria-modal="true"
          aria-label="Pray this verse back to Jesus"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPrayDrawerReel(null);
          }}
        >
          <form
            onSubmit={handleSavePrayer}
            className="w-full max-w-lg rounded-t-3xl md:rounded-3xl vf-card border border-[var(--vf-gold)]/55 p-5 sm:p-6 space-y-4 vf-animate-sheet md:vf-animate-pop"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-gold)]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Pray This Verse Back to Jesus
                </span>
                <h3 className="font-serif-display text-xl font-medium text-[var(--vf-text)] mt-0.5">
                  {prayDrawerReel.resolved.reference}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPrayDrawerReel(null)}
                aria-label="Close prayer drawer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="vf-reel-pray-title"
                  className="block text-[11px] font-medium uppercase tracking-wider text-[var(--vf-muted)] mb-1"
                >
                  Prayer Title
                </label>
                <input
                  id="vf-reel-pray-title"
                  type="text"
                  value={prayForm.title}
                  onChange={(e) => setPrayForm((p) => ({ ...p, title: e.target.value }))}
                  className="w-full min-h-[42px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)] px-3 py-2 text-sm text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
                />
              </div>

              <div>
                <label
                  htmlFor="vf-reel-pray-body"
                  className="block text-[11px] font-medium uppercase tracking-wider text-[var(--vf-muted)] mb-1"
                >
                  Your Prayer in Jesus&apos; Name
                </label>
                <textarea
                  id="vf-reel-pray-body"
                  rows={4}
                  value={prayForm.details}
                  onChange={(e) => setPrayForm((p) => ({ ...p, details: e.target.value }))}
                  className="w-full rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)] px-3 py-2 text-sm text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <Link
                href="/prayers"
                onClick={() => setPrayDrawerReel(null)}
                className="text-xs font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              >
                Open Prayer Journal →
              </Link>
              <button
                type="submit"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2 text-xs font-semibold hover:opacity-95"
              >
                <HeartHandshake className="h-3.5 w-3.5" />
                Save Praise Prayer
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function ReelRailBtn({
  icon: Icon,
  label,
  onClick,
  active = false,
  activeClass = "bg-[var(--vf-gold-soft)] border-[var(--vf-gold)]/55 text-[var(--vf-text)]",
  fillIcon = false,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex flex-col items-center gap-0.5 group"
    >
      <span
        className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border transition-all active:scale-90 ${
          active
            ? activeClass
            : "border-[var(--vf-border)] vf-glass text-[var(--vf-text)] group-hover:border-[var(--vf-gold)]"
        }`}
      >
        <Icon className="h-4 w-4" fill={fillIcon ? "currentColor" : "none"} />
      </span>
      <span className="text-[10px] font-medium text-[var(--vf-muted)] group-hover:text-[var(--vf-text)] leading-none">
        {label}
      </span>
    </button>
  );
}
