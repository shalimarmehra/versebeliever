"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  BookMarked,
  CalendarClock,
  Flame,
  Info,
  Languages,
  Printer,
  Target,
  Timer,
  Trophy,
  Users,
} from "lucide-react";
import {
  COMPETITION_RULES,
  getCompetitionDailyPlan,
  getNextLastSundayOfJanuary,
} from "@/data/competitionVerses";
import { useCompetitionPrep } from "@/hooks/useCompetitionPrep";
import { useAppShell } from "@/components/shared/AppContext";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";
import CompetitionVerseBank from "@/components/competition/CompetitionVerseBank";
import CompetitionDrillTab from "@/components/competition/CompetitionDrillTab";
import CompetitionMockTab from "@/components/competition/CompetitionMockTab";
import CompetitionPrintTab from "@/components/competition/CompetitionPrintTab";

const TABS = [
  { id: "bank", label: "Verse Bank", icon: BookMarked },
  { id: "drill", label: "3s Drill Studio", icon: Timer },
  { id: "mock", label: "6-Player Mock", icon: Users },
  { id: "print", label: "Volunteer Printout", icon: Printer },
];

const TRANSLATION_CHOICES = ["WEB", "KJV", "BSB", "ESV", "NIV", "IRV (Hindi)", "Custom"];

const VALID_TAB_IDS = new Set(TABS.map((t) => t.id));

