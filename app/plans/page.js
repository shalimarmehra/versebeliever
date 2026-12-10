"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  Flame,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { READING_PLANS } from "@/data/readingPlans";
import { useReadingPlans } from "@/hooks/useReadingPlans";
import { useReadingProgress } from "@/hooks/useReadingProgress";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";
import { useAppShell } from "@/components/shared/AppContext";
import { formatReminderTime } from "@/lib/utils/reminders";
import { DEFAULT_TRANSLATION_ID, resolveTranslationId } from "@/lib/bible/bibleTranslations";

function PlansContent() {
  const searchParams = useSearchParams();
  const initialPlanParam = searchParams.get("plan");

  const { activePlanId, startPlan, togglePlanDay, resetPlan, getPlanProgress } =
    useReadingPlans();
  const { streak, completedChapters } = useReadingProgress();
  const { preferences } = useReadingPreferences();
  const hydrated = useIsHydrated();
  const { showToast } = useAppShell();

  const decemberDay = useMemo(() => {
    if (!hydrated) return null;
    const now = new Date();
    if (now.getMonth() !== 11) return null;
    return Math.min(25, now.getDate());
  }, [hydrated]);

  const [manualPlanChoice, setManualPlanChoice] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const workspaceRef = useRef(null);
  const todayDayRef = useRef(null);

  const selectedPlanId = useMemo(() => {
    if (manualPlanChoice && READING_PLANS.some((p) => p.id === manualPlanChoice)) {
      return manualPlanChoice;
    }
    if (initialPlanParam && READING_PLANS.some((p) => p.id === initialPlanParam)) {
      return initialPlanParam;
    }
    return activePlanId || READING_PLANS[0].id;
  }, [activePlanId, initialPlanParam, manualPlanChoice]);

  const activePlan = useMemo(
    () => READING_PLANS.find((p) => p.id === selectedPlanId) || READING_PLANS[0],
    [selectedPlanId]
  );

  const progress = useMemo(
    () => getPlanProgress(activePlan.id, activePlan.days.length),
    [activePlan, getPlanProgress]
  );

  const activeTxId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });
  const fullCanonAvailable =
    activeTxId === DEFAULT_TRANSLATION_ID ||
    (preferences.dataSourceMode || "auto") !== "local";

  const nextDayObj =
    activePlan.days.find((d) => d.day === progress.nextDay) || activePlan.days[0];

  useEffect(() => {
    if (
      initialPlanParam === "advent-christmas-25" &&
      activePlan.isSeasonalAdvent &&
      decemberDay &&
      todayDayRef.current
    ) {
      const t = setTimeout(() => {
        todayDayRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 120);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [activePlan.isSeasonalAdvent, decemberDay, initialPlanParam]);

  return (
    <div className="vf-container vf-page-shell space-y-6 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.18em] text-[var(--vf-muted)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
            Guided Rhythm
          </p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-medium text-[var(--vf-text)] mt-1">
            Reading Plans
          </h1>
          <p className="text-sm text-[var(--vf-muted)] mt-1">
            Unhurried daily plans designed to cultivate steadiness without pressure.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3.5 py-1.5 text-xs">
            <Flame className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
            <span className="font-medium text-[var(--vf-text)]">{streak} day streak</span>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3.5 py-1.5 text-xs">
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
            <span className="font-medium text-[var(--vf-text)]">
              {completedChapters.length} chapters read
            </span>
          </div>
          {preferences.reminderEnabled && (
            <Link
              href="/settings#reminders"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vf-gold)]/45 bg-[var(--vf-gold-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
            >
              <Bell className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              <span>{formatReminderTime(preferences.reminderTime)}</span>
            </Link>
          )}
        </div>
      </div>

      {/* Layout: Plans List + Active Plan Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Plans Catalog */}
        <div className="lg:col-span-5 space-y-3">
          {READING_PLANS.map((plan) => {
            const st = getPlanProgress(plan.id, plan.days.length);
            const selected = plan.id === activePlan.id;
            return (
              <button
                key={plan.id}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setManualPlanChoice(plan.id);
                  setConfirmReset(false);
                  if (typeof window !== "undefined" && window.innerWidth < 1024) {
                    setTimeout(() => {
                      workspaceRef.current?.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                      });
                    }, 50);
                  }
                }}
                className={`w-full text-left rounded-3xl p-5 vf-card-interactive border ${
                  selected
                    ? "vf-surface border-[var(--vf-gold)] shadow-[var(--vf-shadow-soft)]"
                    : "vf-card border-[var(--vf-border)] hover:border-[var(--vf-border-strong)]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--vf-gold)]">
                    {plan.category} • {plan.durationLabel}
                  </span>
                  {!plan.includedInSample && (
                    <span className="rounded-full bg-[var(--vf-bg)] border border-[var(--vf-border)] px-2 py-0.5 text-[10px] text-[var(--vf-muted)]">
                      Full-Source Plan
                    </span>
                  )}
                </div>

                <h2 className="font-serif-display text-xl font-medium text-[var(--vf-text)] mt-1">
                  {plan.title}
                </h2>
                <p className="text-xs text-[var(--vf-muted)] mt-1 line-clamp-2 leading-relaxed">
                  {plan.description}
                </p>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-[11px] text-[var(--vf-muted)] mb-1">
                    <span>
                      {st.completedCount} / {plan.days.length} days
                    </span>
                    <span>{st.percentage}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[var(--vf-bg)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--vf-sage)] transition-all"
                      style={{ width: `${st.percentage}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Plan Workspace */}
        <div
          ref={workspaceRef}
          className="lg:col-span-7 rounded-3xl vf-card p-5 sm:p-8 space-y-6 scroll-mt-20"
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-[var(--vf-gold-soft)] px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-[var(--vf-text)]">
                {activePlan.category} • {activePlan.durationLabel}
              </span>
              {progress.started && (
                confirmReset ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        resetPlan(activePlan.id);
                        setConfirmReset(false);
                        showToast(`Reset ${activePlan.title}`);
                      }}
                      className="rounded-full bg-red-600 text-white px-3 py-1 text-xs font-medium"
                    >
                      Confirm Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="text-xs text-[var(--vf-muted)]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex items-center gap-1 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Progress
                  </button>
                )
              )}
            </div>

            <h2 className="font-serif-display text-3xl font-medium text-[var(--vf-text)]">
              {activePlan.title}
            </h2>
            <p className="text-sm text-[var(--vf-muted)] leading-relaxed">
              {activePlan.description}
            </p>

            {!fullCanonAvailable && !activePlan.includedInSample && (
              <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/55 p-3.5 text-xs text-[var(--vf-muted)] leading-relaxed">
                You are in Offline-Only mode with an external translation. Switch to{" "}
                <Link href="/settings" className="font-medium text-[var(--vf-forest)] underline">
                  Auto mode or World English Bible (WEB)
                </Link>{" "}
                in Settings to read all 1,189 chapters.
              </div>
            )}

            {/* Progress & Continue CTA */}
            <div className="rounded-2xl vf-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 flex-1">
                <div className="flex items-center justify-between text-xs text-[var(--vf-muted)]">
                  <span>
                    {progress.isCompleted
                      ? "Plan Completed"
                      : `Up next: Day ${nextDayObj.day} — ${nextDayObj.reference}`}
                  </span>
                  <span className="font-medium text-[var(--vf-text)]">
                    {progress.percentage}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[var(--vf-bg)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--vf-forest)] transition-all"
                    style={{ width: `${progress.percentage}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {!progress.started && (
                  <button
                    type="button"
                    onClick={() => {
                      startPlan(activePlan.id);
                      showToast(`Started ${activePlan.title}`);
                    }}
                    className="min-h-[42px] rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-4 py-2 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.98] transition-all"
                  >
                    Start Plan
                  </button>
                )}
                <Link
                  href={`/read?book=${nextDayObj.bookId}&chapter=${nextDayObj.chapter}&verse=${
                    nextDayObj.verse || 1
                  }`}
                  onClick={() => startPlan(activePlan.id)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2 text-xs font-medium hover:opacity-95 active:scale-[0.98] transition-all"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>
                    {progress.started
                      ? `Continue Day ${nextDayObj.day}`
                      : `Begin Day 1`}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Daily Checklist */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-medium uppercase tracking-wider text-[var(--vf-muted)]">
                Daily Readings
              </h3>
              {activePlan.isSeasonalAdvent && decemberDay && (
                <button
                  type="button"
                  onClick={() =>
                    todayDayRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/45 px-3 py-1 text-[11px] font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                >
                  <Sparkles className="h-3 w-3 text-[var(--vf-gold)]" />
                  <span>Jump to Today (Dec {decemberDay})</span>
                </button>
              )}
            </div>
            <div className="space-y-2">
              {activePlan.days.map((day) => {
                const done = progress.completedDays.includes(day.day);
                const isTodayAdvent = Boolean(
                  activePlan.isSeasonalAdvent && decemberDay && day.day === decemberDay
                );

                return (
                  <div
                    key={day.day}
                    ref={isTodayAdvent ? todayDayRef : undefined}
                    className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                      done
                        ? "border-[var(--vf-sage)]/45 bg-[var(--vf-sage-soft)]/45"
                        : isTodayAdvent
                        ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)]/45"
                        : "border-[var(--vf-border)] bg-[var(--vf-bg)]/50"
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          togglePlanDay(activePlan.id, day.day);
                          showToast(
                            done
                              ? `Unmarked Day ${day.day}`
                              : `Completed Day ${day.day}`
                          );
                        }}
                        aria-label={`Mark Day ${day.day} as ${done ? "incomplete" : "completed"}`}
                        aria-pressed={done}
                        className={`flex h-8 w-8 sm:h-6 sm:w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          done
                            ? "bg-[var(--vf-forest)] border-transparent text-[var(--vf-accent-text)]"
                            : "border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] hover:border-[var(--vf-gold)]"
                        }`}
                      >
                        {done && <Check className="h-3.5 w-3.5" />}
                      </button>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-[var(--vf-gold)]">
                            Day {day.day}
                          </span>
                          {isTodayAdvent && (
                            <span className="rounded-full bg-[var(--vf-gold)]/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--vf-text)]">
                              Today • Dec {decemberDay}
                            </span>
                          )}
                          <span
                            className={`text-sm font-medium ${
                              done
                                ? "line-through text-[var(--vf-muted)]"
                                : "text-[var(--vf-text)]"
                            }`}
                          >
                            {day.title}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--vf-muted)] mt-0.5">
                          {day.reference}
                        </p>
                        {day.reflection && (
                          <p className="text-xs text-[var(--vf-text-soft)] mt-1">
                            {day.reflection}
                          </p>
                        )}
                      </div>
                    </div>

                    <Link
                      href={`/read?book=${day.bookId}&chapter=${day.chapter}&verse=${
                        day.verse || 1
                      }`}
                      onClick={() => startPlan(activePlan.id)}
                      className="w-full sm:w-auto inline-flex min-h-[40px] sm:min-h-[34px] items-center justify-center shrink-0 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-4 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                    >
                      Read
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PlansPage() {
  return (
    <Suspense
      fallback={
        <div className="vf-container vf-page-shell space-y-6 sm:space-y-8 animate-pulse" aria-label="Loading reading plans">
          <div className="space-y-2">
            <div className="h-3 w-28 rounded bg-[var(--vf-surface)]" />
            <div className="h-9 w-52 rounded-lg bg-[var(--vf-surface)]" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="h-32 rounded-3xl vf-card" />
              ))}
            </div>
            <div className="lg:col-span-7 h-96 rounded-3xl vf-card" />
          </div>
        </div>
      }
    >
      <PlansContent />
    </Suspense>
  );
}
