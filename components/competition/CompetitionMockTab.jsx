"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Eye,
  Heart,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Timer,
  Users,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from "lucide-react";
import { COMPETITION_BUCKETS } from "@/data/competitionVerses";
import { playStageCue, speakStageAnnouncement } from "@/lib/utils/stageAudio";

const SEAT_OPTIONS = [1, 2, 3, 4, 5, 6];

function createInitialPlayers(userSeat) {
  return SEAT_OPTIONS.map((seat) => ({
    seat,
    name: seat === userSeat ? "You" : `Player ${seat}`,
    isUser: seat === userSeat,
    strikes: 0,
    eliminated: false,
    spokenCount: 0,
    lastAction: "Ready",
  }));
}

function findNextAliveIndex(players, fromIdx) {
  for (let step = 1; step <= players.length; step += 1) {
    const idx = (fromIdx + step) % players.length;
    if (!players[idx].eliminated) {
      return {
        nextIdx: idx,
        wrappedRound: idx <= fromIdx,
      };
    }
  }
  return { nextIdx: fromIdx, wrappedRound: false };
}

export default function CompetitionMockTab({
  allVerses,
  sheetVerses,
  masteredSet = new Set(),
  recordMockResult,
  mockRoundsPlayed,
  mockWins,
  showHindi,
  showToast,
}) {
  const [userSeat, setUserSeat] = useState(3);
  const [difficulty, setDifficulty] = useState("balanced"); // balanced | finals
  const [audioCoach, setAudioCoach] = useState(false);
  const [phase, setPhase] = useState("setup"); // setup | running | finished
  const [players, setPlayers] = useState(() => createInitialPlayers(3));
  const [turnIndex, setTurnIndex] = useState(0);
  const [roundNum, setRoundNum] = useState(1);
  const [usedIds, setUsedIds] = useState([]);
  const [turnLog, setTurnLog] = useState([]);
  const [lastTakenAlert, setLastTakenAlert] = useState(null);
  const [plannedId, setPlannedId] = useState(null);
  const [pickBucket, setPickBucket] = useState("all"); // all | safe | mastered | bucketId
  const [pickQuery, setPickQuery] = useState("");

  // User turn sub-state
  const [userSubPhase, setUserSubPhase] = useState("picking"); // picking | reciting
  const [selectedVerse, setSelectedVerse] = useState(null);
  const [showVerseCheck, setShowVerseCheck] = useState(false);
  const [launchElapsedMs, setLaunchElapsedMs] = useState(0);

  const launchStartRef = useRef(0);
  const launchIntervalRef = useRef(null);
  const recordedWinRef = useRef(false);
  const mockAudioCueRef = useRef({ warn2s: false, strike3s: false });

  const usedSet = useMemo(() => new Set(usedIds), [usedIds]);

  const untouchedSheetVerses = useMemo(
    () => sheetVerses.filter((v) => !usedSet.has(v.id)),
    [sheetVerses, usedSet]
  );

  const plannedVerse = useMemo(
    () => untouchedSheetVerses.find((v) => v.id === plannedId) || null,
    [plannedId, untouchedSheetVerses]
  );

  const visiblePickVerses = useMemo(() => {
    const q = pickQuery.trim().toLowerCase();
    return untouchedSheetVerses.filter((v) => {
      if (pickBucket === "safe" && v.tier !== "safe") return false;
      if (pickBucket === "mastered" && !masteredSet.has(v.id)) return false;
      if (
        pickBucket !== "all" &&
        pickBucket !== "safe" &&
        pickBucket !== "mastered" &&
        v.bucket !== pickBucket
      ) {
        return false;
      }
      if (!q) return true;
      return `${v.reference} ${v.hindiReference} ${v.launchpad}`
        .toLowerCase()
        .includes(q);
    });
  }, [masteredSet, pickBucket, pickQuery, untouchedSheetVerses]);

  const stopLaunchTimer = useCallback(() => {
    if (launchIntervalRef.current) {
      clearInterval(launchIntervalRef.current);
      launchIntervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopLaunchTimer();
  }, [stopLaunchTimer]);

  const activePlayer = players[turnIndex] || players[0];
  const alivePlayers = useMemo(
    () => players.filter((p) => !p.eliminated),
    [players]
  );
  const winner = phase === "finished" ? alivePlayers[0] || activePlayer : null;

  const startMatch = useCallback(() => {
    stopLaunchTimer();
    recordedWinRef.current = false;
    setPlayers(createInitialPlayers(userSeat));
    setTurnIndex(0);
    setRoundNum(1);
    setUsedIds([]);
    setTurnLog([]);
    setLastTakenAlert(null);
    setPlannedId(null);
    setPickBucket("all");
    setPickQuery("");
    setSelectedVerse(null);
    setShowVerseCheck(false);
    setUserSubPhase("picking");
    setLaunchElapsedMs(0);
    setPhase("running");
  }, [stopLaunchTimer, userSeat]);

  const advanceTurnState = useCallback(
    (nextPlayers, currentIdx, addedUsedId, logLine, nextRoundBase) => {
      const survivors = nextPlayers.filter((p) => !p.eliminated);
      if (survivors.length <= 1) {
        setPlayers(nextPlayers);
        if (addedUsedId) {
          setUsedIds((prev) => [...prev, addedUsedId]);
        }
        setTurnLog((prev) => [logLine, ...prev].slice(0, 18));
        setPhase("finished");
        if (!recordedWinRef.current) {
          recordedWinRef.current = true;
          const userWon = Boolean(survivors[0]?.isUser);
          recordMockResult(userWon);
        }
        return;
      }

      const { nextIdx, wrappedRound } = findNextAliveIndex(nextPlayers, currentIdx);
      setPlayers(nextPlayers);
      if (addedUsedId) {
        setUsedIds((prev) => [...prev, addedUsedId]);
      }
      setTurnLog((prev) => [logLine, ...prev].slice(0, 18));
      setTurnIndex(nextIdx);
      if (wrappedRound) {
        setRoundNum(nextRoundBase + 1);
      }
      setUserSubPhase("picking");
      setSelectedVerse(null);
      setShowVerseCheck(false);
      setLaunchElapsedMs(0);
    },
    [recordMockResult]
  );

  // User 3.0s Launchpad Timer when it becomes the user's turn in `picking` subphase
  useEffect(() => {
    if (phase !== "running" || !activePlayer?.isUser || userSubPhase !== "picking") {
      stopLaunchTimer();
      return undefined;
    }

    mockAudioCueRef.current = { warn2s: false, strike3s: false };
    if (audioCoach) {
      playStageCue("turn");
      speakStageAnnouncement("Your turn!");
    }

    launchStartRef.current = Date.now();
    const timer = setInterval(() => {
      const diff = Date.now() - launchStartRef.current;
      setLaunchElapsedMs(diff);
      if (audioCoach && diff >= 2000 && !mockAudioCueRef.current.warn2s) {
        mockAudioCueRef.current.warn2s = true;
        playStageCue("warn2s");
      }
      if (audioCoach && diff >= 3000 && !mockAudioCueRef.current.strike3s) {
        mockAudioCueRef.current.strike3s = true;
        playStageCue("strike3s");
      }
    }, 60);
    launchIntervalRef.current = timer;

    return () => {
      clearInterval(timer);
      if (launchIntervalRef.current === timer) {
        launchIntervalRef.current = null;
      }
    };
  }, [activePlayer?.isUser, audioCoach, phase, stopLaunchTimer, turnIndex, userSubPhase]);

  // Simulated AI Opponent Turn Progression
  useEffect(() => {
    if (phase !== "running" || !activePlayer || activePlayer.isUser) {
      return undefined;
    }

    const aiTimer = setTimeout(() => {
      const poolRemaining = allVerses.filter((v) => !usedSet.has(v.id));
      // AI prioritizes iconic well-known verses early, and in Finals mode may intentionally steal your Planned pick!
      const iconicCandidates = poolRemaining.filter((v) => v.tier === "iconic");
      const pickPool = iconicCandidates.length > 0 ? iconicCandidates : poolRemaining;

      const baseStrikeProb = difficulty === "finals" ? 0.08 : 0.14;
      const strikeProb = Math.min(0.32, baseStrikeProb + (roundNum - 1) * 0.03);
      const hitsStrike = poolRemaining.length === 0 || Math.random() < strikeProb;

      const plannedTarget =
        !hitsStrike &&
        plannedId &&
        poolRemaining.some((v) => v.id === plannedId) &&
        Math.random() < (difficulty === "finals" ? 0.42 : 0.2)
          ? poolRemaining.find((v) => v.id === plannedId)
          : null;
      const chosenForAi = hitsStrike
        ? null
        : plannedTarget ||
          pickPool[Math.floor(Math.random() * Math.min(pickPool.length, 6))] ||
          pickPool[0];

      const updated = players.map((p, idx) => {
        if (idx !== turnIndex) return p;
        if (hitsStrike || !chosenForAi) {
          const nextStrikes = p.strikes + 1;
          const out = nextStrikes >= 3;
          return {
            ...p,
            strikes: nextStrikes,
            eliminated: out,
            lastAction: out
              ? "Eliminated (3/3 strikes)"
              : `Strike ${nextStrikes}/3 (>3s / fumble)`,
          };
        }
        return {
          ...p,
          spokenCount: p.spokenCount + 1,
          lastAction: `Spoke ${chosenForAi.reference}`,
        };
      });

      if (hitsStrike || !chosenForAi) {
        const actor = updated[turnIndex];
        if (audioCoach) {
          speakStageAnnouncement(`${actor.name} took a strike.`);
        }
        advanceTurnState(
          updated,
          turnIndex,
          null,
          `R${roundNum} · ${actor.name}: ${actor.lastAction}`,
          roundNum
        );
      } else {
        const stolePlan = plannedId && chosenForAi.id === plannedId;
        if (stolePlan) {
          setPlannedId(null);
        }
        if (audioCoach) {
          speakStageAnnouncement(
            stolePlan
              ? `${players[turnIndex].name} took ${chosenForAi.reference}. Pivot!`
              : `${players[turnIndex].name} spoke ${chosenForAi.reference}`
          );
        }
        if (stolePlan || sheetVerses.some((sv) => sv.id === chosenForAi.id)) {
          setLastTakenAlert({
            playerName: players[turnIndex].name,
            reference: chosenForAi.reference,
            hindiReference: chosenForAi.hindiReference,
            stolePlan,
          });
        }
        advanceTurnState(
          updated,
          turnIndex,
          chosenForAi.id,
          `R${roundNum} · ${players[turnIndex].name} spoke ${chosenForAi.reference} (${
            stolePlan ? "STOLE YOUR PLAN!" : "TAKEN"
          })`,
          roundNum
        );
      }
    }, difficulty === "finals" ? 720 : 850);

    return () => clearTimeout(aiTimer);
  }, [
    activePlayer,
    advanceTurnState,
    allVerses,
    audioCoach,
    difficulty,
    phase,
    plannedId,
    players,
    roundNum,
    sheetVerses,
    turnIndex,
    usedSet,
  ]);

  const handleUserPickVerse = (verseObj) => {
    stopLaunchTimer();
    if (plannedId === verseObj.id) {
      setPlannedId(null);
    }
    setSelectedVerse(verseObj);
    setShowVerseCheck(false);
    setUserSubPhase("reciting");
  };

  const handleUserResolve = (passed) => {
    stopLaunchTimer();
    const updated = players.map((p, idx) => {
      if (idx !== turnIndex) return p;
      if (passed && selectedVerse) {
        return {
          ...p,
          spokenCount: p.spokenCount + 1,
          lastAction: `Spoke ${selectedVerse.reference}`,
        };
      }
      const nextStrikes = p.strikes + 1;
      const out = nextStrikes >= 3;
      return {
        ...p,
        strikes: nextStrikes,
        eliminated: out,
        lastAction: out ? "Eliminated (3/3 strikes)" : `Strike ${nextStrikes}/3`,
      };
    });

    if (passed && selectedVerse) {
      showToast(`${selectedVerse.reference} locked in cleanly!`);
      advanceTurnState(
        updated,
        turnIndex,
        selectedVerse.id,
        `R${roundNum} · You spoke ${selectedVerse.reference} (${(launchElapsedMs / 1000).toFixed(
          1
        )}s start)`,
        roundNum
      );
    } else {
      const me = updated[turnIndex];
      showToast(
        me.eliminated
          ? "3 Strikes — eliminated! Review fumbles and retry."
          : `Strike ${me.strikes}/3 — shake it off and prepare a Safe Reserve!`
      );
      advanceTurnState(
        updated,
        turnIndex,
        null,
        `R${roundNum} · You took Strike ${me.strikes}/3`,
        roundNum
      );
    }
  };

  const timedOutOver3s = launchElapsedMs >= 3000;

  return (
    <div className="space-y-5">
      {/* Match Setup & Stats Header */}
      <div className="rounded-3xl vf-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--vf-muted)]">
            <Users className="h-4 w-4 text-[var(--vf-gold)]" />
            Your Rotation Seat:
          </span>
          <div className="inline-flex rounded-full border border-[var(--vf-border)] bg-[var(--vf-bg)] p-0.5">
            {SEAT_OPTIONS.map((seat) => (
              <button
                key={seat}
                type="button"
                disabled={phase === "running"}
                onClick={() => setUserSeat(seat)}
                className={`h-7 w-7 rounded-full text-xs font-semibold transition-colors disabled:opacity-50 ${
                  userSeat === seat
                    ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                    : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                {seat}
              </button>
            ))}
          </div>
          <span className="text-xs text-[var(--vf-muted)]">
            Mock Wins: <strong className="text-[var(--vf-text)]">{mockWins}/{mockRoundsPlayed}</strong>
          </span>

          <div className="inline-flex rounded-full border border-[var(--vf-border)] bg-[var(--vf-bg)] p-0.5">
            {[
              { id: "balanced", label: "Balanced" },
              { id: "finals", label: "Finals Pressure" },
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                disabled={phase === "running"}
                onClick={() => setDifficulty(mode.id)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors disabled:opacity-50 ${
                  difficulty === mode.id
                    ? "bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                    : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-pressed={audioCoach}
            onClick={() => setAudioCoach((p) => !p)}
            title="Spoken stage announcer + 3s turn countdown pips"
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
              audioCoach
                ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
            }`}
          >
            {audioCoach ? <Volume2 className="h-3.5 w-3.5 text-[var(--vf-gold)]" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span>Stage Audio</span>
          </button>
        </div>

        <button
          type="button"
          onClick={startMatch}
          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2 text-xs font-medium hover:opacity-95"
        >
          {phase === "running" ? (
            <>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restart 6-Player Round</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5" />
              <span>Start 6-Player Elimination Round</span>
            </>
          )}
        </button>
      </div>

      {/* Live 6-Player Arena */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {players.map((p, idx) => {
          const isTurn = phase === "running" && idx === turnIndex;
          const remainingLives = Math.max(0, 3 - p.strikes);
          return (
            <div
              key={p.seat}
              className={`rounded-2xl border p-3.5 space-y-2 transition-all ${
                p.eliminated
                  ? "border-[var(--vf-border)] bg-[var(--vf-surface)]/45 opacity-55"
                  : isTurn
                  ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)]/55 shadow-[var(--vf-shadow-soft)]"
                  : p.isUser
                  ? "border-[var(--vf-forest)]/45 bg-[var(--vf-surface-elevated)]"
                  : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-semibold text-[var(--vf-text)]">
                  #{p.seat} {p.name}
                </span>
                {isTurn && (
                  <span className="rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-2 py-0.5 text-[9px] font-bold uppercase">
                    Turn
                  </span>
                )}
              </div>

              {/* 3 Strikes / Hearts */}
              <div className="flex items-center gap-1" aria-label={`${remainingLives} lives left`}>
                {[0, 1, 2].map((heartIdx) => {
                  const alive = heartIdx < remainingLives;
                  return (
                    <Heart
                      key={heartIdx}
                      className={`h-3.5 w-3.5 ${
                        alive ? "text-[var(--vf-crimson)]" : "text-[var(--vf-muted)]/30"
                      }`}
                      fill={alive ? "currentColor" : "none"}
                    />
                  );
                })}
              </div>

              <p className="text-[11px] text-[var(--vf-muted)] truncate">{p.lastAction}</p>
            </div>
          );
        })}
      </div>

      {/* Recent "TAKEN!" Pivot Alert */}
      {lastTakenAlert && phase === "running" && (
        <div
          className={`rounded-2xl border px-4 py-2.5 text-xs text-[var(--vf-text)] flex items-center gap-2 ${
            lastTakenAlert.stolePlan
              ? "border-red-500/55 bg-red-500/12"
              : "border-[var(--vf-gold)]/55 bg-[var(--vf-gold-soft)]/45"
          }`}
        >
          <AlertTriangle
            className={`h-4 w-4 shrink-0 ${
              lastTakenAlert.stolePlan ? "text-red-500" : "text-[var(--vf-gold)]"
            }`}
          />
          <span>
            <strong>{lastTakenAlert.stolePlan ? "YOUR PLAN STOLEN! PIVOT!" : "TAKEN!"}</strong>{" "}
            {lastTakenAlert.playerName} just spoke{" "}
            <strong>
              {lastTakenAlert.reference}
              {showHindi && lastTakenAlert.hindiReference
                ? ` (${lastTakenAlert.hindiReference})`
                : ""}
            </strong>{" "}
            — crossed off your No-Repeat list!
          </span>
        </div>
      )}

      {/* Active Turn Panel */}
      {phase === "setup" ? (
        <div className="rounded-3xl vf-card p-6 sm:p-8 text-center space-y-3">
          <p className="text-xs uppercase tracking-wider font-semibold text-[var(--vf-gold)]">
            No-Repeat Elimination Simulation
          </p>
          <h3 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
            Beat the 3-Second Rule &amp; Outlast 5 Competitors
          </h3>
          <p className="text-xs sm:text-sm text-[var(--vf-muted)] max-w-xl mx-auto leading-relaxed">
            Opponents will pick popular verses like John 3:16 and Psalm 23:1 before your turn.
            Keep Safe Reserves loaded, pick an untouched verse within 3.0s when your seat lights up,
            and recite cleanly from memory.
          </p>
        </div>
      ) : phase === "finished" && winner ? (
        <div className="rounded-3xl vf-card p-6 sm:p-8 border border-[var(--vf-gold)] text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--vf-gold-soft)] text-[var(--vf-gold)]">
            <Award className="h-6 w-6" />
          </div>
          <h3 className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--vf-text)]">
            {winner.isUser ? "You Won the Mock Round!" : `${winner.name} Won This Mock Round`}
          </h3>
          <p className="text-xs sm:text-sm text-[var(--vf-muted)]">
            Completed in {roundNum} rounds · {usedIds.length} unique verses spoken with zero repeats.
          </p>
          <button
            type="button"
            onClick={startMatch}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2 text-xs font-medium"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Play Another Mock Round</span>
          </button>
        </div>
      ) : activePlayer?.isUser ? (
        <div className="rounded-3xl vf-card p-5 sm:p-6 border border-[var(--vf-gold)] space-y-4 vf-animate-pop">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--vf-gold)]">
                Round {roundNum} · Your Turn (#{activePlayer.seat})
              </p>
              <h3 className="font-serif-display text-xl sm:text-2xl font-medium text-[var(--vf-text)]">
                {userSubPhase === "picking"
                  ? "Quick! Choose an Untouched Verse Within 3.0s"
                  : `Recite Aloud: ${selectedVerse?.reference}`}
              </h3>
            </div>

            {userSubPhase === "picking" && (
              <div
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold tabular-nums ${
                  timedOutOver3s
                    ? "bg-red-500/15 text-red-600 dark:text-red-300 border border-red-500/40"
                    : launchElapsedMs >= 2000
                    ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    : "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                }`}
              >
                <Timer className="h-3.5 w-3.5" />
                <span>
                  {timedOutOver3s
                    ? `${(launchElapsedMs / 1000).toFixed(1)}s (>3s Strike!)`
                    : `${(launchElapsedMs / 1000).toFixed(1)}s / 3.0s`}
                </span>
              </div>
            )}
          </div>

          {userSubPhase === "picking" ? (
            <div className="space-y-3">
              {timedOutOver3s && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">
                  <span>Over 3.0 seconds elapsed before starting! Under strict rules, that costs 1 strike.</span>
                  <button
                    type="button"
                    onClick={() => handleUserResolve(false)}
                    className="rounded-full bg-red-600 text-white px-3.5 py-1 text-xs font-medium"
                  >
                    Accept Pause Strike
                  </button>
                </div>
              )}

              {plannedVerse && (
                <div className="rounded-2xl border border-[var(--vf-forest)]/45 bg-[var(--vf-forest-soft)]/40 p-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs">
                    <span className="font-semibold uppercase tracking-wider text-[var(--vf-forest)]">
                      Pre-Loaded Backup Ready:
                    </span>{" "}
                    <strong className="text-[var(--vf-text)]">{plannedVerse.reference}</strong>
                    {showHindi && plannedVerse.hindiReference ? ` (${plannedVerse.hindiReference})` : ""}
                    <span className="block text-[11px] text-[var(--vf-muted)] mt-0.5">
                      Launch: {plannedVerse.launchpad}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUserPickVerse(plannedVerse)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-1 text-xs font-medium hover:opacity-95"
                  >
                    <Zap className="h-3.5 w-3.5" />
                    <span>Fire Planned Verse Now!</span>
                  </button>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <p className="text-xs text-[var(--vf-muted)]">
                  Untouched Sheet verses ({untouchedSheetVerses.length} left):
                </p>

                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="relative">
                    <Search className="h-3.5 w-3.5 text-[var(--vf-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={pickQuery}
                      onChange={(e) => setPickQuery(e.target.value)}
                      placeholder="Quick filter ref..."
                      className="rounded-full border border-[var(--vf-border)] bg-[var(--vf-bg)] pl-8 pr-3 py-1 text-xs text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
                    />
                  </div>
                  <select
                    value={pickBucket}
                    onChange={(e) => setPickBucket(e.target.value)}
                    aria-label="Filter untouched verses by bucket"
                    className="rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-1 text-xs text-[var(--vf-text)]"
                  >
                    <option value="all">All Buckets</option>
                    <option value="safe">Safe Reserves Only</option>
                    <option value="mastered">Lock-Solid Only</option>
                    {COMPETITION_BUCKETS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-72 overflow-y-auto pr-1">
                {visiblePickVerses.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => handleUserPickVerse(v)}
                    className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/70 p-3 text-left hover:border-[var(--vf-gold)] transition-colors space-y-1"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-[var(--vf-forest)]">
                        {v.reference}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] uppercase text-[var(--vf-muted)]">
                        {masteredSet.has(v.id) && (
                          <ShieldCheck className="h-3 w-3 text-[var(--vf-forest)]" />
                        )}
                        {v.tier}
                      </span>
                    </div>
                    {showHindi && v.hindiReference && (
                      <p lang="hi" className="text-[11px] font-scripture-hindi text-[var(--vf-gold)]">
                        {v.hindiReference}
                      </p>
                    )}
                    <p className="text-[11px] text-[var(--vf-muted)] truncate">
                      Launch: {v.launchpad}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 p-4 space-y-2 text-center">
                <p className="text-xs text-[var(--vf-muted)]">
                  Launched in{" "}
                  <strong className="text-[var(--vf-forest)]">
                    {(launchElapsedMs / 1000).toFixed(1)}s
                  </strong>{" "}
                  · Recite aloud word-for-word without stopping &gt;3s:
                </p>

                {showVerseCheck ? (
                  <div className="space-y-2 pt-2 vf-animate-fade">
                    <p className="font-scripture-newsreader text-base sm:text-lg text-[var(--vf-text)]">
                      &ldquo;{selectedVerse?.text}&rdquo;
                    </p>
                    {showHindi && selectedVerse?.hindiText && (
                      <p
                        lang="hi"
                        className="font-scripture-hindi text-sm text-[var(--vf-text-soft)]"
                      >
                        &ldquo;{selectedVerse.hindiText}&rdquo;
                      </p>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowVerseCheck(true)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vf-border-strong)] px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Volunteer Check (Reveal Text)</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => handleUserResolve(true)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2 text-xs font-medium hover:opacity-95"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Recited Cleanly (Pass!)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleUserResolve(false)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300 px-5 py-2 text-xs font-medium"
                >
                  <XCircle className="h-4 w-4" />
                  <span>Fumbled / Paused &gt;3s (Strike)</span>
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-3xl vf-card p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[var(--vf-muted)]">
              Round {roundNum} · Waiting on{" "}
              <strong className="text-[var(--vf-text)]">{activePlayer?.name}</strong> to recite...
            </span>
            <span className="text-[var(--vf-gold)] font-medium">
              {plannedVerse
                ? `Loaded Backup: ${plannedVerse.reference}`
                : "Pre-load a Safe Reserve below while waiting:"}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {untouchedSheetVerses
              .filter((v) => v.tier === "safe")
              .slice(0, 8)
              .map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setPlannedId((prev) => (prev === v.id ? null : v.id))}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium border transition-colors ${
                    plannedId === v.id
                      ? "border-[var(--vf-forest)] bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                      : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:border-[var(--vf-gold)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {plannedId === v.id ? "✓ " : ""}
                  {v.reference}
                </button>
              ))}
          </div>
        </div>
      )}

      {/* Turn History & Taken Verses Log */}
      {turnLog.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl vf-card p-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--vf-muted)]">
              Live Rotation Feed
            </p>
            <ul className="space-y-1.5 max-h-40 overflow-y-auto text-xs text-[var(--vf-text-soft)]">
              {turnLog.map((entry, i) => (
                <li key={i} className="border-b border-[var(--vf-border)]/60 pb-1 last:border-0">
                  {entry}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl vf-card p-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--vf-muted)]">
              Off-Limits Spoken Verses ({usedIds.length})
            </p>
            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
              {usedIds.map((id) => {
                const v = allVerses.find((x) => x.id === id);
                if (!v) return null;
                return (
                  <span
                    key={id}
                    className="rounded-full bg-[var(--vf-surface)] px-2.5 py-0.5 text-[11px] line-through text-[var(--vf-muted)]"
                  >
                    {v.reference}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