function CompetitionStudioInner() {
  const searchParams = useSearchParams();
  const paramTab = searchParams.get("tab");
  const hydrated = useIsHydrated();
  const { showToast } = useAppShell();
  const prep = useCompetitionPrep();

  const [manualTab, setManualTab] = useState(null);
  const activeTab =
    manualTab || (paramTab && VALID_TAB_IDS.has(paramTab) ? paramTab : "bank");
  const [drillWeakNonce, setDrillWeakNonce] = useState(0);
  const [showRules, setShowRules] = useState(false);
  const [showHindi, setShowHindi] = useState(true);

  const countdown = getNextLastSundayOfJanuary();
  const sheetCount = hydrated ? prep.sheetVerses.length : 0;
  const masteredCount = hydrated ? prep.masteredCount : 0;
  const weakCount = hydrated ? prep.weakCount : 0;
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

  return (
    <div className="vf-container vf-page-shell space-y-6 sm:space-y-8">
      {/* Competition Banner + Countdown */}
      <section className="no-print rounded-3xl vf-card p-5 sm:p-8 border border-[var(--vf-gold)]/45 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--vf-gold)]">
              <Trophy className="h-3.5 w-3.5" />
              Church Bible Verse Competition
            </span>
            <h1 className="font-serif-display text-3xl sm:text-4xl font-medium text-[var(--vf-text)]">
              Competition Prep Studio
            </h1>
            <p className="text-xs sm:text-sm text-[var(--vf-muted)] max-w-2xl leading-relaxed">
              Prepare systematically by Speaker &amp; Book Buckets for your{" "}
              <strong className="text-[var(--vf-text)]">
                6-player round-robin elimination
              </strong>{" "}
              (&gt;3s pause rule, 3 strikes, zero repeats, and volunteer printout verification).
            </p>
          </div>

          {/* Countdown Pill */}
          <div className="rounded-2xl border border-[var(--vf-gold)]/45 bg-[var(--vf-gold-soft)]/50 px-4 py-3 flex items-center gap-3 self-start lg:self-auto">
            <CalendarClock className="h-5 w-5 text-[var(--vf-gold)] shrink-0" />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--vf-gold)]">
                Last Sunday of January
              </p>
              <p className="text-sm font-semibold text-[var(--vf-text)]">
                {hydrated
                  ? countdown.isCompetitionDay
                    ? "Competition Day Today!"
                    : `${countdown.daysLeft} days left · ${countdown.formattedDate}`
                  : "Upcoming Last Sunday of January"}
              </p>
            </div>
          </div>
        </div>

        {/* Readiness Progress & Translation / Rules Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--vf-muted)]">Sheet Lock-Solid Progress</span>
              <span className="font-semibold text-[var(--vf-forest)] tabular-nums">
                {masteredCount} / {sheetCount} ({readinessPct}%)
              </span>
            </div>
            <div className="h-2 rounded-full bg-[var(--vf-surface)] overflow-hidden">
              <div
                className="h-full bg-[var(--vf-forest)] transition-all duration-300"
                style={{ width: `${readinessPct}%` }}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 p-3.5 flex items-center justify-between gap-2">
            <div>
              <span className="block text-[11px] text-[var(--vf-muted)]">Sheet Translation</span>
              <select
                value={prep.coordinatorTranslation}
                onChange={(e) => {
                  prep.setCoordinatorTranslation(e.target.value);
                  showToast(`Sheet translation set to ${e.target.value}`);
                }}
                aria-label="Required competition Bible version"
                className="mt-0.5 rounded-lg bg-transparent text-sm font-semibold text-[var(--vf-text)] focus:outline-none"
              >
                {TRANSLATION_CHOICES.map((tx) => (
                  <option key={tx} value={tx}>
                    {tx}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowHindi((p) => !p)}
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                showHindi
                  ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                  : "border-[var(--vf-border)] text-[var(--vf-muted)]"
              }`}
            >
              <Languages className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              <span>हिन्दी</span>
            </button>
          </div>

          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 p-3.5 flex items-center justify-between gap-2">
            <div>
              <span className="block text-[11px] text-[var(--vf-muted)]">Tournament Rules</span>
              <p className="text-xs font-medium text-[var(--vf-text)]">
                6 Players · 3 Strikes · &gt;3s Rule
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowRules((p) => !p)}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--vf-border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
            >
              <Info className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              <span>{showRules ? "Hide" : "View"}</span>
            </button>
          </div>
        </div>

        {showRules && (
          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/50 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 vf-animate-pop">
            {COMPETITION_RULES.map((rule) => (
              <div key={rule.label} className="space-y-0.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--vf-gold)]">
                  {rule.label}
                </p>
                <p className="text-xs text-[var(--vf-text)]">{rule.value}</p>
              </div>
            ))}
          </div>
        )}

        {/* Daily Countdown Pacing & Streak Ribbon */}
        <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/40 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--vf-text)]">
              <Target className="h-3.5 w-3.5 text-[var(--vf-forest)]" />
              <span>
                Daily Pace:{" "}
                <strong className="text-[var(--vf-forest)]">
                  {dailyPlan.dailyNewQuota === 0
                    ? "All Sheet Verses Ready"
                    : `${dailyPlan.dailyNewQuota} new verse${dailyPlan.dailyNewQuota === 1 ? "" : "s"}/day`}
                </strong>{" "}
                ({dailyPlan.paceLabel})
              </span>
            </span>

            <span className="text-[var(--vf-muted)] tabular-nums">
              Today&apos;s Drills:{" "}
              <strong className="text-[var(--vf-text)]">
                {todayDrillsCount} / {dailyPlan.dailyDrillTarget}
              </strong>
            </span>

            <span className="inline-flex items-center gap-1 text-[var(--vf-muted)] tabular-nums">
              <Flame className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              Best Clean Streak:{" "}
              <strong className="text-[var(--vf-text)]">{bestStreak}</strong>
            </span>
          </div>

          {weakCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setDrillWeakNonce((n) => n + 1);
                setManualTab("drill");
              }}
              className="inline-flex items-center gap-1 rounded-full border border-amber-500/45 bg-amber-500/10 px-3 py-1 text-[11px] font-medium text-amber-700 dark:text-amber-300 hover:border-amber-500 transition-colors"
            >
              <span>Drill {weakCount} Flagged Verse{weakCount === 1 ? "" : "s"} →</span>
            </button>
          )}
        </div>
      </section>

      {/* Main Studio Sub-Tabs */}
      <div
        role="tablist"
        aria-label="Competition Preparation Sections"
        className="no-print flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-1"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setManualTab(tab.id)}
              className={`shrink-0 inline-flex min-h-[42px] items-center gap-2 rounded-full px-4 py-2 text-xs sm:text-sm font-medium transition-all ${
                active
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] shadow-xs"
                  : "border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tab Content */}
      {activeTab === "bank" && (
        <CompetitionVerseBank
          allVerses={prep.allVerses}
          sheetSet={prep.sheetSet}
          masteredSet={prep.masteredSet}
          weakSet={prep.weakSet}
          toggleInSheet={prep.toggleInSheet}
          selectAllToSheet={prep.selectAllToSheet}
          toggleMastered={prep.toggleMastered}
          toggleWeak={prep.toggleWeak}
          addCustomVerse={prep.addCustomVerse}
          importVersesBatch={prep.importVersesBatch}
          removeCustomVerse={prep.removeCustomVerse}
          coordinatorTranslation={prep.coordinatorTranslation}
          showHindi={showHindi}
          showToast={showToast}
        />
      )}

      {activeTab === "drill" && (
        <CompetitionDrillTab
          key={`drill-${drillWeakNonce}`}
          initialOnlyWeak={drillWeakNonce > 0}
          sheetVerses={prep.sheetVerses}
          masteredSet={prep.masteredSet}
          weakSet={prep.weakSet}
          toggleMastered={prep.toggleMastered}
          toggleWeak={prep.toggleWeak}
          recordDrillAttempt={prep.recordDrillAttempt}
          drillsCompleted={prep.drillsCompleted}
          cleanRecalls={prep.cleanRecalls}
          currentCleanStreak={hydrated ? prep.currentCleanStreak : 0}
          showHindi={showHindi}
          showToast={showToast}
        />
      )}

      {activeTab === "mock" && (
        <CompetitionMockTab
          allVerses={prep.allVerses}
          sheetVerses={prep.sheetVerses}
          masteredSet={prep.masteredSet}
          weakSet={prep.weakSet}
          recordMockResult={prep.recordMockResult}
          mockRoundsPlayed={prep.mockRoundsPlayed}
          mockWins={prep.mockWins}
          showHindi={showHindi}
          showToast={showToast}
        />
      )}

      {activeTab === "print" && (
        <CompetitionPrintTab
          sheetVerses={prep.sheetVerses}
          coordinatorTranslation={prep.coordinatorTranslation}
          competitorName={prep.competitorName}
          setCompetitorName={prep.setCompetitorName}
          countdown={countdown}
          showHindi={showHindi}
          showToast={showToast}
        />
      )}
    </div>
  );
}

export default function CompetitionStudioClient() {
  return (
    <Suspense
      fallback={
        <div className="vf-container vf-page-shell space-y-6 animate-pulse">
          <div className="h-44 rounded-3xl vf-card" />
          <div className="h-12 rounded-full bg-[var(--vf-surface)]/70 w-80" />
          <div className="h-72 rounded-3xl vf-card" />
        </div>
      }
    >
      <CompetitionStudioInner />
    </Suspense>
  );
}
