"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Compass,
  Copy,
  HeartHandshake,
  Image as ImageIcon,
  Sparkles,
} from "lucide-react";
import DailyVerseCard from "@/components/discover/DailyVerseCard";
import NativityStorySection from "@/components/discover/NativityStorySection";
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
import { getPassageFromDataset, loadPassage } from "@/lib/bible/bibleProvider";
import { getTranslationMeta, resolveTranslationId } from "@/lib/bible/bibleTranslations";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";
import { useAppShell } from "@/components/shared/AppContext";
import { HindiCompanionBlock, HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";
import { copyToClipboard } from "@/lib/utils/share";

export default function DiscoverPage() {
  const [selectedTopicId, setSelectedTopicId] = useState("all");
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

  // Hydrate passages via centralized Bible service so non-local/full translations stay accurate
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

  const resolvedPopular = POPULAR_VERSES.map((item) => ({
    ...item,
    passage: resolveItemPassage(item),
  })).filter((x) => x.passage);

  const resolvedMoments = DIFFICULT_MOMENTS.map((m) => ({
    ...m,
    resolved: resolveItemPassage(m.passage),
  }));

  const visibleTopics = useMemo(() => {
    const base =
      selectedTopicId === "all"
        ? DISCOVER_TOPICS
        : DISCOVER_TOPICS.filter((t) => t.id === selectedTopicId);

    const topicOpts = {
      skipCustom: !hydrated,
      skipClientCache: !hydrated,
    };
    const topicTx = hydrated ? activeTxId : "ENGWEBP";

    return base.map((topic) => ({
      ...topic,
      resolvedVerses: topic.verses
        .map((v) => ({
          ...v,
          passage:
            livePassages[`${activeTxId}:${v.bookId}:${v.chapter}:${v.verse}:${v.endVerse || v.verse}`] ||
            getPassageFromDataset(v, topicTx, topicOpts) ||
            getPassageFromDataset(v, "ENGWEBP", topicOpts),
        }))
        .filter((v) => v.passage),
    }));
  }, [activeTxId, hydrated, livePassages, selectedTopicId]);

  const handleSavePassage = (passage) => {
    const first = passage?.verses?.[0];
    if (!first) return;
    const saved = toggleBookmark(
      { ...first, text: passage.text, reference: passage.reference },
      { collectionId: "favorites" }
    );
    showToast(saved ? `Saved ${passage.reference}` : "Removed bookmark");
  };

  return (
    <div className="vf-container vf-page-shell space-y-8 sm:space-y-12">
      {/* Header */}
      <section className="space-y-2">
        <p className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.18em] text-[var(--vf-muted)]">
          <Compass className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
          Curated Scripture
        </p>
        <h1 className="font-serif-display text-3xl sm:text-4xl font-medium text-[var(--vf-text)]">
          Discover
        </h1>
        <p className="text-sm text-[var(--vf-muted)] max-w-xl">
          Thoughtfully gathered passages for peace, gratitude, wisdom, and seasons when you
          need steady encouragement.
        </p>
      </section>

      {/* Daily Scripture */}
      <DailyVerseCard />

      {/* The Name Above Every Name & Cross / Resurrection */}
      <ExaltJesusSection variant="discover" />

      {/* Names of the LORD Quick Study & Recall */}
      <NamesOfGodSection variant="discover" />

      {/* Study & Growth Sanctuary Quick Links */}
      <SanctuaryToolsStrip />

      {/* Systematic Bible Characters Atlas Preview */}
      <BibleCharactersSection variant="discover" />

      {/* Seasonal Story of Christmas / Nativity */}
      <NativityStorySection variant="discover" />

      {/* Foundational Scripture: The Ten Commandments */}
      <TenCommandmentsSection variant="discover" />

      {/* Inspirational Reading Collections */}
      <section className="space-y-4">
        <div>
          <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
            Inspirational Reading Collections
          </h2>
          <p className="text-xs text-[var(--vf-muted)] mt-0.5">
            Multi-chapter stretches ready for uninterrupted continuous scrolling
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {INSPIRATIONAL_COLLECTIONS.map((col) => (
            <Link
              key={col.id}
              href={`/read?book=${col.bookId}&chapter=${col.chapter}&verse=${col.verse}`}
              className="group rounded-3xl vf-card vf-card-interactive p-6 hover:border-[var(--vf-gold)] flex flex-col justify-between"
            >
              <div>
                <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--vf-gold)]">
                  {col.subtitle}
                </span>
                <h3 className="font-serif-display text-2xl font-medium text-[var(--vf-text)] mt-1">
                  {col.title}
                </h3>
                <p className="text-sm text-[var(--vf-muted)] mt-2 leading-relaxed">
                  {col.description}
                </p>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--vf-forest)]">
                <span>Begin Continuous Reading</span>
                <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Scripture for Difficult Moments */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <HeartHandshake className="h-5 w-5 text-[var(--vf-sage)]" />
          <div>
            <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
              Scripture for Difficult Moments
            </h2>
            <p className="text-xs text-[var(--vf-muted)]">
              Quiet companions for heavy, anxious, or uncertain days
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {resolvedMoments.map((item) => (
            <article
              key={item.id}
              className="rounded-3xl vf-surface p-6 flex flex-col justify-between space-y-4"
            >
              <div>
                <h3 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
                  {item.moment}
                </h3>
                <p className="text-xs text-[var(--vf-muted)] mt-1">{item.description}</p>
                {item.resolved && (
                  <div className="mt-4 space-y-2">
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

              {item.resolved && (
                <div className="pt-3 border-t border-[var(--vf-border)] flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--vf-forest)]">
                    {item.resolved.reference}
                    <HindiReferenceTag
                      bookId={item.passage.bookId}
                      chapter={item.passage.chapter}
                      verse={item.passage.verse}
                      endVerse={item.passage.endVerse}
                    />
                  </span>
                  <Link
                    href={`/read?book=${item.chapterLink.bookId}&chapter=${item.chapterLink.chapter}&verse=${item.passage.verse}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--vf-forest)] hover:underline"
                  >
                    Read Chapter
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* Popular Verses */}
      <section className="space-y-4">
        <div>
          <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
            Beloved & Popular Verses
          </h2>
          <p className="text-xs text-[var(--vf-muted)] mt-0.5">
            Frequently revisited passages in the {activeTxMeta?.name || "World English Bible"} ({activeTxMeta?.abbreviation || "WEB"})
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {resolvedPopular.map(({ bookId, chapter, verse, tag, passage }) => {
            const firstKey = passage.verses[0]?.key;
            const saved = firstKey ? isBookmarked(firstKey) : false;

            return (
              <article
                key={passage.reference}
                className="rounded-3xl vf-card p-5 sm:p-6 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="rounded-full bg-[var(--vf-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--vf-muted)]">
                      {tag}
                    </span>
                    <span className="text-xs font-semibold text-[var(--vf-forest)]">
                      {passage.reference}
                      <HindiReferenceTag bookId={bookId} chapter={chapter} verse={verse} />
                    </span>
                  </div>
                  <p className="font-scripture-newsreader text-base sm:text-lg leading-relaxed text-[var(--vf-text)]">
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

                <div className="pt-3 border-t border-[var(--vf-border)] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      aria-pressed={saved}
                      onClick={() => handleSavePassage(passage)}
                      className={`inline-flex min-h-[36px] items-center gap-1 rounded-full border px-3 py-1.5 text-xs active:scale-[0.97] transition-all ${
                        saved
                          ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)] font-medium"
                          : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                      }`}
                    >
                      <Bookmark
                        className="h-3.5 w-3.5 text-[var(--vf-gold)]"
                        fill={saved ? "currentColor" : "none"}
                      />
                      {saved ? "Saved" : "Save"}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await copyToClipboard(`"${passage.text}" — ${passage.reference}`);
                        showToast(`Copied ${passage.reference}`);
                      }}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-3 py-1.5 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.97] transition-all"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </button>
                    <button
                      type="button"
                      onClick={() => openVerseCardModal(passage.verses, passage.reference)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-3 py-1.5 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.97] transition-all"
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                      Card
                    </button>
                  </div>

                  <Link
                    href={`/read?book=${bookId}&chapter=${chapter}&verse=${verse}`}
                    className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-[var(--vf-forest)] hover:underline px-1"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Read
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Topics Directory */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
              Explore by Theme
            </h2>
            <p className="text-xs text-[var(--vf-muted)] mt-0.5">
              Peace, Hope, Love, Faith, Wisdom, Gratitude, Prayer, Forgiveness, Strength, Anxiety & Peace
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={selectedTopicId === "all"}
            onClick={() => setSelectedTopicId("all")}
            className={`min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              selectedTopicId === "all"
                ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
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
              className={`min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                selectedTopicId === t.id
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                  : "border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              }`}
            >
              {t.title}
            </button>
          ))}
        </div>

        <div className="space-y-8">
          {visibleTopics.map((topic) => (
            <div
              key={topic.id}
              id={topic.id}
              className="rounded-3xl vf-card p-6 sm:p-7 space-y-5 scroll-mt-24"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--vf-gold)]">
                    <Sparkles className="h-3.5 w-3.5" />
                    {topic.subtitle}
                  </span>
                  <h3 className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--vf-text)] mt-0.5">
                    {topic.title}
                  </h3>
                </div>
                <p className="text-xs text-[var(--vf-muted)] max-w-sm">
                  {topic.description}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {topic.resolvedVerses.map(({ bookId, chapter, verse, passage }) => (
                  <div
                    key={passage.reference}
                    className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 p-4 flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-2">
                      <p className="font-scripture-newsreader text-[15px] leading-relaxed text-[var(--vf-text)]">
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
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-semibold text-[var(--vf-forest)]">
                        {passage.reference}
                        <HindiReferenceTag bookId={bookId} chapter={chapter} verse={verse} />
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openVerseCardModal(passage.verses, passage.reference)}
                          className="inline-flex min-h-[36px] items-center rounded-full px-2.5 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)] transition-colors"
                        >
                          Card
                        </button>
                        <Link
                          href={`/read?book=${bookId}&chapter=${chapter}&verse=${verse}`}
                          className="inline-flex min-h-[36px] items-center px-1 text-xs font-medium text-[var(--vf-forest)] hover:underline"
                        >
                          Read →
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
