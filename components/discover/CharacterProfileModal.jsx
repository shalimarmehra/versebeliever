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
  Image as ImageIcon,
  Layers,
  NotebookPen,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { BIBLE_CHARACTER_MAP, CHARACTER_ERA_MAP } from "@/data/bibleCharacters";
import { getPassageFromDataset, loadPassage } from "@/lib/bible/bibleProvider";
import { formatVerseReference } from "@/lib/bible/bibleReferences";
import { getTranslationMeta, resolveTranslationId } from "@/lib/bible/bibleTranslations";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useNotes } from "@/hooks/useNotes";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";
import { useAppShell } from "@/components/shared/AppContext";
import { copyToClipboard } from "@/lib/utils/share";
import { HindiCompanionBlock } from "@/components/shared/HindiCompanionBlock";

function specKey(txId, spec) {
  return `${txId}:${spec.bookId}:${spec.chapter}:${spec.verse}:${spec.endVerse || spec.verse}`;
}

export default function CharacterProfileModal({ characterId, onSelectCharacter, onClose }) {
  const { preferences } = useReadingPreferences();
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const { getNotesForVerse } = useNotes();
  const hydrated = useIsHydrated();
  const { openNoteModal, openVerseCardModal, showToast } = useAppShell();

  const [historyStack, setHistoryStack] = useState([]);
  const [remotePassages, setRemotePassages] = useState({});

  const character = characterId ? BIBLE_CHARACTER_MAP[characterId] : null;
  const era = character ? CHARACTER_ERA_MAP[character.eraId] : null;

  const activeTxId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });
  const activeTxAbbr = getTranslationMeta(activeTxId)?.abbreviation || "WEB";

  const specsToLoad = useMemo(() => {
    if (!character) return [];
    return [
      { label: "Key Scripture Anchor", ...character.passageSpec },
      ...(character.morePassages || []),
    ];
  }, [character]);

  useEffect(() => {
    if (!character) return;
    const handleEsc = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [character, onClose]);

  useEffect(() => {
    if (!hydrated || !character || specsToLoad.length === 0) return;
    let cancelled = false;

    Promise.all(
      specsToLoad.map(async (spec) => {
        const key = specKey(activeTxId, spec);
        const res = await loadPassage(spec, {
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
  }, [activeTxId, character, hydrated, preferences.dataSourceMode, specsToLoad]);

  const resolvedPassages = useMemo(() => {
    const lookupTx = hydrated ? activeTxId : "ENGWEBP";
    const lookupOpts = {
      skipCustom: !hydrated,
      skipClientCache: !hydrated,
    };
    return specsToLoad.map((spec) => {
      const k = specKey(activeTxId, spec);
      const passage =
        (hydrated ? remotePassages[k] : null) ||
        getPassageFromDataset(spec, lookupTx, lookupOpts) ||
        getPassageFromDataset(spec, "ENGWEBP", lookupOpts);
      const fallbackRef = formatVerseReference({
        bookId: spec.bookId,
        chapter: spec.chapter,
        verse: spec.verse,
        endVerse: spec.endVerse,
      });
      return {
        label: spec.label,
        spec,
        passage,
        reference: passage?.reference || fallbackRef,
      };
    });
  }, [activeTxId, hydrated, remotePassages, specsToLoad]);

  if (!character) return null;

  const handleJumpRelationship = (nextId) => {
    if (!nextId || !BIBLE_CHARACTER_MAP[nextId] || nextId === character.id) return;
    setHistoryStack((prev) => [...prev.slice(-8), character.id]);
    onSelectCharacter?.(nextId);
  };

  const handleBack = () => {
    if (historyStack.length === 0) return;
    const prevId = historyStack[historyStack.length - 1];
    setHistoryStack((prev) => prev.slice(0, -1));
    onSelectCharacter?.(prevId);
  };

  const handleSavePassage = (passage) => {
    const first = passage?.verses?.[0];
    if (!first) return;
    const saved = toggleBookmark(
      { ...first, text: passage.text, reference: passage.reference },
      { collectionId: "favorites" }
    );
    showToast(saved ? `Saved ${passage.reference}` : "Removed bookmark");
  };

  const mainEntry = resolvedPassages[0];
  const displayTx = mainEntry?.passage?.translation || activeTxAbbr;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/45 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="character-modal-title"
        className="w-full sm:max-w-3xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl vf-card bg-[var(--vf-bg)] border border-[var(--vf-border-strong)] shadow-[var(--vf-shadow-float)] vf-animate-pop"
      >
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 vf-glass border-b border-[var(--vf-border)] px-5 sm:px-7 py-4 flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              {historyStack.length > 0 && (
                <button
                  type="button"
                  onClick={handleBack}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                >
                  <ArrowLeft className="h-3 w-3" />
                  <span>Back</span>
                </button>
              )}
              {era && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/40 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--vf-text)]">
                  Era {era.order}: {era.title}
                </span>
              )}
              <span className="text-[11px] font-medium text-[var(--vf-muted)]">
                {character.testament === "old"
                  ? "Old Testament"
                  : character.testament === "new"
                  ? "New Testament"
                  : "Old & New Testament"}
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-2.5">
              <h2
                id="character-modal-title"
                className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--vf-text)]"
              >
                {character.name}
              </h2>
              <span className="rounded-lg bg-[var(--vf-surface)] px-2.5 py-0.5 text-xs font-medium text-[var(--vf-forest)]">
                {character.hebrewOrGreek}
              </span>
            </div>
            <p className="text-xs font-medium text-[var(--vf-gold)]">
              Name Meaning: {character.nameMeaning}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close character profile"
            className="shrink-0 flex h-9 w-9 items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-muted)] hover:text-[var(--vf-text)] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-5 sm:p-7 space-y-6">
          {/* Quick Snapshot Facts */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[var(--vf-surface)]/65 border border-[var(--vf-border)] p-4">
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-muted)]">
                Calling &amp; Role
              </span>
              <p className="text-sm font-semibold text-[var(--vf-text)] mt-1">
                {character.role}
              </p>
            </div>
            <div className="rounded-2xl bg-[var(--vf-surface)]/65 border border-[var(--vf-border)] p-4">
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-muted)]">
                Origin / Lineage
              </span>
              <p className="text-sm font-medium text-[var(--vf-text)] mt-1">
                {character.origin}
              </p>
            </div>
          </div>

          {/* Quick Recall Memory Cue + Plain Summary */}
          <div className="space-y-3">
            <div className="rounded-2xl bg-[var(--vf-forest-soft)] border border-[var(--vf-forest)]/20 px-4 py-3 flex items-start gap-2.5">
              <Sparkles className="h-4 w-4 text-[var(--vf-forest)] shrink-0 mt-0.5" />
              <p className="text-xs sm:text-sm font-medium text-[var(--vf-forest)] leading-relaxed">
                <strong>Fast Memory Hook:</strong> {character.quickRecall}
              </p>
            </div>

            <p className="text-sm sm:text-base leading-relaxed text-[var(--vf-text-soft)]">
              {character.summary}
            </p>
          </div>

          {/* 3-Step Systematic Life Story Arc */}
          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/60 p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[var(--vf-gold)]" />
              <h3 className="font-serif-display text-lg font-medium text-[var(--vf-text)]">
                Systematic Life Journey
              </h3>
            </div>
            <ol className="space-y-2.5">
              {character.lifeJourney.map((stage, i) => (
                <li
                  key={i}
                  className="rounded-xl bg-[var(--vf-bg)]/75 border border-[var(--vf-border)]/80 px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed text-[var(--vf-text)]"
                >
                  {stage}
                </li>
              ))}
            </ol>
          </div>

          {/* Core Lesson */}
          <div className="rounded-2xl border-l-2 border-[var(--vf-gold)] bg-[var(--vf-gold-soft)]/55 px-4 py-3.5 space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-gold)]">
              Spiritual Takeaway
            </span>
            <p className="text-sm font-medium text-[var(--vf-text)] leading-relaxed">
              {character.signatureLesson}
            </p>
          </div>

          {/* Books Appearing & Relationships */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-[var(--vf-border)] p-4 space-y-2.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-muted)]">
                <Compass className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
                Where to Read in Scripture
              </span>
              <div className="flex flex-wrap gap-1.5">
                {character.booksAppearing.map((bookLabel) => (
                  <span
                    key={bookLabel}
                    className="rounded-full bg-[var(--vf-surface)] border border-[var(--vf-border)] px-2.5 py-1 text-xs font-medium text-[var(--vf-text-soft)]"
                  >
                    {bookLabel}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--vf-border)] p-4 space-y-2.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-muted)]">
                <Users className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
                Connected People in Scripture
              </span>
              {character.keyRelationships?.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {character.keyRelationships.map((rel) => (
                    <button
                      key={rel.label + rel.characterId}
                      type="button"
                      onClick={() => handleJumpRelationship(rel.characterId)}
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--vf-gold)]/45 bg-[var(--vf-gold-soft)]/55 px-2.5 py-1 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                    >
                      <span>{rel.label}</span>
                      <ArrowRight className="h-3 w-3 text-[var(--vf-forest)]" />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--vf-muted)]">
                  Standalone narrative focus in {character.booksAppearing[0]}.
                </p>
              )}
            </div>
          </div>

          {/* Live Verbatim Scripture Passages */}
          <div className="space-y-3">
            <h3 className="font-serif-display text-lg font-medium text-[var(--vf-text)]">
              Key Bible Passages ({displayTx})
            </h3>
            <div className="space-y-3">
              {resolvedPassages.map((entry, idx) => {
                const { passage, spec, label, reference } = entry;
                const firstVerse = passage?.verses?.[0];
                const saved = firstVerse ? isBookmarked(firstVerse.key) : false;
                const verseNotes = firstVerse ? getNotesForVerse(firstVerse) : [];

                return (
                  <div
                    key={`${reference}-${idx}`}
                    className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/45 p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--vf-gold)]">
                          {label}
                        </span>
                        <p className="text-xs font-semibold text-[var(--vf-forest)]">
                          {reference}
                        </p>
                      </div>
                      <Link
                        href={`/read?book=${spec.bookId}&chapter=${spec.chapter}&verse=${spec.verse}`}
                        onClick={onClose}
                        className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-3 py-1 text-xs font-medium hover:opacity-95 transition-opacity"
                      >
                        <BookOpen className="h-3 w-3" />
                        <span>Read in Chapter</span>
                      </Link>
                    </div>

                    {passage?.text ? (
                      <>
                        <blockquote className="font-scripture-newsreader text-[15px] leading-relaxed text-[var(--vf-text)]">
                          &ldquo;{passage.text}&rdquo;
                        </blockquote>
                        <HindiCompanionBlock
                          bookId={spec.bookId}
                          chapter={spec.chapter}
                          verse={spec.verse}
                          endVerse={spec.endVerse}
                          primaryTranslationId={activeTxId}
                          compact
                        />
                      </>
                    ) : (
                      <p className="text-xs italic text-[var(--vf-muted)]">
                        Loading Scripture text ({reference})...
                      </p>
                    )}

                    {passage && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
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
                          <Bookmark
                            className="h-3 w-3 text-[var(--vf-gold)]"
                            fill={saved ? "currentColor" : "none"}
                          />
                          <span>{saved ? "Saved" : "Save"}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (!firstVerse) return;
                            openNoteModal(
                              {
                                ...firstVerse,
                                text: `${character.name} (${character.nameMeaning}): ${passage.text}`,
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
                          <span>
                            {verseNotes.length > 0 ? `Note (${verseNotes.length})` : "Note"}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await copyToClipboard(
                              `${character.name} (${character.nameMeaning}) — "${passage.text}" (${passage.reference} · ${displayTx})`
                            );
                            if (ok) showToast(`Copied ${character.name}`);
                          }}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-2.5 py-1 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-all"
                        >
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            openVerseCardModal(
                              passage.verses,
                              `${character.name} · ${passage.reference}`
                            )
                          }
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-2.5 py-1 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-all"
                        >
                          <ImageIcon className="h-3 w-3" />
                          <span>Card</span>
                        </button>
                      </div>
                    )}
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
