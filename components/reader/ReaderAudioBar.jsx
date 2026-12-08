"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, SkipBack, SkipForward, Volume2, X } from "lucide-react";

const SPEEDS = [0.85, 1, 1.15, 1.3];

export default function ReaderAudioBar({
  section,
  startVerseNum = 1,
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
  const [speedIdx, setSpeedIdx] = useState(1);

  const tokenRef = useRef(0);
  const onActiveVerseRef = useRef(onActiveVerseChange);
  useEffect(() => {
    onActiveVerseRef.current = onActiveVerseChange;
  }, [onActiveVerseChange]);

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

    const utterance = new window.SpeechSynthesisUtterance(target.text);
    utterance.rate = SPEEDS[speedIdx] || 1;
    utterance.onend = () => {
      if (tokenRef.current !== myToken) return;
      if (verseIdx + 1 < verses.length) {
        setVerseIdx(verseIdx + 1);
      } else {
        setIsPlaying(false);
        onActiveVerseRef.current?.(null);
      }
    };
    utterance.onerror = () => {
      if (tokenRef.current !== myToken) return;
      setIsPlaying(false);
    };

    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      setTimeout(() => setIsPlaying(false), 0);
    }

    return () => {
      stopSpeech();
    };
  }, [isPlaying, speedIdx, speechSupported, stopSpeech, verseIdx, verses]);

  useEffect(() => {
    return () => {
      stopSpeech();
      onActiveVerseRef.current?.(null);
    };
  }, [stopSpeech]);

  const currentVerse = verses[verseIdx] || verses[0];
  const speed = SPEEDS[speedIdx] || 1;

  const handleStep = (delta) => {
    const next = Math.min(Math.max(0, verseIdx + delta), Math.max(0, verses.length - 1));
    setVerseIdx(next);
  };

  return (
    <div
      role="region"
      aria-label="Chapter audio reader"
      className={`fixed inset-x-0 z-40 px-3 sm:px-6 flex justify-center vf-animate-pop pointer-events-none ${
        distractionFree ? "bottom-4" : "bottom-[4.5rem] md:bottom-6"
      }`}
    >
      <div className="pointer-events-auto w-full max-w-md rounded-full vf-glass border border-[var(--vf-gold)]/45 px-3.5 py-2 shadow-[var(--vf-shadow-float)] flex items-center justify-between gap-2">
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
                ? `Verse ${verseIdx + 1} of ${verses.length}`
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
            onClick={() => setSpeedIdx((i) => (i + 1) % SPEEDS.length)}
            aria-label={`Change playback speed (${speed}x)`}
            className="min-h-[30px] rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2 text-[11px] font-medium text-[var(--vf-text)] tabular-nums hover:border-[var(--vf-gold)]"
          >
            {speed}x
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
    </div>
  );
}
