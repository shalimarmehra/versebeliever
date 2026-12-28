"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Bookmark,
  Brain,
  CheckCircle2,
  Compass,
  Flame,
  Heart,
  HeartHandshake,
  History,
  Layers,
  Library,
  NotebookPen,
  Search,
  Users,
} from "lucide-react";
import DailyVerseCard from "@/components/discover/DailyVerseCard";
import DailyJesusNameCard from "@/components/discover/DailyJesusNameCard";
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
import { getLocalChapter, loadChapter } from "@/lib/bible/bibleProvider";
import { getTranslationMeta, resolveTranslationId } from "@/lib/bible/bibleTranslations";
import { DISCOVER_TOPICS } from "@/data/discoverCollections";
import { formatRelativeDate } from "@/lib/utils/verseKey";

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Peaceful afternoon";
  return "Quiet evening";
}

const HOME_QUICK_ROUTES = [
  { href: "/read", label: "Chapters", icon: BookOpen, tone: "text-[var(--vf-forest)]" },
  { href: "/moments", label: "Moments", icon: Layers, tone: "text-[var(--vf-gold)]" },
  { href: "/characters", label: "Characters", badge: "96", icon: Users, tone: "text-[var(--vf-forest)]" },
  { href: "/study", label: "Study", badge: "66", icon: Library, tone: "text-[var(--vf-gold)]" },
  { href: "/memorize", label: "Memorize", icon: Brain, tone: "text-[var(--vf-sage)]" },
  { href: "/prayers", label: "Prayers", icon: HeartHandshake, tone: "text-[var(--vf-gold)]" },
  { href: "/notes", label: "Notes", icon: NotebookPen, tone: "text-[var(--vf-forest)]" },
  { href: "/bookmarks", label: "Saved", icon: Bookmark, tone: "text-[var(--vf-gold)]" },
  { href: "/discover", label: "Discover", icon: Compass, tone: "text-[var(--vf-crimson)]" },
];

