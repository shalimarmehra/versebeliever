"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Copy,
  Cross,
  Crown,
  Image as ImageIcon,
  Play,
  Sparkles,
  Trophy,
} from "lucide-react";
import {
  JESUS_EXALTED_PASSAGES,
  RESURRECTION_APPEARANCES,
  SEVEN_WORDS_FROM_CROSS,
} from "@/data/jesusGloryData";
import { getPassageFromDataset, loadPassage } from "@/lib/bible/bibleProvider";
import { getTranslationMeta, resolveTranslationId } from "@/lib/bible/bibleTranslations";
import { formatVerseReference } from "@/lib/bible/bibleReferences";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useCompetitionPrep } from "@/hooks/useCompetitionPrep";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";
import { useAppShell } from "@/components/shared/AppContext";
import { HindiCompanionBlock, HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";
import LiveScriptureSnippet from "@/components/study/LiveScriptureSnippet";
import { copyToClipboard } from "@/lib/utils/share";

export default function ExaltJesusSection({ variant = "discover" }) {
  const { preferences } = useReadingPreferences();
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const { importVersesBatch } = useCompetitionPrep();
  const hydrated = useIsHydrated();
  const { openVerseCardModal, showToast } = useAppShell();

  const [sectionTab, setSectionTab] = useState("name"); // "name" | "cross"
  const [remotePassages, setRemotePassages] = useState({});
  const [expandedCross, setExpandedCross] = useState({});

  const isHome = variant === "home";
  const activeTxId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });
  const activeTxAbbr = getTranslationMeta(activeTxId)?.abbreviation || "WEB";

  useEffect(() => {
    if (!hydrated || activeTxId === "ENGWEBP") return undefined;
    let cancelled = false;
    Promise.all(
      JESUS_EXALTED_PASSAGES.map((item) =>
        loadPassage(item, {
          translation: activeTxId,
          sourceMode: preferences.dataSourceMode || "auto",
        }).then((res) => ({ key: `${activeTxId}:${item.id}`, res }))
      )
    ).then((results) => {
      if (cancelled) return;
      const patch = {};
      for (const { key, res } of results) {
        if (res?.status === "ok") patch[key] = res;
      }
      if (Object.keys(patch).length > 0) {
        setRemotePassages((prev) => ({ ...prev, ...patch }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeTxId, hydrated, preferences.dataSourceMode]);

  const resolvedHymns = useMemo(() => {
    const lookupTx = hydrated ? activeTxId : "ENGWEBP";
    const opts = { skipCustom: !hydrated, skipClientCache: !hydrated };
    const list = isHome ? JESUS_EXALTED_PASSAGES.slice(0, 4) : JESUS_EXALTED_PASSAGES;
    return list
      .map((item) => {
        const key = `${activeTxId}:${item.id}`;
        const passage =
          (hydrated ? remotePassages[key] : null) ||
          getPassageFromDataset(item, lookupTx, opts) ||
          getPassageFromDataset(item, "ENGWEBP", opts);
        return passage ? { ...item, passage } : null;
      })
      .filter(Boolean);
  }, [activeTxId, hydrated, isHome, remotePassages]);

  const handleAddToCompetition = (item, passage) => {
    const res = importVersesBatch([
      {
        bookId: item.bookId,
        bookName: passage.book?.name || item.bookId,
        chapter: item.chapter,
        verse: item.verse,
        reference: passage.reference,
        text: passage.text,
      },
    ]);
    const count = res.addedNew + res.enabledExisting;
    showToast(
      count > 0
        ? `Added ${passage.reference} to your Competition Sheet`
        : `${passage.reference} is already in your Competition Sheet`
    );
  };

  return (
    <section
      id="glorify-jesus"
      aria-labelledby="glorify-jesus-heading"
      className="relative overflow-hidden rounded-3xl vf-card border border-[var(--vf-gold)]/55 p-5 sm:p-8 space-y-5 scroll-mt-24 shadow-[var(--vf-shadow-soft)]"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--vf-gold)]">
            <Crown className="h-3.5 w-3.5" />
            All Glory to Jesus • {activeTxAbbr} &amp; हिन्दी
          </span>
          <h2
            id="glorify-jesus-heading"
            className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--vf-text)]"
          >
            The Name Above Every Name
          </h2>
          <p className="text-xs sm:text-sm text-[var(--vf-muted)] max-w-2xl leading-relaxed">
            Exalt Jesus Christ through Scripture—meditate on His supreme name, His seven final words on Calvary, and His victorious resurrection.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] p-0.5">
            <button
              type="button"
              onClick={() => setSectionTab("name")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                sectionTab === "name"
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                  : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              }`}
            >
              Exalted Name
            </button>
            <button
              type="button"
              onClick={() => setSectionTab("cross")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                sectionTab === "cross"
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                  : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              }`}
            >
              7 Cross Words &amp; Risen
            </button>
          </div>

          <Link
            href="/reels"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-3.5 py-1.5 text-xs font-semibold hover:opacity-95 transition-opacity"
          >
            <Play className="h-3.5 w-3.5" fill="currentColor" />
            <span>Jesus Reels</span>
          </Link>

          <Link
            href="/moments?filter=red-letter"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--vf-crimson)]/35 bg-[var(--vf-crimson-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--vf-crimson)] hover:border-[var(--vf-crimson)] transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Jesus Spoke</span>
          </Link>

          {isHome && (
            <Link
              href="/discover#glorify-jesus"
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
            >
              <span>Explore All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* Tab 1: Exalted Jesus Christ Hymns & Verses */}
      {sectionTab === "name" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
          {resolvedHymns.map((item) => {
            const { passage } = item;
            const firstVerse = passage.verses?.[0];
            const saved = firstVerse ? isBookmarked(firstVerse.key) : false;

            return (
              <article
                key={item.id}
                className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/70 p-4 sm:p-5 flex flex-col justify-between gap-3.5 hover:border-[var(--vf-gold)]/60 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/35 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--vf-text)]">
                      <Sparkles className="h-3 w-3 text-[var(--vf-gold)]" />
                      {item.jesusTitle}
                    </span>
                    <span className="text-xs font-semibold text-[var(--vf-forest)]">
                      {passage.reference}
                      <HindiReferenceTag
                        bookId={item.bookId}
                        chapter={item.chapter}
                        verse={item.verse}
                        endVerse={item.endVerse}
                      />
                    </span>
                  </div>

                  <h3 className="font-serif-display text-lg sm:text-xl font-medium text-[var(--vf-text)] leading-snug">
                    {item.title}
                  </h3>

                  <blockquote className="font-scripture-newsreader text-[15px] sm:text-base leading-relaxed text-[var(--vf-text)]">
                    &ldquo;{passage.text}&rdquo;
                  </blockquote>

                  <HindiCompanionBlock
                    bookId={item.bookId}
                    chapter={item.chapter}
                    verse={item.verse}
                    endVerse={item.endVerse}
                    primaryTranslationId={activeTxId}
                    showReference={false}
                    compact
                  />

                  <p className="text-xs text-[var(--vf-muted)] leading-relaxed">{item.meaning}</p>
                </div>

                <div className="pt-2.5 border-t border-[var(--vf-border)] flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      aria-pressed={saved}
                      onClick={() => {
                        if (!firstVerse) return;
                        const nowSaved = toggleBookmark(
                          { ...firstVerse, text: passage.text, reference: passage.reference },
                          { collectionId: "favorites" }
                        );
                        showToast(nowSaved ? `Saved ${passage.reference}` : "Removed bookmark");
                      }}
                      className={`inline-flex min-h-[34px] items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-all ${
                        saved
                          ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)] font-medium"
                          : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                      }`}
                    >
                      <Bookmark
                        className="h-3 w-3 text-[var(--vf-gold)]"
                        fill={saved ? "currentColor" : "none"}
                      />
                      <span>{saved ? "Saved" : "Save"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await copyToClipboard(
                          `"${passage.text}" — ${passage.reference} (${passage.translation})`
                        );
                        if (ok) showToast(`Copied ${passage.reference}`);
                      }}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-2.5 py-1 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                    >
                      <Copy className="h-3 w-3" />
                      <span>Copy</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openVerseCardModal(passage.verses, passage.reference)}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-2.5 py-1 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                    >
                      <ImageIcon className="h-3 w-3" />
                      <span>Card</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAddToCompetition(item, passage)}
                      title="Add to Competition Sheet"
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-2.5 py-1 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-forest)] hover:border-[var(--vf-gold)]"
                    >
                      <Trophy className="h-3 w-3 text-[var(--vf-gold)]" />
                      <span>+Comp</span>
                    </button>
                  </div>

                  <Link
                    href={`/read?book=${item.bookId}&chapter=${item.chapter}&verse=${item.verse}`}
                    className="inline-flex min-h-[34px] items-center gap-1 px-1.5 text-xs font-medium text-[var(--vf-forest)] hover:underline"
                  >
                    <BookOpen className="h-3 w-3" />
                    <span>Read</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* Tab 2: 7 Sayings from the Cross + Resurrection Appearances */
        <div className="space-y-6">
          <div className="space-y-3">
            <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--vf-crimson)]">
              <Cross className="h-3.5 w-3.5" />
              Seven Last Words of Jesus From the Cross (1 → 7)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {(isHome ? SEVEN_WORDS_FROM_CROSS.slice(0, 4) : SEVEN_WORDS_FROM_CROSS).map(
                (entry) => {
                  const key = `cross:${entry.id}`;
                  const open = Boolean(expandedCross[key]);
                  const refLabel = formatVerseReference(entry.passageSpec);
                  return (
                    <div
                      key={entry.id}
                      className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/70 p-4 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--vf-crimson-soft)] text-xs font-bold text-[var(--vf-crimson)]">
                            {entry.order}
                          </span>
                          <div>
                            <h4 className="font-serif-display text-lg font-medium text-[var(--vf-text)] leading-snug">
                              &ldquo;{entry.word}&rdquo;
                            </h4>
                            <p className="text-[11px] font-medium text-[var(--vf-gold)]">
                              {entry.theme} · {refLabel}
                              <HindiReferenceTag
                                bookId={entry.passageSpec.bookId}
                                chapter={entry.passageSpec.chapter}
                                verse={entry.passageSpec.verse}
                                endVerse={entry.passageSpec.endVerse}
                              />
                            </p>
                          </div>
                        </div>
                      </div>

                      <p className="text-xs sm:text-sm text-[var(--vf-text-soft)] leading-relaxed">
                        {entry.summary}
                      </p>

                      {open && <LiveScriptureSnippet spec={entry.passageSpec} compact />}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCross((p) => ({ ...p, [key]: !p[key] }))
                          }
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--vf-gold)]/45 bg-[var(--vf-gold-soft)]/50 px-3 py-1 text-[11px] font-medium text-[var(--vf-text)]"
                        >
                          {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                          <span>{open ? "Hide Verse" : "Show English + हिन्दी Verse"}</span>
                        </button>

                        <Link
                          href={`/read?book=${entry.passageSpec.bookId}&chapter=${entry.passageSpec.chapter}&verse=${entry.passageSpec.verse}`}
                          className="text-xs font-medium text-[var(--vf-forest)] hover:underline"
                        >
                          Read Chapter →
                        </Link>
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--vf-forest)]">
              <Sparkles className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              He Is Risen — Resurrection Appearances &amp; Commission
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {(isHome ? RESURRECTION_APPEARANCES.slice(0, 3) : RESURRECTION_APPEARANCES).map(
                (entry) => {
                  const key = `risen:${entry.id}`;
                  const open = Boolean(expandedCross[key]);
                  const refLabel = formatVerseReference(entry.passageSpec);
                  return (
                    <div
                      key={entry.id}
                      className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/40 p-4 space-y-2.5 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <span className="text-[11px] font-semibold text-[var(--vf-forest)]">
                          #{entry.order} · {refLabel}
                          <HindiReferenceTag
                            bookId={entry.passageSpec.bookId}
                            chapter={entry.passageSpec.chapter}
                            verse={entry.passageSpec.verse}
                            endVerse={entry.passageSpec.endVerse}
                          />
                        </span>
                        <h4 className="font-serif-display text-lg font-medium text-[var(--vf-text)]">
                          {entry.title}
                        </h4>
                        <p className="text-xs text-[var(--vf-text-soft)] leading-relaxed">
                          {entry.summary}
                        </p>
                        {open && <LiveScriptureSnippet spec={entry.passageSpec} compact />}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--vf-border)]/70">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCross((p) => ({ ...p, [key]: !p[key] }))
                          }
                          className="text-[11px] font-medium text-[var(--vf-gold)] hover:underline"
                        >
                          {open ? "Hide Verse" : "Show Verse"}
                        </button>
                        <Link
                          href={`/read?book=${entry.passageSpec.bookId}&chapter=${entry.passageSpec.chapter}&verse=${entry.passageSpec.verse}`}
                          className="text-xs font-medium text-[var(--vf-forest)] hover:underline"
                        >
                          Open →
                        </Link>
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
