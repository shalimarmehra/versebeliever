"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Bookmark,
  CalendarDays,
  CheckCircle2,
  Compass,
  Flame,
  Heart,
  History,
  Layers,
  Play,
  Sparkles,
  Trophy,
} from "lucide-react";
import DailyVerseCard from "@/components/discover/DailyVerseCard";
import DailyJesusNameCard from "@/components/discover/DailyJesusNameCard";
import AdventWreath from "@/components/discover/AdventWreath";
import CompetitionHomeSpotlight from "@/components/competition/CompetitionHomeSpotlight";
import NativityStorySection from "@/components/discover/NativityStorySection";
import NamesOfGodSection from "@/components/discover/NamesOfGodSection";
import ExaltJesusSection from "@/components/discover/ExaltJesusSection";
import BibleCharactersSection from "@/components/discover/BibleCharactersSection";
import SanctuaryToolsStrip from "@/components/discover/SanctuaryToolsStrip";
import TenCommandmentsSection from "@/components/discover/TenCommandmentsSection";
import { HindiCompanionBlock, HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";
import { useAppShell } from "@/components/shared/AppContext";
import { useReadingProgress } from "@/hooks/useReadingProgress";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useMomentLikes } from "@/hooks/useMomentLikes";
import { useReadingPlans } from "@/hooks/useReadingPlans";
import { getLocalChapter, loadChapter } from "@/lib/bible/bibleProvider";
import { getTranslationMeta, resolveTranslationId } from "@/lib/bible/bibleTranslations";
import { READING_PLANS } from "@/data/readingPlans";
import { DISCOVER_TOPICS } from "@/data/discoverCollections";
import { getNextLastSundayOfJanuary } from "@/data/competitionVerses";
import { formatRelativeDate } from "@/lib/utils/verseKey";

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Peaceful afternoon";
  return "Quiet evening";
}

