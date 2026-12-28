"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FastForward,
  Languages,
  Moon,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from "lucide-react";
import { getPassageFromDataset, loadPassage } from "@/lib/bible/bibleProvider";
import {
  DEFAULT_TRANSLATION_ID,
  HINDI_TRANSLATION_ID,
  resolveTranslationId,
} from "@/lib/bible/bibleTranslations";

const SPEEDS = [0.85, 1, 1.15, 1.3];

const DEFAULT_AUDIO_SETTINGS = {
  speedIdx: 1,
  bilingual: false,
  autoNext: true,
  sleepPreset: "off", // "off" | "5" | "15" | "chapter"
  sleepEndsAt: null,
};

function pickVoice(voices, langCode) {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  const exact = langCode.toLowerCase();
  const prefix = exact.split("-")[0];
  return (
    voices.find((v) => v.lang?.toLowerCase() === exact) ||
    voices.find((v) => v.lang?.toLowerCase().startsWith(prefix)) ||
    null
  );
}

function formatTimerClock(totalSeconds) {
  const secs = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${mins}:${String(rem).padStart(2, "0")}`;
}

export default function ReaderAudioBar({
  section,
  startVerseNum = 1,
  activeTranslationId = DEFAULT_TRANSLATION_ID,
  companionSection = null,
  sourceMode = "auto",
  canGoNextChapter = false,
  audioSettings = DEFAULT_AUDIO_SETTINGS,
  onUpdateAudioSettings,
  onAdvanceChapter,
  onSleepTimerEnd,
  distractionFree = false,
  onActiveVerseChange,
  onClose,
}) {
  const verses = useMemo(() => section?.verses || [], [section?.verses]);
  const speechSupported =
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance !== "undefined";

  const initialIdx = Math.max(
    0,
    verses.findIndex((v) => v.verse >= startVerseNum)
  );

  const [verseIdx, setVerseIdx] = useState(initialIdx);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speakingStage, setSpeakingStage] = useState("primary"); // "primary" | "companion"
  const [voices, setVoices] = useState([]);
  const [sleepRemainingSec, setSleepRemainingSec] = useState(0);

  const settings = audioSettings || DEFAULT_AUDIO_SETTINGS;
  const speedIdx = settings.speedIdx ?? 1;
  const bilingual = Boolean(settings.bilingual);
  const autoNext = settings.autoNext !== false;
  const sleepPreset = settings.sleepPreset || "off";
  const sleepEndsAt = settings.sleepEndsAt || null;

  const resolvedPrimaryTx = resolveTranslationId(
    activeTranslationId || section?.translationId,
    { fallbackToDefault: true }
  );
  const isPrimaryHindi = resolvedPrimaryTx === HINDI_TRANSLATION_ID;
  const primaryLang = isPrimaryHindi ? "hi-IN" : "en-US";
  const companionTxId = isPrimaryHindi ? DEFAULT_TRANSLATION_ID : HINDI_TRANSLATION_ID;
  const companionLang = isPrimaryHindi ? "en-US" : "hi-IN";

  const tokenRef = useRef(0);
  const companionCacheRef = useRef(new Map());
  const onActiveVerseRef = useRef(onActiveVerseChange);
  const onAdvanceChapterRef = useRef(onAdvanceChapter);
  const onUpdateSettingsRef = useRef(onUpdateAudioSettings);
  const onSleepTimerEndRef = useRef(onSleepTimerEnd);

  useEffect(() => {
    onActiveVerseRef.current = onActiveVerseChange;
    onAdvanceChapterRef.current = onAdvanceChapter;
    onUpdateSettingsRef.current = onUpdateAudioSettings;
    onSleepTimerEndRef.current = onSleepTimerEnd;
  }, [onActiveVerseChange, onAdvanceChapter, onSleepTimerEnd, onUpdateAudioSettings]);

  // Load speech synthesis voices smoothly
  useEffect(() => {
    if (!speechSupported) return undefined;
    const syncVoices = () => {
      try {
        const list = window.speechSynthesis.getVoices?.() || [];
        if (list.length > 0) setVoices(list);
      } catch {
        // Ignore unavailable voices API
      }
    };
    const initTimer = setTimeout(syncVoices, 0);
    window.speechSynthesis.addEventListener?.("voiceschanged", syncVoices);
    return () => {
      clearTimeout(initTimer);
      window.speechSynthesis.removeEventListener?.("voiceschanged", syncVoices);
    };
  }, [speechSupported]);

  const stopSpeech = useCallback(() => {
    tokenRef.current += 1;
    if (speechSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancellation error
      }
    }
  }, [speechSupported]);

  // Sleep timer countdown monitor (updates purely inside interval callbacks)
  useEffect(() => {
    if (!sleepEndsAt || (sleepPreset !== "5" && sleepPreset !== "15")) {
      return undefined;
    }
    const tick = () => {
      const left = Math.ceil((sleepEndsAt - Date.now()) / 1000);
      if (left <= 0) {
        setSleepRemainingSec(0);
        stopSpeech();
        setIsPlaying(false);
        onActiveVerseRef.current?.(null);
        onUpdateSettingsRef.current?.({ sleepPreset: "off", sleepEndsAt: null });
        onSleepTimerEndRef.current?.("Audio sleep timer finished");
      } else {
        setSleepRemainingSec(left);
      }
    };
    const init = setTimeout(tick, 0);
    const interval = setInterval(tick, 1000);
    return () => {
      clearTimeout(init);
      clearInterval(interval);
    };
  }, [sleepEndsAt, sleepPreset, stopSpeech]);

  const resolveCompanionText = useCallback(
    async (verseObj) => {
      if (!verseObj) return "";
      const cacheKey = `${companionTxId}:${verseObj.bookId}:${verseObj.chapter}:${verseObj.verse}`;
      if (companionCacheRef.current.has(cacheKey)) {
        return companionCacheRef.current.get(cacheKey);
      }
      const fromSection = companionSection?.verses?.find(
        (v) => Number(v.verse) === Number(verseObj.verse)
      );
      if (fromSection?.text) {
        companionCacheRef.current.set(cacheKey, fromSection.text);
        return fromSection.text;
      }
      const spec = {
        bookId: verseObj.bookId,
        chapter: verseObj.chapter,
        verse: verseObj.verse,
      };
      const syncHit = getPassageFromDataset(spec, companionTxId, { skipCustom: true });
      if (syncHit?.text) {
        companionCacheRef.current.set(cacheKey, syncHit.text);
        return syncHit.text;
      }
      const res = await loadPassage(spec, {
        translation: companionTxId,
        sourceMode: sourceMode === "local" ? "local" : "auto",
      });
      const resolvedText = res?.status === "ok" && res.text ? res.text : "";
      if (resolvedText) {
        companionCacheRef.current.set(cacheKey, resolvedText);
      }
      return resolvedText;
    },
    [companionSection?.verses, companionTxId, sourceMode]
  );

  useEffect(() => {
    if (!speechSupported || verses.length === 0 || !isPlaying) {
      stopSpeech();
      if (!isPlaying && verses[verseIdx]) {
        onActiveVerseRef.current?.(verses[verseIdx]);
      }
      return undefined;
    }

    stopSpeech();
    const myToken = tokenRef.current;
    const target = verses[verseIdx];
    if (!target) return undefined;

    onActiveVerseRef.current?.(target);
    const el = document.getElementById(
      `verse-${target.bookId}-${target.chapter}-${target.verse}`
    );
    el?.scrollIntoView({ behavior: "smooth", block: "center" });

    const advanceAfterVerse = () => {
      if (tokenRef.current !== myToken) return;
      if (verseIdx + 1 < verses.length) {
        setSpeakingStage("primary");
        setVerseIdx(verseIdx + 1);
        return;
      }
      // End of current chapter
      if (sleepPreset === "chapter") {
        setIsPlaying(false);
        setSpeakingStage("primary");
        onActiveVerseRef.current?.(null);
        onUpdateSettingsRef.current?.({ sleepPreset: "off", sleepEndsAt: null });
        onSleepTimerEndRef.current?.("Paused at end of chapter");
        return;
      }
      if (autoNext && canGoNextChapter && onAdvanceChapterRef.current) {
        onAdvanceChapterRef.current(section);
        return;
      }
      setIsPlaying(false);
      setSpeakingStage("primary");
      onActiveVerseRef.current?.(null);
    };

    const speakUtterance = (text, lang, onComplete) => {
      const utterance = new window.SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      const matchedVoice = pickVoice(voices, lang);
      if (matchedVoice) utterance.voice = matchedVoice;
      utterance.rate = SPEEDS[speedIdx] || 1;
      utterance.onend = () => {
        if (tokenRef.current !== myToken) return;
        onComplete();
      };
      utterance.onerror = () => {
        if (tokenRef.current !== myToken) return;
        setIsPlaying(false);
      };
      window.speechSynthesis.speak(utterance);
    };

    const startPrimaryTimer = setTimeout(() => {
      if (tokenRef.current !== myToken) return;
      setSpeakingStage("primary");
      try {
        speakUtterance(target.text, primaryLang, async () => {
          if (tokenRef.current !== myToken) return;
          if (!bilingual) {
            advanceAfterVerse();
            return;
          }
          const compText = await resolveCompanionText(target);
          if (tokenRef.current !== myToken) return;
          if (!compText) {
            advanceAfterVerse();
            return;
          }
          setSpeakingStage("companion");
          try {
            speakUtterance(compText, companionLang, () => {
              advanceAfterVerse();
            });
          } catch {
            advanceAfterVerse();
          }
        });
      } catch {
        setIsPlaying(false);
      }
    }, 0);

    return () => {
      clearTimeout(startPrimaryTimer);
      stopSpeech();
    };
  }, [
    autoNext,
    bilingual,
    canGoNextChapter,
    companionLang,
    isPlaying,
    primaryLang,
    resolveCompanionText,
    section,
    sleepPreset,
    speedIdx,
    speechSupported,
    stopSpeech,
    verseIdx,
    verses,
    voices,
  ]);

  useEffect(() => {
    return () => {
      stopSpeech();
      onActiveVerseRef.current?.(null);
    };
  }, [stopSpeech]);

  const currentVerse = verses[verseIdx] || verses[0];
  const speed = SPEEDS[speedIdx] || 1;

  const updateSettings = (patch) => {
    onUpdateAudioSettings?.(patch);
  };

  const handleStep = (delta) => {
    const next = Math.min(Math.max(0, verseIdx + delta), Math.max(0, verses.length - 1));
    setSpeakingStage("primary");
    setVerseIdx(next);
  };

  const handleCycleSleep = () => {
    const order = ["off", "5", "15", "chapter"];
    const nextPreset = order[(order.indexOf(sleepPreset) + 1) % order.length];
    if (nextPreset === "5" || nextPreset === "15") {
      const mins = Number(nextPreset);
      setSleepRemainingSec(mins * 60);
      updateSettings({
        sleepPreset: nextPreset,
        sleepEndsAt: Date.now() + mins * 60 * 1000,
      });
    } else {
      setSleepRemainingSec(0);
      updateSettings({
        sleepPreset: nextPreset,
        sleepEndsAt: null,
      });
    }
  };

  const sleepLabel =
    sleepPreset === "5" || sleepPreset === "15"
      ? formatTimerClock(sleepRemainingSec || Number(sleepPreset) * 60)
      : sleepPreset === "chapter"
      ? "Ch End"
      : "Sleep";

  const activeStageLabel = bilingual
    ? speakingStage === "companion"
      ? isPrimaryHindi
        ? "English"
        : "हिन्दी"
      : isPrimaryHindi
      ? "हिन्दी"
      : "English"
    : null;

  return (
    <div
      role="region"
      aria-label="Chapter audio reader"
      className={`fixed inset-x-0 z-40 px-3 sm:px-6 flex justify-center vf-animate-pop pointer-events-none ${
        distractionFree ? "bottom-4" : "bottom-[4.5rem] md:bottom-6"
      }`}
    >
      <div className="pointer-events-auto w-full max-w-lg rounded-3xl vf-glass border border-[var(--vf-gold)]/45 px-3.5 py-2.5 shadow-[var(--vf-shadow-float)] space-y-2">
        {/* Row 1: Reference, Progress & Primary Transport */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--vf-gold-soft)] text-[var(--vf-gold)]">
              <Volume2 className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--vf-text)] truncate">
                {section?.book?.shortName || section?.book?.name} {section?.chapter}
                {currentVerse ? `:${currentVerse.verse}` : ""}
              </p>
              <p className="text-[10px] text-[var(--vf-muted)] truncate">
                {speechSupported
                  ? `Verse ${verseIdx + 1}/${verses.length}${
                      activeStageLabel ? ` · Speaking ${activeStageLabel}` : ""
                    }`
                  : "Speech unavailable in browser"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={!speechSupported || verseIdx === 0}
              onClick={() => handleStep(-1)}
              aria-label="Previous verse"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--vf-muted)] hover:text-[var(--vf-text)] disabled:opacity-35 transition-colors"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              disabled={!speechSupported || verses.length === 0}
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? "Pause reading" : "Play reading"}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] hover:opacity-95 disabled:opacity-40 transition-opacity"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
            </button>

            <button
              type="button"
              disabled={!speechSupported || verseIdx >= verses.length - 1}
              onClick={() => handleStep(1)}
              aria-label="Next verse"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--vf-muted)] hover:text-[var(--vf-text)] disabled:opacity-35 transition-colors"
            >
              <SkipForward className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                stopSpeech();
                onActiveVerseChange?.(null);
                onClose?.();
              }}
              aria-label="Close audio player"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Row 2: Compact Smart Voice Controls */}
        <div className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pt-1 border-t border-[var(--vf-border)]/70">
          <button
            type="button"
            onClick={() => updateSettings({ speedIdx: (speedIdx + 1) % SPEEDS.length })}
            aria-label={`Change playback speed (${speed}x)`}
            className="shrink-0 min-h-[28px] rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2.5 text-[11px] font-medium text-[var(--vf-text)] tabular-nums hover:border-[var(--vf-gold)]"
          >
            {speed}x
          </button>

          <button
            type="button"
            aria-pressed={bilingual}
            onClick={() => updateSettings({ bilingual: !bilingual })}
            aria-label="Toggle bilingual English and Hindi read-along"
            className={`shrink-0 inline-flex min-h-[28px] items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors ${
              bilingual
                ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
            }`}
          >
            <Languages className="h-3 w-3 text-[var(--vf-gold)]" />
            <span>{isPrimaryHindi ? "+ English" : "+ हिन्दी"}</span>
          </button>

          <button
            type="button"
            onClick={handleCycleSleep}
            aria-label="Cycle audio sleep timer"
            className={`shrink-0 inline-flex min-h-[28px] items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium tabular-nums transition-colors ${
              sleepPreset !== "off"
                ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
            }`}
          >
            <Moon className="h-3 w-3 text-[var(--vf-gold)]" />
            <span>{sleepLabel}</span>
          </button>

          <button
            type="button"
            aria-pressed={autoNext}
            onClick={() => updateSettings({ autoNext: !autoNext })}
            aria-label="Toggle auto-continue to next chapter"
            className={`shrink-0 inline-flex min-h-[28px] items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors ${
              autoNext
                ? "border-[var(--vf-sage)]/55 bg-[var(--vf-sage-soft)] text-[var(--vf-text)]"
                : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
            }`}
          >
            <FastForward className="h-3 w-3 text-[var(--vf-sage)]" />
            <span>Auto Next</span>
          </button>
        </div>
      </div>
    </div>
  );
}
