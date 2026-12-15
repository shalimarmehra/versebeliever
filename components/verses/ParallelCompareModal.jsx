"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Columns2, Copy, Loader2, X } from "lucide-react";
import { loadChapter } from "@/lib/bible/bibleProvider";
import {
  DEFAULT_TRANSLATION_ID,
  HINDI_TRANSLATION_ID,
  VERIFIED_TRANSLATIONS,
  getTranslationMeta,
} from "@/lib/bible/bibleTranslations";
import { copyToClipboard } from "@/lib/utils/share";
import { useAppShell } from "@/components/shared/AppContext";
import { HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";

export default function ParallelCompareModal({
  book,
  chapter,
  selectedVerses = [],
  primaryVerses = [],
  primaryTxId = DEFAULT_TRANSLATION_ID,
  sourceMode = "auto",
  onClose,
}) {
  const { showToast } = useAppShell();
  const dialogRef = useRef(null);

  const otherTranslations = useMemo(() => {
    const others = VERIFIED_TRANSLATIONS.filter((t) => t.id !== primaryTxId);
    const hindi = others.find((t) => t.id === HINDI_TRANSLATION_ID);
    const english = others.filter((t) => t.id !== HINDI_TRANSLATION_ID);
    return hindi ? [hindi, ...english] : english;
  }, [primaryTxId]);

  const [compareTxId, setCompareTxId] = useState(() => {
    if (primaryTxId !== HINDI_TRANSLATION_ID) {
      return HINDI_TRANSLATION_ID;
    }
    return otherTranslations.find((t) => t.id === DEFAULT_TRANSLATION_ID)?.id || otherTranslations[0]?.id || "BSB";
  });
  const [showFullChapter, setShowFullChapter] = useState(selectedVerses.length === 0);
  const [compareData, setCompareData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const t = setTimeout(() => dialogRef.current?.focus(), 30);
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        onClose?.();
      }
    };
    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKeyDown, { capture: true });
    };
  }, [onClose]);

  useEffect(() => {
    if (!book?.id || !chapter) return undefined;
    let cancelled = false;
    loadChapter(book.id, chapter, {
      translation: compareTxId,
      sourceMode: sourceMode === "local" && compareTxId !== DEFAULT_TRANSLATION_ID ? "auto" : sourceMode,
    }).then((res) => {
      if (cancelled) return;
      if (res?.status === "ok") {
        setCompareData(res);
        setErrorMsg("");
      } else {
        setCompareData(null);
        setErrorMsg(res?.error || "Could not load comparison translation right now.");
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [book?.id, chapter, compareTxId, sourceMode]);

  const handleSelectCompareTx = (nextId) => {
    if (nextId === compareTxId) return;
    setLoading(true);
    setErrorMsg("");
    setCompareTxId(nextId);
  };

  const primaryMeta = getTranslationMeta(primaryTxId) || { abbreviation: "WEB", name: "World English Bible" };
  const compareMeta = getTranslationMeta(compareTxId) || { abbreviation: compareTxId, name: compareTxId };

  const visibleRows = useMemo(() => {
    const sourceList =
      !showFullChapter && selectedVerses.length > 0 ? selectedVerses : primaryVerses;
    const compareMap = new Map(
      (compareData?.verses || []).map((v) => [Number(v.verse), v])
    );
    return sourceList.map((pv) => ({
      verse: Number(pv.verse),
      primaryText: pv.text,
      compareText: compareMap.get(Number(pv.verse))?.text || null,
      reference: pv.reference,
    }));
  }, [compareData?.verses, primaryVerses, selectedVerses, showFullChapter]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/45 backdrop-blur-xs p-0 md:p-6 vf-animate-fade"
      role="dialog"
      aria-modal="true"
      aria-label={`Compare translations for ${book?.name} ${chapter}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-4xl max-h-[90dvh] rounded-t-3xl md:rounded-3xl vf-card overflow-hidden flex flex-col vf-animate-sheet md:vf-animate-pop focus:outline-none"
      >
        {/* Drag Handle */}
        <div className="shrink-0 flex justify-center pt-2.5 pb-1 md:hidden bg-[var(--vf-surface)]/55">
          <span className="h-1 w-10 rounded-full bg-[var(--vf-border-strong)]" />
        </div>

        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 border-b border-[var(--vf-border)] px-4 sm:px-6 py-3.5 bg-[var(--vf-surface)]/55">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--vf-sage-soft)] text-[var(--vf-sage)]">
              <Columns2 className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-serif-display text-lg sm:text-xl font-medium text-[var(--vf-text)] truncate">
                Parallel Comparison · {book?.name} {chapter}
                <HindiReferenceTag bookId={book?.id} chapter={chapter} />
              </h2>
              <p className="text-xs text-[var(--vf-muted)] truncate">
                {primaryMeta.abbreviation} alongside {compareMeta.abbreviation}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close parallel comparison"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/60 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Translation Selector Strip */}
        <div className="shrink-0 border-b border-[var(--vf-border)] px-4 sm:px-6 py-3 bg-[var(--vf-bg)]/70 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar max-w-full">
            <span className="text-[11px] font-medium text-[var(--vf-muted)] mr-1 shrink-0">
              Compare with:
            </span>
            {otherTranslations.slice(0, 7).map((tx) => {
              const active = tx.id === compareTxId;
              const isHi = tx.id === HINDI_TRANSLATION_ID;
              return (
                <button
                  key={tx.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectCompareTx(tx.id)}
                  className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                      : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {isHi ? "हिन्दी IRV" : tx.abbreviation}
                </button>
              );
            })}
          </div>

          {selectedVerses.length > 0 && (
            <button
              type="button"
              onClick={() => setShowFullChapter((p) => !p)}
              className="rounded-full border border-[var(--vf-border)] px-3 py-1 text-xs text-[var(--vf-forest)] hover:border-[var(--vf-gold)]"
            >
              {showFullChapter ? `Selected Only (${selectedVerses.length})` : "Show Full Chapter"}
            </button>
          )}
        </div>

        {/* Parallel Verse Columns */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-3">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-[var(--vf-muted)]">
              <Loader2 className="h-5 w-5 animate-spin text-[var(--vf-gold)]" />
              <span>Loading {compareMeta.name}...</span>
            </div>
          ) : errorMsg ? (
            <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/45 p-5 text-center space-y-2">
              <p className="text-sm font-medium text-[var(--vf-text)]">
                Could not load {compareMeta.name}
              </p>
              <p className="text-xs text-[var(--vf-muted)]">{errorMsg}</p>
            </div>
          ) : (
            visibleRows.map((row) => (
              <div
                key={row.verse}
                className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--vf-gold)]">
                    {row.reference || `${book?.name} ${chapter}:${row.verse}`}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      const combined = `${row.reference || `${book?.name} ${chapter}:${row.verse}`}\n[${primaryMeta.abbreviation}] ${row.primaryText}\n[${compareMeta.abbreviation}] ${row.compareText || "—"}`;
                      const ok = await copyToClipboard(combined);
                      if (ok) showToast(`Copied verse ${row.verse} comparison`);
                    }}
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)]"
                  >
                    <Copy className="h-3 w-3" />
                    <span>Copy pair</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 md:gap-6">
                  <div>
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--vf-muted)] mb-1">
                      {primaryMeta.abbreviation}
                    </span>
                    <p className="font-scripture-newsreader text-[15px] sm:text-base leading-relaxed text-[var(--vf-text)]">
                      {row.primaryText}
                    </p>
                  </div>

                  <div className="pt-2.5 md:pt-0 border-t md:border-t-0 md:border-l border-[var(--vf-border)] md:pl-5">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--vf-gold)] mb-1">
                      {compareTxId === HINDI_TRANSLATION_ID
                        ? "हिन्दी · IRV"
                        : compareMeta.abbreviation}
                    </span>
                    <p
                      lang={compareTxId === HINDI_TRANSLATION_ID ? "hi" : "en"}
                      className={`${
                        compareTxId === HINDI_TRANSLATION_ID
                          ? "font-scripture-hindi"
                          : "font-scripture-newsreader"
                      } text-[15px] sm:text-base leading-relaxed text-[var(--vf-text-soft)]`}
                    >
                      {row.compareText || "Verse not included in comparison translation."}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
