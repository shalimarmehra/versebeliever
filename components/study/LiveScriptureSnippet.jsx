"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  BookOpen,
  Copy,
  Image as ImageIcon,
  NotebookPen,
} from "lucide-react";
import { getPassageFromDataset, loadPassage } from "@/lib/bible/bibleProvider";
import { formatVerseReference } from "@/lib/bible/bibleReferences";
import { getTranslationMeta, resolveTranslationId } from "@/lib/bible/bibleTranslations";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useNotes } from "@/hooks/useNotes";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";
import { useAppShell } from "@/components/shared/AppContext";
import { HindiCompanionBlock, HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";
import { copyToClipboard } from "@/lib/utils/share";

function specSignature(txId, spec) {
  return `${txId}:${spec.bookId}:${spec.chapter}:${spec.verse}:${spec.endVerse || spec.verse}`;
}

export default function LiveScriptureSnippet({ spec, titlePrefix = "", compact = false }) {
  const { preferences } = useReadingPreferences();
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const { getNotesForVerse } = useNotes();
  const hydrated = useIsHydrated();
  const { openNoteModal, openVerseCardModal, showToast } = useAppShell();

  const [remoteState, setRemoteState] = useState(null);

  const activeTxId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });
  const activeTxAbbr = getTranslationMeta(activeTxId)?.abbreviation || "WEB";
  const sig = spec ? specSignature(activeTxId, spec) : "";

  useEffect(() => {
    if (!hydrated || !spec?.bookId) return;
    let cancelled = false;
    loadPassage(spec, {
      translation: activeTxId,
      sourceMode: preferences.dataSourceMode || "auto",
    }).then((res) => {
      if (!cancelled && res?.status === "ok") {
        setRemoteState({ sig, data: res });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeTxId, hydrated, preferences.dataSourceMode, sig, spec]);

  const passage = useMemo(() => {
    if (!spec?.bookId) return null;
    if (hydrated && remoteState?.sig === sig && remoteState.data) {
      return remoteState.data;
    }
    const lookupTx = hydrated ? activeTxId : "ENGWEBP";
    const opts = { skipCustom: !hydrated, skipClientCache: !hydrated };
    return (
      getPassageFromDataset(spec, lookupTx, opts) ||
      getPassageFromDataset(spec, "ENGWEBP", opts)
    );
  }, [activeTxId, hydrated, remoteState, sig, spec]);

  if (!spec?.bookId) return null;

  const fallbackRef = formatVerseReference({
    bookId: spec.bookId,
    chapter: spec.chapter,
    verse: spec.verse,
    endVerse: spec.endVerse,
  });

  const reference = passage?.reference || fallbackRef;
  const displayTx = passage?.translation || activeTxAbbr;
  const firstVerse = passage?.verses?.[0];
  const saved = firstVerse ? isBookmarked(firstVerse.key) : false;
  const verseNotes = firstVerse ? getNotesForVerse(firstVerse) : [];

  const handleSave = () => {
    if (!firstVerse || !passage) return;
    const isNowSaved = toggleBookmark(
      { ...firstVerse, text: passage.text, reference: passage.reference },
      { collectionId: "favorites" }
    );
    showToast(isNowSaved ? `Saved ${passage.reference}` : "Removed bookmark");
  };

  return (
    <div
      className={`rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/45 ${
        compact ? "p-3 space-y-2" : "p-3.5 sm:p-4 space-y-2.5"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--vf-forest)]">
          {reference} · {displayTx}
          <HindiReferenceTag
            bookId={spec.bookId}
            chapter={spec.chapter}
            verse={spec.verse}
            endVerse={spec.endVerse}
          />
        </span>
        <Link
          href={`/read?book=${spec.bookId}&chapter=${spec.chapter}&verse=${spec.verse}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--vf-forest)] hover:underline"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Read Chapter</span>
        </Link>
      </div>

      {passage?.text ? (
        <div className="space-y-1.5">
          <blockquote className="font-scripture-newsreader text-sm sm:text-[15px] leading-relaxed text-[var(--vf-text)]">
            &ldquo;{passage.text}&rdquo;
          </blockquote>
          <HindiCompanionBlock
            bookId={spec.bookId}
            chapter={spec.chapter}
            verse={spec.verse}
            endVerse={spec.endVerse}
            primaryTranslationId={activeTxId}
            showReference={false}
            compact={compact}
          />
        </div>
      ) : (
        <p className="text-xs italic text-[var(--vf-muted)]">
          Loading {reference}...
        </p>
      )}

      {passage && !compact && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <button
            type="button"
            aria-pressed={saved}
            onClick={handleSave}
            className={`inline-flex min-h-[32px] items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs transition-all ${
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
                  text: titlePrefix ? `${titlePrefix}: ${passage.text}` : passage.text,
                  reference: passage.reference,
                },
                verseNotes[0] || null
              );
            }}
            className={`inline-flex min-h-[32px] items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs transition-all ${
              verseNotes.length > 0
                ? "border-[var(--vf-sage)]/60 bg-[var(--vf-sage-soft)] text-[var(--vf-text)] font-medium"
                : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
            }`}
          >
            <NotebookPen className="h-3 w-3 text-[var(--vf-sage)]" />
            <span>{verseNotes.length > 0 ? `Note (${verseNotes.length})` : "Note"}</span>
          </button>

          <button
            type="button"
            onClick={async () => {
              const ok = await copyToClipboard(
                `"${passage.text}" — ${passage.reference} (${displayTx})`
              );
              if (ok) showToast(`Copied ${passage.reference}`);
            }}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-2.5 py-0.5 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-all"
          >
            <Copy className="h-3 w-3" />
            <span>Copy</span>
          </button>

          <button
            type="button"
            onClick={() =>
              openVerseCardModal(
                passage.verses,
                titlePrefix ? `${titlePrefix} · ${passage.reference}` : passage.reference
              )
            }
            className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-2.5 py-0.5 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-all"
          >
            <ImageIcon className="h-3 w-3" />
            <span>Card</span>
          </button>
        </div>
      )}
    </div>
  );
}
