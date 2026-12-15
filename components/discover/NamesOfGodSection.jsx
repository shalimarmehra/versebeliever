"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  Copy,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  NotebookPen,
  Sparkles,
} from "lucide-react";
import { NAMES_OF_GOD } from "@/data/discoverCollections";
import { getPassageFromDataset, loadPassage } from "@/lib/bible/bibleProvider";
import { getTranslationMeta, resolveTranslationId } from "@/lib/bible/bibleTranslations";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useNotes } from "@/hooks/useNotes";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";
import { useAppShell } from "@/components/shared/AppContext";
import { HindiCompanionBlock, HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";
import { copyToClipboard } from "@/lib/utils/share";

const GROUP_FILTERS = [
  { id: "all", label: "All 9 Names" },
  { id: "covenant", label: "Yahweh Covenant (5)" },
  { id: "foundational", label: "El & Adonai (4)" },
];

export default function NamesOfGodSection({ variant = "discover" }) {
  const { preferences } = useReadingPreferences();
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const { getNotesForVerse } = useNotes();
  const hydrated = useIsHydrated();
  const { openNoteModal, openVerseCardModal, showToast } = useAppShell();

  const [groupFilter, setGroupFilter] = useState("all");
  const [recallMode, setRecallMode] = useState(false);
  const [revealedIds, setRevealedIds] = useState({});
  const [remotePassages, setRemotePassages] = useState({});

  const activeTxId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });
  const activeTxAbbr = getTranslationMeta(activeTxId)?.abbreviation || "WEB";

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    Promise.all(
      NAMES_OF_GOD.map(async (item) => {
        const key = `${activeTxId}:${item.id}`;
        const res = await loadPassage(item, {
          translation: activeTxId,
          sourceMode: preferences.dataSourceMode || "auto",
        });
        return { key, res };
      })
    ).then((results) => {
      if (cancelled) return;
      const updates = {};
      for (const { key, res } of results) {
        if (res?.status === "ok") updates[key] = res;
      }
      if (Object.keys(updates).length > 0) {
        setRemotePassages((prev) => ({ ...prev, ...updates }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeTxId, hydrated, preferences.dataSourceMode]);

  const resolvedNames = useMemo(() => {
    const lookupTx = hydrated ? activeTxId : "ENGWEBP";
    const lookupOpts = {
      skipCustom: !hydrated,
      skipClientCache: !hydrated,
    };
    return NAMES_OF_GOD.map((item) => {
      const key = `${activeTxId}:${item.id}`;
      const passage =
        (hydrated ? remotePassages[key] : null) ||
        getPassageFromDataset(item, lookupTx, lookupOpts) ||
        getPassageFromDataset(item, "ENGWEBP", lookupOpts);
      return { ...item, passage };
    }).filter((x) => x.passage);
  }, [activeTxId, hydrated, remotePassages]);

  const visibleItems = useMemo(() => {
    if (groupFilter === "all") return resolvedNames;
    return resolvedNames.filter((item) => item.group === groupFilter);
  }, [groupFilter, resolvedNames]);

  const displayTx = resolvedNames[0]?.passage?.translation || activeTxAbbr;
  const isHome = variant === "home";

  const toggleReveal = (id) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleToggleRecall = () => {
    setRecallMode((prev) => {
      const next = !prev;
      setRevealedIds({});
      return next;
    });
  };

  const handleToggleSave = (item) => {
    const { passage } = item;
    const first = passage?.verses?.[0];
    if (!first) return;
    const saved = toggleBookmark(
      { ...first, text: passage.text, reference: passage.reference },
      { collectionId: "favorites" }
    );
    showToast(saved ? `Saved ${item.name} (${passage.reference})` : "Removed bookmark");
  };

  const revealedCount = Object.values(revealedIds).filter(Boolean).length;

  return (
    <section
      id="names-of-god"
      aria-labelledby="names-of-god-heading"
      className="vf-section-auto rounded-3xl vf-card p-5 sm:p-8 space-y-5 scroll-mt-24 border border-[var(--vf-gold)]/40"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] text-[var(--vf-gold)]">
            <Sparkles className="h-3.5 w-3.5" />
            Fast-Recognition Guide • {displayTx}
          </span>
          <h2
            id="names-of-god-heading"
            className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--vf-text)] mt-1"
          >
            Names of the LORD
          </h2>
          <p className="text-xs sm:text-sm text-[var(--vf-muted)] mt-1 max-w-2xl leading-relaxed">
            Keep God’s character clear in mind—from foundational names of strength to the five
            Yahweh covenant promises. Toggle <strong>Quick Recall</strong> to test and memorize fast.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            aria-pressed={recallMode}
            onClick={handleToggleRecall}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-medium transition-all ${
              recallMode
                ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent"
                : "border-[var(--vf-gold)]/55 bg-[var(--vf-gold-soft)] text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
            }`}
          >
            {recallMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{recallMode ? "Exit Recall Mode" : "Quick Recall Practice"}</span>
          </button>

          <Link
            href="/moments"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
          >
            <Layers className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
            <span>Moments</span>
          </Link>

          {isHome && (
            <Link
              href="/discover#names-of-god"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-3.5 py-1.5 text-xs font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
            >
              <span>Full Study</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* At-a-Glance Fast Memory Cheat Strip */}
      <div className="rounded-2xl bg-[var(--vf-surface)]/55 border border-[var(--vf-border)] p-3.5 sm:p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-muted)]">
            At a Glance — Quick Memory Map
          </span>
          {recallMode && (
            <span className="text-[11px] font-medium text-[var(--vf-forest)]">
              {revealedCount} / {NAMES_OF_GOD.length} revealed
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {NAMES_OF_GOD.filter((n) => n.group === "covenant").map((item) => (
            <a
              key={item.id}
              href={`#name-card-${item.id}`}
              className="rounded-xl border border-[var(--vf-gold)]/35 bg-[var(--vf-surface-elevated)]/85 px-3 py-2 hover:border-[var(--vf-gold)] transition-colors"
            >
              <span className="block text-xs font-semibold text-[var(--vf-text)] truncate">
                {item.name}
              </span>
              <span className="block text-[11px] font-medium text-[var(--vf-gold)] truncate">
                {recallMode && !revealedIds[item.id] ? "Tap card to recall" : `My ${item.shortCue}`}
              </span>
            </a>
          ))}
        </div>

        <p className="text-xs text-[var(--vf-muted)] pt-0.5 leading-relaxed">
          <strong className="font-medium text-[var(--vf-text)]">Foundational LORD:</strong>{" "}
          Elohim (Creator) · El Shaddai (God Almighty) · Adonai (Sovereign Lord) · El Elyon (God Most High)
        </p>
      </div>

      {/* Filters & Recall Reset */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter names of God">
          {GROUP_FILTERS.map((tab) => {
            const active = groupFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setGroupFilter(tab.id)}
                className={`min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/60 text-[var(--vf-text)]"
                    : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {recallMode && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setRevealedIds(
                  Object.fromEntries(NAMES_OF_GOD.map((item) => [item.id, true]))
                )
              }
              className="text-xs font-medium text-[var(--vf-forest)] hover:underline px-2 py-1"
            >
              Reveal All
            </button>
            <button
              type="button"
              onClick={() => setRevealedIds({})}
              className="text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)] px-2 py-1"
            >
              Hide All
            </button>
          </div>
        )}
      </div>

      {/* Interactive Name Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
        {visibleItems.map((item) => {
          const { passage } = item;
          const firstVerse = passage.verses[0];
          const saved = firstVerse ? isBookmarked(firstVerse.key) : false;
          const verseNotes = firstVerse ? getNotesForVerse(firstVerse) : [];
          const hidden = recallMode && !revealedIds[item.id];

          return (
            <article
              key={item.id}
              id={`name-card-${item.id}`}
              className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/70 p-4 sm:p-5 flex flex-col justify-between gap-3 hover:border-[var(--vf-gold)]/60 transition-colors scroll-mt-24"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-serif-display text-xl font-semibold text-[var(--vf-text)] leading-tight">
                        {item.name}
                      </h3>
                      <span
                        lang="he"
                        dir="rtl"
                        className="rounded-lg bg-[var(--vf-surface)] px-2 py-0.5 text-xs font-medium text-[var(--vf-forest)]"
                      >
                        {item.hebrew}
                      </span>
                    </div>
                    <span className="mt-1 inline-block rounded-full bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/35 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--vf-text)]">
                      {hidden ? "Meaning hidden — test recall" : item.meaning}
                    </span>
                  </div>

                  <span className="shrink-0 text-[10px] font-medium uppercase tracking-wider text-[var(--vf-muted)]">
                    {item.group === "covenant" ? "Covenant" : "LORD"}
                  </span>
                </div>

                {hidden ? (
                  <button
                    type="button"
                    onClick={() => toggleReveal(item.id)}
                    className="w-full min-h-[88px] rounded-xl border border-dashed border-[var(--vf-gold)]/60 bg-[var(--vf-surface)]/45 p-4 flex flex-col items-center justify-center gap-1.5 text-xs font-medium text-[var(--vf-forest)] hover:bg-[var(--vf-gold-soft)]/45 transition-colors"
                  >
                    <Eye className="h-4 w-4 text-[var(--vf-gold)]" />
                    <span>Tap to reveal meaning &amp; Scripture</span>
                    <span className="text-[11px] text-[var(--vf-muted)] font-normal">
                      {passage.reference}
                    </span>
                  </button>
                ) : (
                  <>
                    <p className="text-xs font-medium text-[var(--vf-forest)] bg-[var(--vf-forest-soft)] rounded-xl px-3 py-2 leading-relaxed">
                      {item.memoryCue}
                    </p>
                    <blockquote className="font-scripture-newsreader text-[15px] leading-relaxed text-[var(--vf-text)]">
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
                  </>
                )}
              </div>

              <div className="pt-2.5 border-t border-[var(--vf-border)] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--vf-forest)]">
                    {passage.reference}
                    <HindiReferenceTag
                      bookId={item.bookId}
                      chapter={item.chapter}
                      verse={item.verse}
                      endVerse={item.endVerse}
                    />
                  </span>
                  <div className="flex items-center gap-2">
                    {recallMode && !hidden && (
                      <button
                        type="button"
                        onClick={() => toggleReveal(item.id)}
                        className="inline-flex items-center gap-1 text-[11px] text-[var(--vf-sage)] hover:underline"
                      >
                        <Check className="h-3 w-3" />
                        <span>Hide</span>
                      </button>
                    )}
                    <Link
                      href={`/read?book=${item.bookId}&chapter=${item.chapter}&verse=${item.verse}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--vf-forest)] hover:underline"
                    >
                      <BookOpen className="h-3 w-3" />
                      <span>Read</span>
                    </Link>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    aria-pressed={saved}
                    onClick={() => handleToggleSave(item)}
                    className={`inline-flex min-h-[34px] items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-all ${
                      saved
                        ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)] font-medium"
                        : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                    }`}
                  >
                    <Bookmark
                      className="h-3 w-3 text-[var(--vf-gold)]"
                      fill={saved ? "currentColor" : "none"}
                    />
                    <span>{saved ? "Saved" : "Save"}</span>
                  </button>

                  {!isHome && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!firstVerse) return;
                        openNoteModal(
                          {
                            ...firstVerse,
                            text: `${item.name} (${item.meaning}): ${passage.text}`,
                            reference: passage.reference,
                          },
                          verseNotes[0] || null
                        );
                      }}
                      className={`inline-flex min-h-[34px] items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-all ${
                        verseNotes.length > 0
                          ? "border-[var(--vf-sage)]/60 bg-[var(--vf-sage-soft)] text-[var(--vf-text)] font-medium"
                          : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                      }`}
                    >
                      <NotebookPen className="h-3 w-3 text-[var(--vf-sage)]" />
                      <span>{verseNotes.length > 0 ? `Note (${verseNotes.length})` : "Note"}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await copyToClipboard(
                        `${item.name} (${item.meaning}) — "${passage.text}" (${passage.reference} · ${displayTx})`
                      );
                      if (ok) showToast(`Copied ${item.name}`);
                    }}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-2.5 py-1 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-all"
                  >
                    <Copy className="h-3 w-3" />
                    <span>Copy</span>
                  </button>

                  {!isHome && (
                    <button
                      type="button"
                      onClick={() => openVerseCardModal(passage.verses, `${item.name} · ${passage.reference}`)}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-2.5 py-1 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-all"
                    >
                      <ImageIcon className="h-3 w-3" />
                      <span>Card</span>
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
