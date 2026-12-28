"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Compass,
  Copy,
  HeartHandshake,
  Image as ImageIcon,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import DailyVerseCard from "@/components/discover/DailyVerseCard";
import ExaltJesusSection from "@/components/discover/ExaltJesusSection";
import NamesOfGodSection from "@/components/discover/NamesOfGodSection";
import BibleCharactersSection from "@/components/discover/BibleCharactersSection";
import SanctuaryToolsStrip from "@/components/discover/SanctuaryToolsStrip";
import TenCommandmentsSection from "@/components/discover/TenCommandmentsSection";
import {
  DIFFICULT_MOMENTS,
  DISCOVER_TOPICS,
  INSPIRATIONAL_COLLECTIONS,
  POPULAR_VERSES,
} from "@/data/discoverCollections";
import { getHindiBookName } from "@/data/hindiBookNames";
import { getPassageFromDataset, loadPassage } from "@/lib/bible/bibleProvider";
import { matchesStudyQuery } from "@/lib/bible/studySearch";
import { getTranslationMeta, resolveTranslationId } from "@/lib/bible/bibleTranslations";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";
import { useAppShell } from "@/components/shared/AppContext";
import { HindiCompanionBlock, HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";
import { copyToClipboard } from "@/lib/utils/share";

const DISCOVER_SECTIONS = [
  { id: "all", label: "All Discover" },
  { id: "themes", label: "Themes" },
  { id: "moments", label: "Heavy Days" },
  { id: "popular", label: "Popular" },
  { id: "collections", label: "Collections" },
  { id: "jesus", label: "Jesus & Names" },
  { id: "study", label: "Study & People" },
];

export default function DiscoverPage() {
  const [activeSection, setActiveSection] = useState("all");
  const [selectedTopicId, setSelectedTopicId] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const { isBookmarked, toggleBookmark } = useBookmarks();
  const { preferences } = useReadingPreferences();
  const hydrated = useIsHydrated();
  const { openVerseCardModal, showToast } = useAppShell();
  const [livePassages, setLivePassages] = useState({});

  const activeTxId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });
  const activeTxMeta = getTranslationMeta(activeTxId);

  const passageKeyOf = (item) =>
    `${activeTxId}:${item.bookId}:${item.chapter}:${item.verse}:${item.endVerse || item.verse}`;

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    const allItems = [
      ...POPULAR_VERSES,
      ...DIFFICULT_MOMENTS.map((m) => m.passage),
      ...DISCOVER_TOPICS.flatMap((t) => t.verses),
    ];

    const resolveAll = async () => {
      const updates = {};
      await Promise.all(
        allItems.map(async (item) => {
          const k = `${activeTxId}:${item.bookId}:${item.chapter}:${item.verse}:${item.endVerse || item.verse}`;
          const res = await loadPassage(item, {
            translation: activeTxId,
            sourceMode: preferences.dataSourceMode || "auto",
          });
          if (res?.status === "ok") {
            updates[k] = res;
          }
        })
      );
      if (!cancelled && Object.keys(updates).length > 0) {
        setLivePassages((prev) => ({ ...prev, ...updates }));
      }
    };

    resolveAll();
    return () => {
      cancelled = true;
    };
  }, [activeTxId, hydrated, preferences.dataSourceMode]);

  const syncLookupTx = hydrated ? activeTxId : "ENGWEBP";
  const syncLookupOpts = {
    skipCustom: !hydrated,
    skipClientCache: !hydrated,
  };

  const resolveItemPassage = (item) =>
    livePassages[passageKeyOf(item)] ||
    getPassageFromDataset(item, syncLookupTx, syncLookupOpts) ||
    getPassageFromDataset(item, "ENGWEBP", syncLookupOpts);

  const q = searchQuery.trim();
  const hasSearch = q.length > 0;

  const resolvedPopular = useMemo(() => {
    return POPULAR_VERSES.map((item) => ({
      ...item,
      passage: resolveItemPassage(item),
    }))
      .filter((x) => x.passage)
      .filter((x) => {
        if (!hasSearch) return true;
        const hiName = getHindiBookName(x.bookId)?.name || "";
        return matchesStudyQuery(q, [x.tag, x.passage.reference, hiName, x.passage.text]);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTxId, hydrated, livePassages, hasSearch, q]);

  const resolvedMoments = useMemo(() => {
    return DIFFICULT_MOMENTS.map((m) => ({
      ...m,
      resolved: resolveItemPassage(m.passage),
    })).filter((item) => {
      if (!hasSearch) return true;
      const hiName = getHindiBookName(item.passage.bookId)?.name || "";
      return matchesStudyQuery(q, [
        item.moment,
        item.description,
        hiName,
        item.resolved?.reference,
        item.resolved?.text,
      ]);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTxId, hydrated, livePassages, hasSearch, q]);

  const filteredCollections = useMemo(() => {
    if (!hasSearch) return INSPIRATIONAL_COLLECTIONS;
    return INSPIRATIONAL_COLLECTIONS.filter((col) => {
      const hiName = getHindiBookName(col.bookId)?.name || "";
      return matchesStudyQuery(q, [col.title, col.subtitle, col.description, hiName]);
    });
  }, [hasSearch, q]);

  const visibleTopics = useMemo(() => {
    const base =
      selectedTopicId === "all" || hasSearch
        ? DISCOVER_TOPICS
        : DISCOVER_TOPICS.filter((t) => t.id === selectedTopicId);

    const topicOpts = {
      skipCustom: !hydrated,
      skipClientCache: !hydrated,
    };
    const topicTx = hydrated ? activeTxId : "ENGWEBP";

    return base
      .map((topic) => {
        const verses = topic.verses
          .map((v) => ({
            ...v,
            passage:
              livePassages[
                `${activeTxId}:${v.bookId}:${v.chapter}:${v.verse}:${v.endVerse || v.verse}`
              ] ||
              getPassageFromDataset(v, topicTx, topicOpts) ||
              getPassageFromDataset(v, "ENGWEBP", topicOpts),
          }))
          .filter((v) => v.passage)
          .filter((v) => {
            if (!hasSearch) return true;
            const hiName = getHindiBookName(v.bookId)?.name || "";
            return matchesStudyQuery(q, [
              topic.title,
              topic.subtitle,
              topic.description,
              hiName,
              v.passage.reference,
              v.passage.text,
            ]);
          });

        return { ...topic, resolvedVerses: verses };
      })
      .filter((t) => !hasSearch || t.resolvedVerses.length > 0);
  }, [activeTxId, hasSearch, hydrated, livePassages, q, selectedTopicId]);

  const handleSavePassage = (passage) => {
    const first = passage?.verses?.[0];
    if (!first) return;
    const saved = toggleBookmark(
      { ...first, text: passage.text, reference: passage.reference },
      { collectionId: "favorites" }
    );
    showToast(saved ? `Saved ${passage.reference}` : "Removed bookmark");
  };

  const renderVerseActions = (bookId, chapter, verse, passage) => {
    const firstKey = passage?.verses?.[0]?.key;
    const saved = firstKey ? isBookmarked(firstKey) : false;
    return (
      <div className="pt-2.5 border-t border-[var(--vf-border)]/70 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={saved}
            onClick={() => handleSavePassage(passage)}
            className={`inline-flex min-h-[34px] items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-all ${
              saved
                ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)] font-medium"
                : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5 text-[var(--vf-gold)]" fill={saved ? "currentColor" : "none"} />
            <span>{saved ? "Saved" : "Save"}</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              await copyToClipboard(`"${passage.text}" — ${passage.reference}`);
              showToast(`Copied ${passage.reference}`);
            }}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-2.5 py-1 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>Copy</span>
          </button>
          <button
            type="button"
            onClick={() => openVerseCardModal(passage.verses, passage.reference)}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-2.5 py-1 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            <span>Card</span>
          </button>
        </div>

        <Link
          href={`/read?book=${bookId}&chapter=${chapter}&verse=${verse}`}
          className="inline-flex min-h-[34px] items-center gap-1 text-xs font-medium text-[var(--vf-forest)] hover:underline"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Read</span>
        </Link>
      </div>
    );
  };

  const totalSearchMatches =
    resolvedMoments.length +
    resolvedPopular.length +
    filteredCollections.length +
    visibleTopics.reduce((sum, t) => sum + t.resolvedVerses.length, 0);

  const showSection = (sec) =>
    hasSearch ? false : activeSection === "all" || activeSection === sec;

  return (
    <div className="vf-container vf-page-shell space-y-6 sm:space-y-8">
      {/* Compact Header, Search & Section Filter */}
      <section className="rounded-3xl vf-card p-4 sm:p-6 space-y-3.5">
        <div className="space-y-1">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Home</span>
          </Link>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1 className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--vf-text)]">
              Discover Scripture
            </h1>
            <span className="text-xs text-[var(--vf-muted)]">
              {activeTxMeta?.abbreviation || "WEB"} + हिन्दी
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[var(--vf-muted)] max-w-xl">
            Curated verses for peace, heavy days, wisdom, Bible characters, and deeper study.
          </p>
        </div>

        {/* Bilingual / Hinglish Search */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--vf-muted)]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search curated Discover passages"
            placeholder="Search by theme, need, English/Hindi book, or Hinglish (shanti, dar mat, prem)..."
            className="w-full min-h-[40px] rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-bg)] pl-10 pr-9 py-1.5 text-sm text-[var(--vf-text)] placeholder:text-[var(--vf-muted)] focus:outline-none focus:border-[var(--vf-gold)]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Single-Row Section Tabs */}
        {!hasSearch && (
          <div
            className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5"
            role="tablist"
            aria-label="Discover sections"
          >
            {DISCOVER_SECTIONS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                role="tab"
                aria-selected={activeSection === sec.id}
                onClick={() => setActiveSection(sec.id)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  activeSection === sec.id
                    ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                    : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                {sec.label}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Search Empty State */}
      {hasSearch && totalSearchMatches === 0 && (
        <section className="rounded-3xl vf-card p-8 text-center space-y-3">
          <Compass className="h-7 w-7 text-[var(--vf-gold)] mx-auto" />
          <h2 className="font-serif-display text-2xl text-[var(--vf-text)]">
            No curated passages matched &ldquo;{searchQuery}&rdquo;
          </h2>
          <p className="text-xs sm:text-sm text-[var(--vf-muted)] max-w-md mx-auto">
            Try keywords like peace, strength, prayer, weary, John, or Hinglish concepts like shanti or vishwas.
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-1.5 text-xs font-medium"
          >
            Reset Search
          </button>
        </section>
      )}

      {/* Daily Verse (shown cleanly at top when viewing All without search) */}
      {!hasSearch && activeSection === "all" && <DailyVerseCard />}

      {/* Difficult Moments (Filtered or Section) */}
      {(showSection("moments") || (hasSearch && resolvedMoments.length > 0)) && (
        <section className="space-y-3.5">
          <div className="flex items-center gap-2">
            <HeartHandshake className="h-5 w-5 text-[var(--vf-sage)]" />
            <div>
              <h2 className="font-serif-display text-xl sm:text-2xl font-medium text-[var(--vf-text)]">
                Scripture for Heavy Days
              </h2>
              <p className="text-xs text-[var(--vf-muted)]">
                Quiet companions when exhausted, anxious, or uncertain
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {resolvedMoments.map((item) => (
              <article
                key={item.id}
                className="rounded-3xl vf-card p-4 sm:p-5 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div>
                    <h3 className="font-serif-display text-lg sm:text-xl font-medium text-[var(--vf-text)]">
                      {item.moment}
                    </h3>
                    <p className="text-xs text-[var(--vf-muted)] mt-0.5">{item.description}</p>
                  </div>
                  {item.resolved && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-xs font-semibold text-[var(--vf-forest)] block">
                        {item.resolved.reference}
                        <HindiReferenceTag
                          bookId={item.passage.bookId}
                          chapter={item.passage.chapter}
                          verse={item.passage.verse}
                          endVerse={item.passage.endVerse}
                        />
                      </span>
                      <blockquote className="font-scripture-newsreader text-base leading-relaxed text-[var(--vf-text)]">
                        &ldquo;{item.resolved.text}&rdquo;
                      </blockquote>
                      <HindiCompanionBlock
                        bookId={item.passage.bookId}
                        chapter={item.passage.chapter}
                        verse={item.passage.verse}
                        endVerse={item.passage.endVerse}
                        primaryTranslationId={activeTxId}
                        showReference={false}
                        compact
                      />
                    </div>
                  )}
                </div>

                {item.resolved &&
                  renderVerseActions(
                    item.chapterLink.bookId,
                    item.chapterLink.chapter,
                    item.passage.verse,
                    item.resolved
                  )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Themes Directory (Filtered or Section) */}
      {(showSection("themes") || (hasSearch && visibleTopics.length > 0)) && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-serif-display text-xl sm:text-2xl font-medium text-[var(--vf-text)]">
                Explore by Theme
              </h2>
              <p className="text-xs text-[var(--vf-muted)]">
                Peace, Hope, Love, Faith, Wisdom, Gratitude, Prayer, Forgiveness &amp; Strength
              </p>
            </div>
          </div>

          {!hasSearch && (
            <div className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5">
              <button
                type="button"
                aria-pressed={selectedTopicId === "all"}
                onClick={() => setSelectedTopicId("all")}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  selectedTopicId === "all"
                    ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/65 text-[var(--vf-text)]"
                    : "border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                All Themes
              </button>
              {DISCOVER_TOPICS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={selectedTopicId === t.id}
                  onClick={() => setSelectedTopicId(t.id)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    selectedTopicId === t.id
                      ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/65 text-[var(--vf-text)]"
                      : "border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {t.title}
                </button>
              ))}
            </div>
          )}

          <div className="space-y-5">
            {visibleTopics.map((topic) => (
              <div
                key={topic.id}
                id={topic.id}
                className="rounded-3xl vf-card p-4 sm:p-6 space-y-4 scroll-mt-24"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--vf-gold)]">
                      <Sparkles className="h-3 w-3" />
                      {topic.subtitle}
                    </span>
                    <h3 className="font-serif-display text-xl sm:text-2xl font-medium text-[var(--vf-text)]">
                      {topic.title}
                    </h3>
                  </div>
                  <p className="text-xs text-[var(--vf-muted)] max-w-sm">{topic.description}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {topic.resolvedVerses.map(({ bookId, chapter, verse, endVerse, passage }) => (
                    <div
                      key={passage.reference}
                      className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 p-3.5 sm:p-4 flex flex-col justify-between space-y-2.5"
                    >
                      <div className="space-y-1.5">
                        <span className="text-xs font-semibold text-[var(--vf-forest)] block">
                          {passage.reference}
                          <HindiReferenceTag
                            bookId={bookId}
                            chapter={chapter}
                            verse={verse}
                            endVerse={endVerse}
                          />
                        </span>
                        <p className="font-scripture-newsreader text-[15px] leading-relaxed text-[var(--vf-text)]">
                          &ldquo;{passage.text}&rdquo;
                        </p>
                        <HindiCompanionBlock
                          bookId={bookId}
                          chapter={chapter}
                          verse={verse}
                          endVerse={endVerse}
                          primaryTranslationId={activeTxId}
                          showReference={false}
                          compact
                        />
                      </div>
                      {renderVerseActions(bookId, chapter, verse, passage)}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Popular Verses */}
      {(showSection("popular") || (hasSearch && resolvedPopular.length > 0)) && (
        <section className="space-y-3.5">
          <div>
            <h2 className="font-serif-display text-xl sm:text-2xl font-medium text-[var(--vf-text)]">
              Beloved &amp; Popular Verses
            </h2>
            <p className="text-xs text-[var(--vf-muted)]">
              Frequently revisited passages ({activeTxMeta?.abbreviation || "WEB"})
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {resolvedPopular.map(({ bookId, chapter, verse, tag, passage }) => (
              <article
                key={passage.reference}
                className="rounded-3xl vf-card p-4 sm:p-5 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[var(--vf-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--vf-muted)]">
                      {tag}
                    </span>
                    <span className="text-xs font-semibold text-[var(--vf-forest)]">
                      {passage.reference}
                      <HindiReferenceTag bookId={bookId} chapter={chapter} verse={verse} />
                    </span>
                  </div>
                  <p className="font-scripture-newsreader text-base leading-relaxed text-[var(--vf-text)]">
                    &ldquo;{passage.text}&rdquo;
                  </p>
                  <HindiCompanionBlock
                    bookId={bookId}
                    chapter={chapter}
                    verse={verse}
                    primaryTranslationId={activeTxId}
                    showReference={false}
                    compact
                  />
                </div>
                {renderVerseActions(bookId, chapter, verse, passage)}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Inspirational Collections */}
      {(showSection("collections") || (hasSearch && filteredCollections.length > 0)) && (
        <section className="space-y-3.5">
          <div>
            <h2 className="font-serif-display text-xl sm:text-2xl font-medium text-[var(--vf-text)]">
              Inspirational Reading Collections
            </h2>
            <p className="text-xs text-[var(--vf-muted)]">
              Multi-chapter stretches for calm continuous reading
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredCollections.map((col) => (
              <Link
                key={col.id}
                href={`/read?book=${col.bookId}&chapter=${col.chapter}&verse=${col.verse}`}
                className="group rounded-3xl vf-card vf-card-interactive p-4 sm:p-5 hover:border-[var(--vf-gold)] flex flex-col justify-between gap-3"
              >
                <div>
                  <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--vf-gold)]">
                    {col.subtitle}
                  </span>
                  <h3 className="font-serif-display text-xl font-medium text-[var(--vf-text)] mt-0.5">
                    {col.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--vf-muted)] mt-1 leading-relaxed">
                    {col.description}
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--vf-forest)]">
                  <span>Open in Reader</span>
                  <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Jesus Exalted & Names of LORD */}
      {showSection("jesus") && (
        <div className="space-y-6">
          <ExaltJesusSection variant="discover" />
          <NamesOfGodSection variant="discover" />
        </div>
      )}

      {/* Study Library, Bible Characters & Ten Commandments */}
      {showSection("study") && (
        <div className="space-y-6">
          <SanctuaryToolsStrip />
          <BibleCharactersSection variant="discover" />
          <TenCommandmentsSection variant="discover" />
        </div>
      )}
    </div>
  );
}