export default function HomePage() {
  const { openBookSelector, openSearch } = useAppShell();
  const { lastRead, history, completedChapters, streak, hydrated } =
    useReadingProgress();
  const { preferences } = useReadingPreferences();
  const { bookmarks } = useBookmarks();
  const { likedMoments } = useMomentLikes();
  const [loadedPreview, setLoadedPreview] = useState(null);
  const [mobileActivityTab, setMobileActivityTab] = useState("recent"); // "recent" | "saved"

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

  const featuredTopics = useMemo(() => DISCOVER_TOPICS.slice(0, 6), []);
  const recentSaved = useMemo(() => bookmarks.slice(0, 3), [bookmarks]);
  const recentHistory = useMemo(() => history.slice(0, 4), [history]);

  const renderRecentList = () =>
    recentHistory.length === 0 ? (
      <div className="my-auto py-3 text-xs text-[var(--vf-muted)] leading-relaxed">
        Your recently visited chapters will appear here as you read Scripture.
      </div>
    ) : (
      <div className="space-y-1.5">
        {recentHistory.map((item) => (
          <Link
            key={`${item.bookId}-${item.chapter}`}
            href={`/read?book=${item.bookId}&chapter=${item.chapter}&verse=${item.verse || 1}`}
            className="flex items-center justify-between rounded-xl px-3 py-2 bg-[var(--vf-bg)]/70 hover:bg-[var(--vf-surface)] transition-colors"
          >
            <span className="text-xs sm:text-sm font-medium text-[var(--vf-text)] truncate pr-2">
              {item.bookName} {item.chapter}
              <HindiReferenceTag bookId={item.bookId} chapter={item.chapter} />
            </span>
            <span className="text-[11px] text-[var(--vf-muted)] shrink-0">
              {formatRelativeDate(item.visitedAt)}
            </span>
          </Link>
        ))}
      </div>
    );

  const renderSavedList = () =>
    recentSaved.length === 0 ? (
      <div className="my-auto py-3 text-xs text-[var(--vf-muted)] leading-relaxed">
        Tap Bookmark on any verse or Daily Verse to keep favorites right here.
      </div>
    ) : (
      <div className="space-y-2">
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
              className="mt-1 line-clamp-2"
            />
          </Link>
        ))}
      </div>
    );

  return (
    <div className="vf-container vf-page-shell space-y-5 sm:space-y-8">
      {/* Compact Welcome Header, Search Launcher & Sanctuary Quick Bar */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--vf-muted)]">
              VerseBeliever
            </p>
            <h1 className="font-serif-display text-2xl sm:text-4xl font-medium tracking-tight text-[var(--vf-text)]">
              {hydrated ? getGreeting() : "Welcome"}
            </h1>
          </div>

          {/* Compact Rhythm Pills */}
          <div className="flex items-center gap-1.5">
            <Link
              href="/history"
              className="inline-flex items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2.5 py-1 text-[11px] sm:text-xs hover:border-[var(--vf-gold)] transition-colors"
            >
              <Flame className="h-3 w-3 text-[var(--vf-gold)]" />
              <span className="font-medium text-[var(--vf-text)]">{streak}d</span>
            </Link>
            <Link
              href="/history"
              className="inline-flex items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2.5 py-1 text-[11px] sm:text-xs hover:border-[var(--vf-gold)] transition-colors"
            >
              <CheckCircle2 className="h-3 w-3 text-[var(--vf-sage)]" />
              <span className="font-medium text-[var(--vf-text)]">{completedChapters.length}</span>
              <span className="hidden sm:inline text-[var(--vf-muted)]">ch</span>
            </Link>
            {hydrated && likedMoments.length > 0 && (
              <Link
                href="/bookmarks"
                className="inline-flex items-center gap-1 rounded-full border border-[var(--vf-crimson)]/35 bg-[var(--vf-crimson-soft)] px-2.5 py-1 text-[11px] sm:text-xs font-medium text-[var(--vf-crimson)]"
              >
                <Heart className="h-3 w-3" fill="currentColor" />
                <span>{likedMoments.length}</span>
              </Link>
            )}
          </div>
        </div>

        {/* One-Tap Search Launcher */}
        <button
          type="button"
          onClick={() => openSearch()}
          aria-label="Search Bible in English, Hindi, Hinglish, or reference"
          className="w-full flex items-center justify-between gap-2.5 rounded-2xl border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-3.5 py-2.5 text-left text-xs sm:text-sm text-[var(--vf-muted)] hover:border-[var(--vf-gold)] active:scale-[0.995] transition-all shadow-[var(--vf-shadow-soft)]"
        >
          <span className="inline-flex items-center gap-2.5 min-w-0">
            <Search className="h-4 w-4 text-[var(--vf-gold)] shrink-0" />
            <span className="truncate">
              Search verse, Hinglish (shanti, yuhanna), character, or topic...
            </span>
          </span>
          <kbd className="hidden sm:inline-block shrink-0 rounded-md bg-[var(--vf-surface)] px-2 py-0.5 text-[10px] font-mono text-[var(--vf-muted)]">
            ⌘K
          </kbd>
        </button>

        {/* Scrollable Quick Sanctuary Bar (1-row horizontal flick on mobile, wrap on desktop) */}
        <nav
          aria-label="Quick Sanctuary Routes"
          className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5 md:flex-wrap"
        >
          {HOME_QUICK_ROUTES.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="shrink-0 inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
              >
                <Icon className={`h-3.5 w-3.5 ${item.tone}`} />
                <span>{item.label}</span>
                {item.badge && (
                  <span className="text-[10px] text-[var(--vf-muted)]">{item.badge}</span>
                )}
              </Link>
            );
          })}
        </nav>
      </section>

      {/* Primary Hero: Verse of the Day + Compact Continue Reading */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        <div id="daily-verse" className="order-1 lg:order-2 lg:col-span-7 scroll-mt-20">
          <DailyVerseCard />
        </div>

        {/* Sleek Continue Reading Card */}
        <div className="order-2 lg:order-1 lg:col-span-5 rounded-3xl vf-card p-4 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--vf-sage)]">
                <BookOpen className="h-3.5 w-3.5" />
                Continue Reading
              </span>
              {lastRead.updatedAt && (
                <span className="text-[11px] text-[var(--vf-muted)]">
                  {formatRelativeDate(lastRead.updatedAt)}
                </span>
              )}
            </div>

            <div>
              <h2 className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--vf-text)]">
                {lastRead.bookName} {lastRead.chapter}
                {lastRead.verse > 1 ? `:${lastRead.verse}` : ""}
                <HindiReferenceTag
                  bookId={lastRead.bookId}
                  chapter={lastRead.chapter}
                  verse={lastRead.verse > 1 ? lastRead.verse : undefined}
                  className="text-base sm:text-lg font-normal ml-2"
                  prefix="· "
                />
              </h2>
              <p className="text-[11px] text-[var(--vf-muted)]">
                {currentPassagePreview?.translation || activeTxAbbr} · Continuous Scroll
              </p>
            </div>

            {currentPassagePreview?.preview && (
              <div className="space-y-1.5 pt-1">
                <p className="font-scripture-newsreader text-sm sm:text-base leading-relaxed text-[var(--vf-text-soft)] line-clamp-2 sm:line-clamp-3">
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

          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <Link
                href={`/read?book=${lastRead.bookId}&chapter=${lastRead.chapter}&verse=${
                  lastRead.verse || 1
                }`}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-3 py-2 text-xs font-medium hover:opacity-95 active:scale-[0.99] transition-all"
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0" />
                <span>Resume</span>
              </Link>
              <Link
                href="/moments"
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-[var(--vf-gold)]/55 bg-[var(--vf-gold-soft)] text-[var(--vf-text)] px-3 py-2 text-xs font-medium hover:border-[var(--vf-gold)] active:scale-[0.99] transition-all"
              >
                <Layers className="h-3.5 w-3.5 text-[var(--vf-gold)] shrink-0" />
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
              className="w-full inline-flex min-h-[36px] items-center justify-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)]/45 px-3 py-1.5 text-xs font-medium text-[var(--vf-text-soft)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
            >
              <span>Switch Book or Chapter</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      </section>

      {/* Daily Name of Jesus Devotional */}
      <DailyJesusNameCard />

      {/* Mobile Tabbed Recent & Saved Card (<md) */}
      <section className="md:hidden rounded-3xl vf-card p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div
            className="inline-flex rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] p-0.5 text-xs"
            role="tablist"
            aria-label="Recent activity or saved verses"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mobileActivityTab === "recent"}
              onClick={() => setMobileActivityTab("recent")}
              className={`rounded-full px-3 py-1 font-medium transition-colors ${
                mobileActivityTab === "recent"
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                  : "text-[var(--vf-muted)]"
              }`}
            >
              Recent
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobileActivityTab === "saved"}
              onClick={() => setMobileActivityTab("saved")}
              className={`rounded-full px-3 py-1 font-medium transition-colors ${
                mobileActivityTab === "saved"
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                  : "text-[var(--vf-muted)]"
              }`}
            >
              Saved ({bookmarks.length})
            </button>
          </div>

          <Link
            href={mobileActivityTab === "recent" ? "/history" : "/bookmarks"}
            className="text-xs font-medium text-[var(--vf-forest)] hover:underline"
          >
            View all →
          </Link>
        </div>

        {mobileActivityTab === "recent" ? renderRecentList() : renderSavedList()}
      </section>

      {/* Desktop 2-Column Recent Reading & Saved Verses (md+) */}
      <section className="hidden md:grid md:grid-cols-2 gap-4">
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
          {renderRecentList()}
        </div>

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
          {renderSavedList()}
        </div>
      </section>

      {/* Bible Characters Compact & Minimal Preview */}
      <BibleCharactersSection variant="home" />

      {/* Study Library & Growth Tools */}
      <SanctuaryToolsStrip />

      {/* Glorify the Name of Jesus & Words of the Cross */}
      <ExaltJesusSection variant="home" />

      {/* Names of God Quick Recognition & Memory Guide */}
      <NamesOfGodSection variant="home" />

      {/* Foundational Scripture: Ten Commandments */}
      <TenCommandmentsSection variant="home" />

      {/* Discover Scripture Preview */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-serif-display text-xl sm:text-2xl font-medium text-[var(--vf-text)]">
              Discover by Theme
            </h2>
            <p className="text-xs text-[var(--vf-muted)]">
              Curated Scripture passages for different seasons
            </p>
          </div>
          <Link
            href="/discover"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--vf-forest)] hover:underline shrink-0"
          >
            <Compass className="h-3.5 w-3.5" />
            <span>Explore All</span>
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3.5">
          {featuredTopics.map((topic) => (
            <Link
              key={topic.id}
              href={`/discover#${topic.id}`}
              className="group rounded-2xl vf-card vf-card-interactive p-3.5 sm:p-4 hover:border-[var(--vf-gold)] flex flex-col justify-between gap-2"
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <h3 className="font-serif-display text-lg sm:text-xl font-medium text-[var(--vf-text)]">
                    {topic.title}
                  </h3>
                  <ArrowRight className="h-3.5 w-3.5 text-[var(--vf-muted)] group-hover:translate-x-0.5 group-hover:text-[var(--vf-forest)] transition-all shrink-0" />
                </div>
                <p className="text-[11px] sm:text-xs text-[var(--vf-muted)] mt-0.5 line-clamp-2">
                  {topic.subtitle}
                </p>
              </div>
              <p className="text-[11px] text-[var(--vf-gold)] font-medium">
                {topic.verses.length} passages
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
