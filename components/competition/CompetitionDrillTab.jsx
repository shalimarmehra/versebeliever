"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Flag,
  Flame,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  ShieldCheck,
  SpellCheck2,
  Timer,
  Volume2,
  VolumeX,
  XCircle,
} from "lucide-react";
import { COMPETITION_BUCKETS, compareVerseRecall } from "@/data/competitionVerses";
import { playStageCue } from "@/lib/utils/stageAudio";

const CUE_MODES = [
  { id: "launchpad", label: "4-Word Launchpad" },
  { id: "first-letter", label: "First-Letter Cue" },
  { id: "blind", label: "Reference Only (Hard)" },
  { id: "full", label: "Full Check" },
];

export default function CompetitionDrillTab({
  initialOnlyWeak = false,
  sheetVerses,
  masteredSet,
  weakSet = new Set(),
  toggleMastered,
  toggleWeak,
  recordDrillAttempt,
  drillsCompleted,
  cleanRecalls,
  currentCleanStreak = 0,
  showHindi,
  showToast,
}) {
  const [bucketFilter, setBucketFilter] = useState("all");
  const [onlyUnmastered, setOnlyUnmastered] = useState(false);
  const [onlyWeak, setOnlyWeak] = useState(initialOnlyWeak);
  const [drillLanguage, setDrillLanguage] = useState("en"); // "en" | "hi"
  const [cueMode, setCueMode] = useState("first-letter");
  const [currentIdx, setCurrentIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);

  // Word-for-word verification checker
  const [showWordCheck, setShowWordCheck] = useState(false);
  const [typedAttempt, setTypedAttempt] = useState("");
  const [recallReport, setRecallReport] = useState(null);
  const [isListeningMic, setIsListeningMic] = useState(false);
  const recognitionRef = useRef(null);

  // 3.0s pause timer + recitation stopwatch
  const [timerPhase, setTimerPhase] = useState("idle"); // idle | launch | speaking | paused-strike | finished
  const [elapsedMs, setElapsedMs] = useState(0);
  const [audioPips, setAudioPips] = useState(true);
  const startTimeRef = useRef(0);
  const intervalRef = useRef(null);
  const cueMarksRef = useRef({ warn2s: false, strike3s: false });

  const drillPool = useMemo(() => {
    const filtered = sheetVerses.filter((v) => {
      if (bucketFilter !== "all" && v.bucket !== bucketFilter) return false;
      if (onlyUnmastered && masteredSet.has(v.id)) return false;
      if (onlyWeak && !weakSet.has(v.id)) return false;
      return true;
    });
    return filtered.length > 0 ? filtered : sheetVerses;
  }, [bucketFilter, masteredSet, onlyUnmastered, onlyWeak, sheetVerses, weakSet]);

  const safeIndex = drillPool.length > 0 ? currentIdx % drillPool.length : 0;
  const currentVerse = drillPool[safeIndex] || null;
  const isHindiDrill = drillLanguage === "hi" && Boolean(currentVerse?.hindiText);
  const targetText = isHindiDrill ? currentVerse.hindiText : currentVerse?.text || "";
  const activeLaunchpad = isHindiDrill
    ? currentVerse?.hindiLaunchpad || currentVerse?.launchpad
    : currentVerse?.launchpad;
  const activeFirstLetterCue = isHindiDrill
    ? currentVerse?.hindiFirstLetterCue || currentVerse?.firstLetterCue
    : currentVerse?.firstLetterCue;

  const stopTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const stopMic = useCallback(() => {
    try {
      recognitionRef.current?.stop?.();
    } catch {
      // Ignore cleanup errors
    }
    recognitionRef.current = null;
    setIsListeningMic(false);
  }, []);

  useEffect(() => {
    return () => {
      stopTimer();
      stopMic();
    };
  }, [stopMic, stopTimer]);

  const startLaunchCountdown = useCallback(() => {
    stopTimer();
    setRevealed(false);
    setRecallReport(null);
    setElapsedMs(0);
    setTimerPhase("launch");
    cueMarksRef.current = { warn2s: false, strike3s: false };
    startTimeRef.current = Date.now();
    if (audioPips) playStageCue("turn");
    intervalRef.current = setInterval(() => {
      const diff = Date.now() - startTimeRef.current;
      setElapsedMs(diff);
      if (diff >= 2000 && !cueMarksRef.current.warn2s) {
        cueMarksRef.current.warn2s = true;
        if (audioPips) playStageCue("warn2s");
      }
      if (diff >= 3000) {
        if (!cueMarksRef.current.strike3s) {
          cueMarksRef.current.strike3s = true;
          if (audioPips) playStageCue("strike3s");
        }
        clearInterval(intervalRef.current);
        intervalRef.current = null;
        setTimerPhase("paused-strike");
      }
    }, 50);
  }, [audioPips, stopTimer]);

  const handleMarkSpeaking = useCallback(() => {
    stopTimer();
    setElapsedMs(Date.now() - startTimeRef.current);
    setTimerPhase("speaking");
  }, [stopTimer]);

  const handleGrade = useCallback(
    (passed) => {
      stopTimer();
      stopMic();
      setRevealed(true);
      setTimerPhase("finished");
      recordDrillAttempt(passed, currentVerse?.id);
      if (passed) {
        showToast("Clean recall recorded — great pace!");
      } else {
        showToast("Flagged for review — lock in the opening 4 words");
      }
    },
    [currentVerse?.id, recordDrillAttempt, showToast, stopMic, stopTimer]
  );

  const handleNextVerse = useCallback(() => {
    stopTimer();
    stopMic();
    setTimerPhase("idle");
    setElapsedMs(0);
    setRevealed(false);
    setTypedAttempt("");
    setRecallReport(null);
    setCurrentIdx((prev) => (prev + 1) % Math.max(1, drillPool.length));
  }, [drillPool.length, stopMic, stopTimer]);

  const handleToggleMic = () => {
    if (isListeningMic) {
      stopMic();
      return;
    }
    if (typeof window === "undefined") return;
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast("Voice dictation not supported in this browser — type to check instead");
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = isHindiDrill ? "hi-IN" : "en-US";
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map((r) => r[0]?.transcript || "")
          .join(" ")
          .trim();
        setTypedAttempt(transcript);
      };
      rec.onerror = () => {
        setIsListeningMic(false);
      };
      rec.onend = () => {
        setIsListeningMic(false);
      };
      recognitionRef.current = rec;
      rec.start();
      setIsListeningMic(true);
    } catch {
      setIsListeningMic(false);
      showToast("Could not start microphone — use typed word check");
    }
  };

  const handleCheckExactMatch = (e) => {
    e?.preventDefault?.();
    if (!typedAttempt.trim() || !targetText) {
      showToast("Type or dictate the verse first to check accuracy");
      return;
    }
    const report = compareVerseRecall(typedAttempt, targetText);
    setRecallReport(report);
  };

  const speakVerse = () => {
    if (
      !currentVerse ||
      typeof window === "undefined" ||
      !("speechSynthesis" in window)
    ) {
      return;
    }
    window.speechSynthesis.cancel();
    const speechText = isHindiDrill
      ? `${currentVerse.hindiReference || currentVerse.reference}. ${currentVerse.hindiText}`
      : `${currentVerse.reference}. ${currentVerse.text}`;
    const u = new SpeechSynthesisUtterance(speechText);
    u.lang = isHindiDrill ? "hi-IN" : "en-US";
    u.rate = 0.94;
    window.speechSynthesis.speak(u);
  };

  if (!currentVerse) {
    return (
      <div className="rounded-3xl vf-card p-8 text-center text-sm text-[var(--vf-muted)]">
        Add verses to your Competition Sheet in the Verse Bank tab first to begin drilling.
      </div>
    );
  }

  const launchSec = (elapsedMs / 1000).toFixed(1);
  const accuracy =
    drillsCompleted > 0 ? Math.round((cleanRecalls / drillsCompleted) * 100) : 0;
  const isMastered = masteredSet.has(currentVerse.id);
  const isWeak = weakSet.has(currentVerse.id);

  return (
    <div className="space-y-5">
      {/* Controls & Accuracy Stats */}
      <div className="rounded-3xl vf-card p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {CUE_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setCueMode(m.id);
                  setRevealed(m.id === "full");
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  cueMode === m.id
                    ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                    : "border border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--vf-muted)]">
            <select
              value={bucketFilter}
              onChange={(e) => {
                setBucketFilter(e.target.value);
                setCurrentIdx(0);
              }}
              aria-label="Filter drill bucket"
              className="rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-1.5 text-xs text-[var(--vf-text)]"
            >
              <option value="all">All Sheet Buckets ({sheetVerses.length})</option>
              {COMPETITION_BUCKETS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                setOnlyUnmastered((p) => !p);
                setCurrentIdx(0);
              }}
              className={`rounded-full px-3 py-1.5 text-xs font-medium border transition-colors ${
                onlyUnmastered
                  ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                  : "border-[var(--vf-border)] text-[var(--vf-muted)]"
              }`}
            >
              Unmastered Only
            </button>

            <button
              type="button"
              onClick={() => {
                setOnlyWeak((p) => !p);
                setCurrentIdx(0);
              }}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium border transition-colors ${
                onlyWeak
                  ? "border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  : "border-[var(--vf-border)] text-[var(--vf-muted)]"
              }`}
            >
              <Flag className="h-3 w-3" />
              <span>Flagged ({weakSet.size})</span>
            </button>

            {showHindi && (
              <div className="inline-flex rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] p-0.5">
                {[
                  { id: "en", label: "EN" },
                  { id: "hi", label: "हिन्दी" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setDrillLanguage(opt.id);
                      setRecallReport(null);
                    }}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                      drillLanguage === opt.id
                        ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                        : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-surface)] px-3 py-1 font-medium text-[var(--vf-text)] tabular-nums">
              <Flame className="h-3 w-3 text-[var(--vf-gold)]" />
              {cleanRecalls}/{drillsCompleted} ({accuracy}%) · Streak {currentCleanStreak}
            </span>
          </div>
        </div>
      </div>

      {/* Main Drill Card + 3-Second Launch Timer */}
      <div className="rounded-3xl vf-card p-5 sm:p-8 border border-[var(--vf-gold)]/45 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[var(--vf-gold-soft)] px-3 py-1 text-xs font-semibold text-[var(--vf-text)] tabular-nums">
              Verse {safeIndex + 1} / {drillPool.length}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                currentVerse.tier === "safe"
                  ? "bg-[var(--vf-sage-soft)] text-[var(--vf-forest)]"
                  : "bg-[var(--vf-surface)] text-[var(--vf-muted)]"
              }`}
            >
              {currentVerse.tier === "safe" ? "Safe Backup" : "Iconic"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={speakVerse}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--vf-border)] px-3 text-xs text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
            >
              <Volume2 className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              <span>{isHindiDrill ? "सुनें (Hindi)" : "Hear Aloud"}</span>
            </button>

            {toggleWeak && (
              <button
                type="button"
                onClick={() => setAudioPips((p) => !p)}
                title="Toggle 2s warning & 3s strike sound pips"
                className={`inline-flex h-9 items-center gap-1 rounded-full border px-3 text-xs font-medium ${
                  audioPips
                    ? "border-[var(--vf-gold)]/55 bg-[var(--vf-gold-soft)]/60 text-[var(--vf-text)]"
                    : "border-[var(--vf-border)] text-[var(--vf-muted)]"
                }`}
              >
                {audioPips ? <Volume2 className="h-3.5 w-3.5 text-[var(--vf-gold)]" /> : <VolumeX className="h-3.5 w-3.5" />}
                <span>Timer Beeps</span>
              </button>
            )}

            {toggleWeak && (
              <button
                type="button"
                onClick={() => {
                  const flagged = toggleWeak(currentVerse.id);
                  showToast(flagged ? "Flagged for extra practice" : "Removed drill flag");
                }}
                className={`inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs font-medium ${
                  isWeak
                    ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/45"
                    : "border border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                <Flag className="h-3 w-3" />
                <span>{isWeak ? "Flagged" : "Flag"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => toggleMastered(currentVerse.id)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium ${
                isMastered
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                  : "border border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{isMastered ? "Lock-Solid" : "Mark Ready"}</span>
            </button>
          </div>
        </div>

        {/* Target Verse Reference */}
        <div className="text-center space-y-2 py-2">
          <h2 className="font-serif-display text-3xl sm:text-4xl font-medium text-[var(--vf-forest)]">
            {currentVerse.reference}
          </h2>
          {showHindi && currentVerse.hindiReference && (
            <p
              lang="hi"
              className="font-scripture-hindi text-lg font-medium text-[var(--vf-gold)]"
            >
              {currentVerse.hindiReference}
            </p>
          )}
          <p className="text-xs text-[var(--vf-muted)]">
            Translation: {currentVerse.translation} · Speak aloud within 3.0s without fumbles
          </p>
        </div>

        {/* 3.0-Second Launchpad Timer Strip */}
        <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--vf-muted)]">
              <Timer className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              3.0s Pause / Launchpad Guard
            </span>
            <span
              className={`text-sm font-bold tabular-nums ${
                timerPhase === "paused-strike"
                  ? "text-red-600 dark:text-red-400"
                  : elapsedMs >= 2000 && timerPhase === "launch"
                  ? "text-amber-600 dark:text-amber-400"
                  : "text-[var(--vf-forest)]"
              }`}
            >
              {timerPhase === "paused-strike"
                ? "3.0s+ EXCEEDED — STRIKE!"
                : timerPhase === "speaking"
                ? `Launched in ${launchSec}s — keep speaking smoothly!`
                : `${launchSec}s / 3.0s`}
            </span>
          </div>

          <div className="h-2.5 w-full rounded-full bg-[var(--vf-surface)] overflow-hidden">
            <div
              className={`h-full transition-all duration-75 ${
                timerPhase === "paused-strike"
                  ? "bg-red-600"
                  : elapsedMs >= 2000 && timerPhase === "launch"
                  ? "bg-amber-500"
                  : "bg-[var(--vf-forest)]"
              }`}
              style={{ width: `${Math.min(100, (elapsedMs / 3000) * 100)}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {timerPhase === "idle" || timerPhase === "finished" || timerPhase === "paused-strike" ? (
              <button
                type="button"
                onClick={startLaunchCountdown}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2 text-xs font-medium hover:opacity-95"
              >
                <Play className="h-3.5 w-3.5" />
                <span>{timerPhase === "idle" ? "Start 3s Turn Timer" : "Retry Turn Timer"}</span>
              </button>
            ) : timerPhase === "launch" ? (
              <button
                type="button"
                onClick={handleMarkSpeaking}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--vf-gold)] text-[#1a1a1a] px-5 py-2 text-xs font-semibold hover:opacity-95"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Started Speaking! (Lock Launch Time)</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleGrade(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-2 text-xs font-medium"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Completed Cleanly (Pass)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleGrade(false)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300 px-4 py-2 text-xs font-medium"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Fumbled / Paused &gt;3s</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Cue / Revealed Scripture Display */}
        <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/45 p-5 sm:p-6 text-center space-y-4">
          {revealed || cueMode === "full" ? (
            <div className="space-y-3 vf-animate-fade">
              <p className="font-scripture-newsreader text-lg sm:text-2xl leading-relaxed text-[var(--vf-text)]">
                &ldquo;{currentVerse.text}&rdquo;
              </p>
              {showHindi && currentVerse.hindiText && (
                <p
                  lang="hi"
                  className="font-scripture-hindi text-base sm:text-lg text-[var(--vf-text-soft)]"
                >
                  &ldquo;{currentVerse.hindiText}&rdquo;
                </p>
              )}
            </div>
          ) : cueMode === "launchpad" ? (
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-wider text-[var(--vf-gold)] font-semibold">
                4-Word Launchpad {isHindiDrill ? "(हिन्दी)" : ""}
              </p>
              <p
                lang={isHindiDrill ? "hi" : "en"}
                className={`${
                  isHindiDrill ? "font-scripture-hindi" : "font-scripture-newsreader"
                } text-xl sm:text-2xl text-[var(--vf-text)]`}
              >
                &ldquo;{activeLaunchpad}&rdquo;
              </p>
            </div>
          ) : cueMode === "first-letter" ? (
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-wider text-[var(--vf-gold)] font-semibold">
                First-Letter Word Scaffold {isHindiDrill ? "(हिन्दी)" : ""}
              </p>
              <p
                lang={isHindiDrill ? "hi" : "en"}
                className={`${
                  isHindiDrill ? "font-scripture-hindi" : "font-mono"
                } text-base sm:text-lg leading-relaxed tracking-wide text-[var(--vf-text)]`}
              >
                {activeFirstLetterCue}
              </p>
            </div>
          ) : (
            <p className="text-sm italic text-[var(--vf-muted)] py-3">
              Blind Recall Mode — speak the entire verse aloud from memory, then reveal to check word-for-word accuracy.
            </p>
          )}

          {currentVerse.watchOut && (
            <p className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[var(--vf-gold-soft)]/70 px-3.5 py-1 text-xs text-[var(--vf-text)]">
              <AlertTriangle className="h-3.5 w-3.5 text-[var(--vf-gold)] shrink-0" />
              <span>{currentVerse.watchOut}</span>
            </p>
          )}
        </div>

        {/* Word-for-Word Recitation Checker (Matches Volunteer Printout) */}
        <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/55 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowWordCheck((p) => !p)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--vf-text)] hover:text-[var(--vf-gold)] transition-colors"
            >
              <SpellCheck2 className="h-4 w-4 text-[var(--vf-gold)]" />
              <span>Word-for-Word Verification Check ({isHindiDrill ? "हिन्दी" : currentVerse.translation})</span>
            </button>
            {recallReport && (
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
                  recallReport.scorePct >= 95
                    ? "bg-[var(--vf-sage-soft)] text-[var(--vf-forest)]"
                    : recallReport.scorePct >= 75
                    ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    : "bg-red-500/15 text-red-700 dark:text-red-300"
                }`}
              >
                {recallReport.scorePct}% Match ({recallReport.matchedCount}/{recallReport.totalExpected} words)
              </span>
            )}
          </div>

          {showWordCheck && (
            <form onSubmit={handleCheckExactMatch} className="space-y-3 vf-animate-fade">
              <textarea
                rows={2}
                lang={isHindiDrill ? "hi" : "en"}
                value={typedAttempt}
                onChange={(e) => setTypedAttempt(e.target.value)}
                placeholder={
                  isHindiDrill
                    ? "याद से वचन टाइप करें या माइक से बोलें..."
                    : "Type or dictate the exact verse from memory without looking..."
                }
                className={`w-full rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3.5 py-2.5 text-xs sm:text-sm text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)] ${
                  isHindiDrill ? "font-scripture-hindi" : ""
                }`}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleToggleMic}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-medium transition-colors ${
                    isListeningMic
                      ? "border-red-500/50 bg-red-500/15 text-red-700 dark:text-red-300"
                      : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {isListeningMic ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5 text-[var(--vf-gold)]" />}
                  <span>{isListeningMic ? "Stop Dictation" : "Dictate Aloud (Mic)"}</span>
                </button>

                <button
                  type="submit"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-1 text-xs font-medium hover:opacity-95"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Check Exact Words</span>
                </button>
              </div>

              {recallReport && (
                <div className="rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/45 p-3 leading-relaxed text-xs sm:text-sm flex flex-wrap gap-x-1.5 gap-y-1">
                  {recallReport.tokens.map((tok, i) => (
                    <span
                      key={`${i}-${tok.word}`}
                      className={
                        tok.ok
                          ? "text-[var(--vf-forest)] font-medium"
                          : "text-red-600 dark:text-red-400 underline decoration-red-500/60 font-semibold"
                      }
                    >
                      {tok.word}
                    </span>
                  ))}
                </div>
              )}
            </form>
          )}
        </div>

        {/* Bottom Drill Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setRevealed((p) => !p)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-4 py-2 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
          >
            {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{revealed ? "Hide Text" : "Reveal Word-for-Word"}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                stopTimer();
                stopMic();
                setTimerPhase("idle");
                setElapsedMs(0);
                setRevealed(false);
                setRecallReport(null);
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--vf-border)] px-3.5 py-2 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={handleNextVerse}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2 text-xs font-medium hover:opacity-95"
            >
              <span>Next Verse</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
