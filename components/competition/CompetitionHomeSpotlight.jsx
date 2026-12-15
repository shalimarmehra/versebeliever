"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookMarked,
  CalendarClock,
  Flame,
  Printer,
  Timer,
  Trophy,
  Users,
} from "lucide-react";
import {
  COMPETITION_BUCKET_MAP,
  getCompetitionDailyPlan,
  getNextLastSundayOfJanuary,
} from "@/data/competitionVerses";
import { useCompetitionPrep } from "@/hooks/useCompetitionPrep";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";
import { getDeterministicDailyIndex } from "@/lib/utils/verseKey";

export default function CompetitionHomeSpotlight() {
  const hydrated = useIsHydrated();
  const { preferences } = useReadingPreferences();
  const prep = useCompetitionPrep();

  const countdown = getNextLastSundayOfJanuary();
  const showHindi = preferences.showHindiEverywhere !== false;

  const sheetCount = hydrated ? prep.sheetVerses.length : 0;
  const masteredCount = hydrated ? prep.masteredCount : 0;
  const todayDrillsCount = hydrated ? prep.todayDrillsCount : 0;
  const bestStreak = hydrated ? prep.bestCleanStreak : 0;
  const readinessPct =
    sheetCount > 0 ? Math.min(100, Math.round((masteredCount / sheetCount) * 100)) : 0;

  const dailyPlan = getCompetitionDailyPlan({
    daysLeft: countdown.daysLeft,
    masteredCount,
    sheetCount,
    todayDrills: todayDrillsCount,
  });

  const spotlightVerse = useMemo(() => {
    const pool = prep.sheetVerses.length > 0 ? prep.sheetVerses : prep.allVerses;
    if (pool.length === 0) return null;
    const unmastered = hydrated
      ? pool.filter((v) => !prep.masteredSet.has(v.id))
      : pool;
    const activePool = unmastered.length > 0 ? unmastered : pool;
    const idx = getDeterministicDailyIndex(activePool.length, new Date(), {
      utc: !hydrated,
    });
    return activePool[idx] || activePool[0];
  }, [hydrated, prep.allVerses, prep.masteredSet, prep.sheetVerses]);

  const bucketMeta = spotlightVerse
    ? COMPETITION_BUCKET_MAP[spotlightVerse.bucket]
    : null;

  return (
    <section
      aria-label="Bible Verse Competition Spotlight"
      className="relative overflow-hidden rounded-3xl vf-card border border-[var(--vf-gold)]/50 p-4 sm:p-7 space-y-5 shadow-[var(--vf-shadow-soft)]"
    >
      {/* Top Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/45 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-text)]">
              <Trophy className="h-3 w-3 text-[var(--vf-gold)]" />
              Bible Verse Competition
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-forest-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--vf-forest)] tabular-nums">
              <CalendarClock className="h-3 w-3" />
              {countdown.isCompetitionDay
                ? "Today!"
                : `${countdown.daysLeft}d to Last Sunday of Jan`}
            </span>
          </div>
          <h2 className="font-serif-display text-2xl sm:text-[1.7rem] font-medium text-[var(--vf-text)] leading-snug">
            6-Player Round-Robin Prep &amp; &gt;3s Speed Studio
          </h2>
        </div>

        <Link
          href="/competition"
          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-2 text-xs font-medium hover:opacity-95 active:scale-[0.98] transition-all shrink-0 self-start sm:self-auto"
        >
          <span>Open Full Studio</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Compact Stats + Readiness Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
        <div className="lg:col-span-5 rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/65 p-4 flex flex-col justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--vf-muted)]">
                Sheet Readiness ({countdown.formattedDate})
              </span>
              <span className="font-semibold text-[var(--vf-forest)] tabular-nums">
                {masteredCount} / {sheetCount} ({readinessPct}%)
              </span>
            </div>
            <div className="h-2 rounded-full bg-[var(--vf-surface)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--vf-forest)] transition-all duration-300"
                style={{ width: `${readinessPct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-[var(--vf-surface)]/55 px-2 py-2">
              <span className="block text-[10px] uppercase tracking-wider text-[var(--vf-muted)]">
                Daily Quota
              </span>
              <strong className="text-sm font-semibold text-[var(--vf-text)] tabular-nums">
                {dailyPlan.dailyNewQuota === 0 ? "Ready" : `${dailyPlan.dailyNewQuota}/day`}
              </strong>
            </div>
            <div className="rounded-xl bg-[var(--vf-surface)]/55 px-2 py-2">
              <span className="block text-[10px] uppercase tracking-wider text-[var(--vf-muted)]">
                Today Drills
              </span>
              <strong className="text-sm font-semibold text-[var(--vf-text)] tabular-nums">
                {todayDrillsCount}/{dailyPlan.dailyDrillTarget}
              </strong>
            </div>
            <div className="rounded-xl bg-[var(--vf-surface)]/55 px-2 py-2">
              <span className="inline-flex items-center justify-center gap-0.5 text-[10px] uppercase tracking-wider text-[var(--vf-muted)]">
                <Flame className="h-3 w-3 text-[var(--vf-gold)]" />
                Streak
              </span>
              <strong className="block text-sm font-semibold text-[var(--vf-text)] tabular-nums">
                {bestStreak}
              </strong>
            </div>
          </div>
        </div>

        {/* Today's Verse Glimpse Card */}
        {spotlightVerse && (
          <div className="lg:col-span-7 rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/40 p-4 flex flex-col justify-between gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--vf-gold)]">
                Next Focus Verse · {bucketMeta?.label || "Scripture"}
                {showHindi && bucketMeta?.hindiLabel ? ` (${bucketMeta.hindiLabel})` : ""}
              </span>
              <span className="rounded-full bg-[var(--vf-sage-soft)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--vf-forest)] uppercase tracking-wider">
                {spotlightVerse.tier === "safe" ? "Safe Reserve" : "Iconic Pick"}
              </span>
            </div>

            <p className="font-scripture-newsreader text-base leading-relaxed text-[var(--vf-text)]">
              &ldquo;{spotlightVerse.text}&rdquo;
            </p>

            {showHindi && spotlightVerse.hindiText && (
              <p
                lang="hi"
                className="font-scripture-hindi text-xs sm:text-sm text-[var(--vf-text-soft)] border-l-2 border-[var(--vf-gold)]/45 pl-2.5 leading-relaxed"
              >
                &ldquo;{spotlightVerse.hindiText}&rdquo;
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <span className="font-semibold text-[var(--vf-forest)]">
                {spotlightVerse.reference}
                {showHindi && spotlightVerse.hindiReference && (
                  <span lang="hi" className="ml-1.5 font-scripture-hindi font-normal text-[var(--vf-gold)]">
                    · {spotlightVerse.hindiReference}
                  </span>
                )}
              </span>
              <span className="text-[11px] text-[var(--vf-muted)]">
                &lt;3s Launch: <strong className="text-[var(--vf-text)]">{spotlightVerse.launchpad}</strong>
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Thumb-Friendly Mode Shortcuts (2x2 on mobile, inline flex on desktop) */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
        <Link
          href="/competition?tab=bank"
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl sm:rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.98] transition-all"
        >
          <BookMarked className="h-3.5 w-3.5 text-[var(--vf-gold)] shrink-0" />
          <span>Verse Bank</span>
        </Link>

        <Link
          href="/competition?tab=drill"
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl sm:rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.98] transition-all"
        >
          <Timer className="h-3.5 w-3.5 text-[var(--vf-forest)] shrink-0" />
          <span>3s Drill Studio</span>
        </Link>

        <Link
          href="/competition?tab=mock"
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl sm:rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.98] transition-all"
        >
          <Users className="h-3.5 w-3.5 text-[var(--vf-sage)] shrink-0" />
          <span>6-Player Mock</span>
        </Link>

        <Link
          href="/competition?tab=print"
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl sm:rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.98] transition-all"
        >
          <Printer className="h-3.5 w-3.5 text-[var(--vf-gold)] shrink-0" />
          <span>Volunteer Print</span>
        </Link>
      </div>
    </section>
  );
}