export default function HomePage() {
  const { openBookSelector } = useAppShell();
  const { lastRead, history, completedChapters, streak, hydrated } =
    useReadingProgress();
  const { preferences } = useReadingPreferences();
  const { bookmarks } = useBookmarks();
  const { likedMoments } = useMomentLikes();
  const { activePlanId, getPlanProgress } = useReadingPlans();
  const [loadedPreview, setLoadedPreview] = useState(null);

  const activeTxId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });
  const activeTxAbbr = getTranslationMeta(activeTxId)?.abbreviation || "WEB";

  const syncPassagePreview = useMemo(() => {
    const lookupTx = hydrated ? activeTxId : "ENGWEBP";
    const lookupOpts = {
      skipCustom: !hydrated,
      skipClientCache: !hydrated,
    };
    const ch =
      getLocalChapter(lastRead.bookId, lastRead.chapter, lookupTx, lookupOpts) ||
      getLocalChapter(lastRead.bookId, lastRead.chapter, "ENGWEBP", lookupOpts);
    if (!ch) return null;
    const targetVerse =
      ch.verses.find((v) => v.verse === (lastRead.verse || 1)) || ch.verses[0];
    return {
      chapterCount: ch.verses.length,
      preview: targetVerse?.text || "",
      translation: ch.translation || activeTxAbbr,
    };
  }, [activeTxAbbr, activeTxId, hydrated, lastRead.bookId, lastRead.chapter, lastRead.verse]);

  const previewSig = `${activeTxId}:${lastRead.bookId}:${lastRead.chapter}:${lastRead.verse || 1}`;
  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    loadChapter(lastRead.bookId, lastRead.chapter, {
      translation: activeTxId,
      sourceMode: preferences.dataSourceMode || "auto",
    }).then((res) => {
      if (cancelled || res?.status !== "ok") return;
      const targetVerse =
        res.verses.find((v) => v.verse === (lastRead.verse || 1)) || res.verses[0];
      setLoadedPreview({
        signature: previewSig,
        chapterCount: res.verses.length,
        preview: targetVerse?.text || "",
        translation: res.translation || activeTxAbbr,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [activeTxAbbr, activeTxId, hydrated, lastRead.bookId, lastRead.chapter, lastRead.verse, preferences.dataSourceMode, previewSig]);

  const currentPassagePreview =
    loadedPreview?.signature === previewSig ? loadedPreview : syncPassagePreview;

  const activePlan = useMemo(() => {
    return (
      READING_PLANS.find((p) => p.id === activePlanId) || READING_PLANS[0]
    );
  }, [activePlanId]);

  const activePlanStatus = useMemo(
    () => getPlanProgress(activePlan.id, activePlan.days.length),
    [activePlan, getPlanProgress]
  );

  const featuredTopics = useMemo(() => DISCOVER_TOPICS.slice(0, 6), []);
  const recentSaved = useMemo(() => bookmarks.slice(0, 3), [bookmarks]);
  const recentHistory = useMemo(() => history.slice(0, 4), [history]);

  const decemberAdvent = useMemo(() => {
    if (!hydrated) return null;
    const now = new Date();
    if (now.getMonth() !== 11) return null;
    const dom = now.getDate();
    const adventPlan = READING_PLANS.find((p) => p.id === "advent-christmas-25");
    if (!adventPlan) return null;
    const clampedDay = Math.min(25, Math.max(1, dom));
    const todayReading =
      adventPlan.days.find((d) => d.day === clampedDay) || adventPlan.days[0];
    const daysLeft = Math.max(0, 25 - dom);
    let badgeText = `${daysLeft} ${daysLeft === 1 ? "day" : "days"} until Christmas`;
    if (dom === 24) badgeText = "Christmas Eve";
    if (dom === 25) badgeText = "Merry Christmas";
    if (dom > 25) badgeText = "Christmas Season";
    return {
      dom,
      clampedDay,
      badgeText,
      todayReading,
    };
  }, [hydrated]);

  return (
    <div className="vf-container vf-page-shell space-y-7 sm:space-y-10">
      {/* Calm Welcome Header */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3.5">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-[var(--vf-muted)]">
              VerseBeliever Sanctuary
            </p>
            <h1 className="font-serif-display text-3xl sm:text-4xl font-medium tracking-tight text-[var(--vf-text)] mt-1">
              {hydrated ? getGreeting() : "Welcome"}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--vf-muted)] mt-1 max-w-xl">
              Take an unhurried moment to read, reflect, and prepare Scripture in English &amp; हिन्दी.
            </p>
          </div>

          {/* Reading Rhythm Summary & Competition Countdown Badge */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <Link
              href="/competition"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vf-gold)]/55 bg-[var(--vf-gold-soft)]/60 px-3 py-1.5 text-[11px] sm:text-xs hover:border-[var(--vf-gold)] transition-colors"
            >
              <Trophy className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              <span className="font-medium text-[var(--vf-text)]">
                Competition
                {hydrated ? ` · ${getNextLastSundayOfJanuary().daysLeft}d` : ""}
              </span>
            </Link>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-1.5 text-[11px] sm:text-xs">
              <Flame className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              <span className="font-medium text-[var(--vf-text)]">
                {streak}d
              </span>
              <span className="text-[var(--vf-muted)]">rhythm</span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-1.5 text-[11px] sm:text-xs">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
              <span className="font-medium text-[var(--vf-text)]">
                {completedChapters.length}
              </span>
              <span className="text-[var(--vf-muted)]">chapters</span>
            </div>
            {hydrated && likedMoments.length > 0 && (
              <Link
                href="/bookmarks"
                className="inline-flex items-center gap-1 rounded-full border border-[var(--vf-crimson)]/35 bg-[var(--vf-crimson-soft)] px-3 py-1.5 text-[11px] sm:text-xs font-medium text-[var(--vf-crimson)] hover:opacity-90 transition-opacity"
              >
                <Heart className="h-3 w-3" fill="currentColor" />
                <span>{likedMoments.length}</span>
              </Link>
            )}
          </div>
        </div>

        {/* Mobile First Quick-Access Thumb Grid (easy 1-tap navigation on phones) */}
        <div className="grid grid-cols-4 gap-2 lg:hidden">
          <Link
            href="#daily-verse"
            className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-[var(--vf-gold)]/45 bg-[var(--vf-gold-soft)]/55 px-1.5 py-2.5 text-center active:scale-95 transition-transform"
          >
            <Sparkles className="h-4 w-4 text-[var(--vf-gold)]" />
            <span className="text-[11px] font-semibold text-[var(--vf-text)] leading-tight">
              Daily Verse
            </span>
          </Link>
          <Link
            href="/competition"
            className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-1.5 py-2.5 text-center active:scale-95 transition-transform"
          >
            <Trophy className="h-4 w-4 text-[var(--vf-gold)]" />
            <span className="text-[11px] font-semibold text-[var(--vf-text)] leading-tight">
              Comp Prep
            </span>
          </Link>
          <Link
            href="/reels"
            className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-[var(--vf-crimson)]/35 bg-[var(--vf-crimson-soft)]/70 px-1.5 py-2.5 text-center active:scale-95 transition-transform"
          >
            <Play className="h-4 w-4 text-[var(--vf-crimson)]" />
            <span className="text-[11px] font-semibold text-[var(--vf-text)] leading-tight">
              Jesus Reels
            </span>
          </Link>
          <Link
            href="/read"
            className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-1.5 py-2.5 text-center active:scale-95 transition-transform"
          >
            <BookOpen className="h-4 w-4 text-[var(--vf-forest)]" />
            <span className="text-[11px] font-semibold text-[var(--vf-text)] leading-tight">
              Chapters
            </span>
          </Link>
        </div>
      </section>

      {/* Primary Hero: Verse of the Day FIRST on mobile (order-1), Continue Reading alongside */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-stretch">
        {/* Deterministic Verse of the Day (English + हिन्दी) */}
        <div id="daily-verse" className="order-1 lg:order-2 lg:col-span-7 scroll-mt-20">
          <DailyVerseCard />
        </div>

        {/* Continue Reading Card */}
        <div className="order-2 lg:order-1 lg:col-span-5 rounded-3xl vf-card p-5 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-5">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-[var(--vf-sage)]">
                <BookOpen className="h-3.5 w-3.5" />
                Continue Reading
              </span>
              {lastRead.updatedAt && (
                <span className="text-xs text-[var(--vf-muted)]">
                  {formatRelativeDate(lastRead.updatedAt)}
                </span>
              )}
            </div>

            <h2 className="font-serif-display text-3xl font-medium text-[var(--vf-text)]">
              {lastRead.bookName} {lastRead.chapter}
              {lastRead.verse > 1 ? `:${lastRead.verse}` : ""}
              <HindiReferenceTag
                bookId={lastRead.bookId}
                chapter={lastRead.chapter}
                verse={lastRead.verse > 1 ? lastRead.verse : undefined}
                className="text-lg font-normal block mt-0.5"
                prefix=""
              />
            </h2>

            <p className="text-xs text-[var(--vf-muted)] mt-1">
              {currentPassagePreview?.translation || activeTxAbbr} • Continuous Scroll Reader
            </p>

            {currentPassagePreview?.preview && (
              <div className="mt-5 space-y-2">
                <p className="font-scripture-newsreader text-base leading-relaxed text-[var(--vf-text-soft)] line-clamp-3">
                  &ldquo;{currentPassagePreview.preview}&rdquo;
                </p>
                <HindiCompanionBlock
                  bookId={lastRead.bookId}
                  chapter={lastRead.chapter}
                  verse={lastRead.verse || 1}
                  primaryTranslationId={activeTxId}
                  showReference={false}
                  compact
                  className="line-clamp-2"
                />
              </div>
            )}
          </div>

          <div className="mt-7 space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href={`/read?book=${lastRead.bookId}&chapter=${lastRead.chapter}&verse=${
                  lastRead.verse || 1
                }`}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-3 py-2.5 text-xs sm:text-sm font-medium hover:opacity-95 active:scale-[0.99] transition-all"
              >
                <BookOpen className="h-4 w-4 shrink-0" />
                <span>Chapters</span>
              </Link>
              <Link
                href="/moments"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[var(--vf-gold)]/55 bg-[var(--vf-gold-soft)] text-[var(--vf-text)] px-3 py-2.5 text-xs sm:text-sm font-medium hover:border-[var(--vf-gold)] active:scale-[0.99] transition-all"
              >
                <Layers className="h-4 w-4 text-[var(--vf-gold)] shrink-0" />
                <span>Moments</span>
              </Link>
            </div>

            <button
              type="button"
              onClick={() =>
                openBookSelector({
                  bookId: lastRead.bookId,
                  chapter: lastRead.chapter,
                })
              }
              className="w-full inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)]/55 px-3 py-2 text-xs font-medium text-[var(--vf-text-soft)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
            >
              <span>Switch Book or Chapter</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Daily Name of Jesus Devotional & Reels Launch */}
      <DailyJesusNameCard />

      {/* Bible Verse Competition Glimpse + Direct Mode Shortcuts */}
      <CompetitionHomeSpotlight />

      {/* Subtle December Advent & Christmas Countdown Banner */}
      {decemberAdvent && (
        <section
          aria-label="Advent and Christmas Countdown"
          className="relative overflow-hidden rounded-3xl border border-[var(--vf-gold)]/55 bg-gradient-to-br from-[var(--vf-surface-elevated)] via-[var(--vf-surface)]/85 to-[var(--vf-gold-soft)]/75 p-5 sm:p-7 shadow-[var(--vf-shadow-soft)] space-y-5"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full bg-[var(--vf-gold-soft)] blur-2xl opacity-75"
          />
          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--vf-crimson-soft)] border border-[var(--vf-crimson)]/35 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-crimson)]">
                  <Sparkles className="vf-star-twinkle h-3 w-3 text-[var(--vf-gold)]" />
                  Advent Day {decemberAdvent.clampedDay} of 25
                </span>
                <span className="text-xs font-medium text-[var(--vf-forest)]">
                  {decemberAdvent.badgeText}
                </span>
              </div>
              <h2 className="font-serif-display text-xl sm:text-2xl font-medium text-[var(--vf-text)]">
                Today’s Advent Reading: {decemberAdvent.todayReading.title} ({decemberAdvent.todayReading.reference}
                <HindiReferenceTag
                  bookId={decemberAdvent.todayReading.bookId}
                  chapter={decemberAdvent.todayReading.chapter}
                  verse={decemberAdvent.todayReading.verse}
                />
                )
              </h2>
              {decemberAdvent.todayReading.reflection && (
                <p className="text-xs sm:text-sm text-[var(--vf-muted)] max-w-2xl leading-relaxed">
                  {decemberAdvent.todayReading.reflection}
                </p>
              )}
            </div>

            <AdventWreath dayOfMonth={decemberAdvent.dom} />
          </div>

          <div className="relative grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <Link
              href={`/read?book=${decemberAdvent.todayReading.bookId}&chapter=${decemberAdvent.todayReading.chapter}&verse=${decemberAdvent.todayReading.verse || 1}`}
              className="col-span-2 sm:col-span-1 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-2 text-xs font-medium hover:opacity-95 active:scale-[0.98] transition-all"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Read Today’s Passage</span>
            </Link>
            <Link
              href="/plans?plan=advent-christmas-25"
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
            >
              <CalendarDays className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              <span>Advent Plan</span>
            </Link>
            <Link
              href="/discover#nativity"
              className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-full border border-[var(--vf-border)] px-3.5 py-2 text-xs font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
            >
              <span>Nativity Story</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      )}

      {/* Reading Plans & Recent Reading */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Featured / Active Reading Plan */}
        <div className="lg:col-span-6 rounded-3xl vf-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-[var(--vf-gold)]">
                <Sparkles className="h-3.5 w-3.5" />
                {activePlanStatus.started ? "Active Reading Plan" : "Suggested Plan"}
              </span>
              <Link
                href="/plans"
                className="text-xs font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              >
                All Plans →
              </Link>
            </div>

            <h3 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
              {activePlan.title}
            </h3>
            <p className="text-sm text-[var(--vf-muted)] mt-1.5 leading-relaxed">
              {activePlan.description}
            </p>

            {/* Subtle progress bar */}
            <div className="mt-5">
              <div className="flex items-center justify-between text-xs text-[var(--vf-muted)] mb-1.5">
                <span>
                  Day {activePlanStatus.nextDay} of {activePlan.days.length}
                </span>
                <span>{activePlanStatus.percentage}% completed</span>
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--vf-surface)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--vf-sage)] transition-all duration-300"
                  style={{ width: `${activePlanStatus.percentage}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-[var(--vf-border)] flex items-center justify-between gap-3">
            <span className="text-xs text-[var(--vf-muted)]">
              Next:{" "}
              <strong className="font-medium text-[var(--vf-text)]">
                {activePlan.days[activePlanStatus.nextDay - 1]?.reference}
              </strong>
            </span>
            <Link
              href={`/plans?plan=${activePlan.id}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--vf-forest-soft)] text-[var(--vf-forest)] px-4 py-2 text-xs font-medium hover:bg-[var(--vf-forest)] hover:text-[var(--vf-accent-text)] transition-colors"
            >
              <span>{activePlanStatus.started ? "Continue Plan" : "Begin Plan"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Recent Reading & Saved Verses */}
        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Recent Chapters */}
          <div className="rounded-3xl vf-card p-5 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.12em] text-[var(--vf-muted)]">
                <History className="h-3.5 w-3.5" />
                Recent Reading
              </span>
              <Link
                href="/history"
                className="text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              >
                History
              </Link>
            </div>

            {recentHistory.length === 0 ? (
              <div className="my-auto py-4 text-xs text-[var(--vf-muted)] leading-relaxed">
                Your recently visited chapters will appear here as you read through Scripture.
              </div>
            ) : (
              <div className="space-y-2">
                {recentHistory.map((item) => (
                  <Link
                    key={`${item.bookId}-${item.chapter}`}
                    href={`/read?book=${item.bookId}&chapter=${item.chapter}&verse=${item.verse || 1}`}
                    className="flex items-center justify-between rounded-xl px-3 py-2 bg-[var(--vf-bg)]/70 hover:bg-[var(--vf-surface)] transition-colors"
                  >
                    <span className="text-sm font-medium text-[var(--vf-text)]">
                      {item.bookName} {item.chapter}
                      <HindiReferenceTag bookId={item.bookId} chapter={item.chapter} />
                    </span>
                    <span className="text-[11px] text-[var(--vf-muted)]">
                      {formatRelativeDate(item.visitedAt)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Saved Bookmarks */}
          <div className="rounded-3xl vf-card p-5 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.12em] text-[var(--vf-muted)]">
                <Bookmark className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
                Saved Verses
              </span>
              <Link
                href="/bookmarks"
                className="text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              >
                View all
              </Link>
            </div>

            {recentSaved.length === 0 ? (
              <div className="my-auto py-4 text-xs text-[var(--vf-muted)] leading-relaxed">
                Select any verse while reading—or tap Bookmark on today&apos;s Daily Verse—to keep it here.
              </div>
            ) : (
              <div className="space-y-2.5">
                {recentSaved.map((bm) => (
                  <Link
                    key={bm.id}
                    href={`/read?book=${bm.bookId}&chapter=${bm.chapter}&verse=${bm.verse}`}
                    className="block rounded-xl p-2.5 bg-[var(--vf-bg)]/70 hover:bg-[var(--vf-surface)] transition-colors"
                  >
                    <span className="text-xs font-semibold text-[var(--vf-forest)] block">
                      {bm.reference}
                      <HindiReferenceTag bookId={bm.bookId} chapter={bm.chapter} verse={bm.verse} />
                    </span>
                    <p className="mt-0.5 text-xs text-[var(--vf-text-soft)] line-clamp-2 font-scripture-newsreader">
                      {bm.text}
                    </p>
                    <HindiCompanionBlock
                      bookId={bm.bookId}
                      chapter={bm.chapter}
                      verse={bm.verse}
                      primaryTranslationId={bm.translationId || bm.translation}
                      showReference={false}
                      compact
                      className="mt-1.5"
                    />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Seasonal Christmas & Advent Readings */}
      <NativityStorySection variant="home" />

      {/* Glorify the Name of Jesus & Words of the Cross */}
      <ExaltJesusSection variant="home" />

      {/* Names of God Quick Recognition & Memory Guide */}
      <NamesOfGodSection variant="home" />

      {/* Study & Growth Sanctuary Quick Links */}
      <SanctuaryToolsStrip />

      {/* Bible Characters Systematic Preview */}
      <BibleCharactersSection variant="home" />

      {/* Foundational Scripture: Ten Commandments */}
      <TenCommandmentsSection variant="home" />

      {/* Discover Scripture Preview */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
              Discover by Theme
            </h2>
            <p className="text-xs text-[var(--vf-muted)] mt-0.5">
              Curated Scripture passages for quiet reflection and different seasons
            </p>
          </div>
          <Link
            href="/discover"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--vf-forest)] hover:underline"
          >
            <Compass className="h-3.5 w-3.5" />
            Explore Discover
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {featuredTopics.map((topic) => (
            <Link
              key={topic.id}
              href={`/discover#${topic.id}`}
              className="group rounded-2xl vf-card vf-card-interactive p-5 hover:border-[var(--vf-gold)]"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
                  {topic.title}
                </h3>
                <ArrowRight className="h-4 w-4 text-[var(--vf-muted)] group-hover:translate-x-0.5 group-hover:text-[var(--vf-forest)] transition-all" />
              </div>
              <p className="text-xs text-[var(--vf-muted)] mt-1">{topic.subtitle}</p>
              <p className="text-xs text-[var(--vf-gold)] mt-3 font-medium">
                {topic.verses.length} curated passages
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
