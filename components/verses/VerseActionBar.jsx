"use client";

import { useState } from "react";
import {
  Bookmark,
  Columns2,
  Copy,
  Highlighter,
  Image as ImageIcon,
  Info,
  NotebookPen,
  Quote,
  Share2,
  X,
} from "lucide-react";
import { HIGHLIGHT_COLORS } from "@/hooks/useHighlights";
import { formatSelectionReference } from "@/lib/utils/verseKey";

export default function VerseActionBar({
  selectedVerses,
  isAllBookmarked,
  activeHighlightColor,
  distractionFree = false,
  onClearSelection,
  onCopyPlain,
  onCopyWithReference,
  onToggleBookmark,
  onSelectHighlight,
  onRemoveHighlight,
  onAddNote,
  onShare,
  onCreateCard,
  onOpenDetails,
  onCompare,
}) {
  const [showHighlightPalette, setShowHighlightPalette] = useState(false);

  if (!selectedVerses || selectedVerses.length === 0) return null;

  const reference = formatSelectionReference(selectedVerses);
  const count = selectedVerses.length;
  const primaryVerse = selectedVerses[0];

  return (
    <>
      {/* Desktop Floating Glass Verse Toolbar */}
      <div
        role="region"
        aria-label={`Actions for ${reference}`}
        className="hidden md:flex vf-animate-pop fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex-col items-center gap-2 max-w-[90vw]"
      >
        {showHighlightPalette && (
          <div className="vf-animate-pop flex items-center gap-2 rounded-full vf-glass px-4 py-2 shadow-[var(--vf-shadow-float)]">
            <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--vf-muted)] mr-1">
              Highlight
            </span>
            {HIGHLIGHT_COLORS.map((color) => (
              <button
                key={color.id}
                type="button"
                title={color.label}
                aria-label={`Highlight ${color.label}`}
                onClick={() => {
                  onSelectHighlight(color.id);
                  setShowHighlightPalette(false);
                }}
                className={`h-6 w-6 rounded-full border transition-transform hover:scale-110 ${
                  activeHighlightColor === color.id
                    ? "border-[var(--vf-text)] scale-110 ring-2 ring-[var(--vf-gold)]/45"
                    : "border-black/15"
                }`}
                style={{ backgroundColor: color.swatch }}
              />
            ))}
            {activeHighlightColor && (
              <button
                type="button"
                onClick={() => {
                  onRemoveHighlight();
                  setShowHighlightPalette(false);
                }}
                className="ml-1 rounded-full px-2.5 py-0.5 text-[11px] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              >
                Clear
              </button>
            )}
          </div>
        )}

        <div className="flex items-center gap-0.5 rounded-full vf-glass px-2.5 py-1.5 shadow-[var(--vf-shadow-float)] max-w-[90vw] overflow-x-auto vf-no-scrollbar">
          <div className="flex items-center gap-2 pl-2.5 pr-3 mr-1 border-r border-[var(--vf-border)] shrink-0">
            <span className="font-serif-display text-sm font-medium text-[var(--vf-text)] whitespace-nowrap">
              {reference}
            </span>
            {count > 1 && (
              <span className="rounded-full bg-[var(--vf-gold-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--vf-text)]">
                {count}
              </span>
            )}
          </div>

          <ActionBtn icon={Copy} label="Copy" onClick={onCopyPlain} />
          <ActionBtn icon={Quote} label="With Ref" onClick={onCopyWithReference} />
          <ActionBtn
            icon={Bookmark}
            label={isAllBookmarked ? "Saved" : "Save"}
            active={isAllBookmarked}
            onClick={onToggleBookmark}
          />
          <ActionBtn
            icon={Highlighter}
            label="Highlight"
            active={Boolean(activeHighlightColor)}
            onClick={() => setShowHighlightPalette((p) => !p)}
          />
          <ActionBtn
            icon={NotebookPen}
            label="Note"
            onClick={() => onAddNote(primaryVerse)}
          />
          <ActionBtn icon={ImageIcon} label="Card" onClick={onCreateCard} />
          {onCompare && <ActionBtn icon={Columns2} label="Compare" onClick={onCompare} />}
          <ActionBtn icon={Share2} label="Share" onClick={onShare} />
          {count === 1 && (
            <ActionBtn
              icon={Info}
              label="Details"
              onClick={() => onOpenDetails(primaryVerse)}
            />
          )}

          <button
            type="button"
            onClick={() => {
              setShowHighlightPalette(false);
              onClearSelection();
            }}
            aria-label="Clear verse selection"
            className="ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Mobile Editorial Bottom Action Sheet */}
      <div
        role="region"
        aria-label={`Mobile actions for ${reference}`}
        className={`md:hidden vf-animate-sheet fixed inset-x-0 z-40 px-3 sm:px-4 pb-2 ${
          distractionFree ? "bottom-3" : "bottom-[calc(4.5rem+env(safe-area-inset-bottom))]"
        }`}
      >
        <div className="mx-auto w-full max-w-md rounded-3xl vf-glass shadow-[var(--vf-shadow-float)] p-3.5 space-y-3">
          {/* Subtle Sheet Handle */}
          <div className="mx-auto h-1 w-9 rounded-full bg-[var(--vf-border-strong)]" aria-hidden="true" />

          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-serif-display text-base font-medium text-[var(--vf-text)] truncate">
                {reference}
              </span>
              {count > 1 && (
                <span className="rounded-full bg-[var(--vf-gold-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--vf-text)]">
                  {count} verses
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {onCompare && (
                <button
                  type="button"
                  onClick={onCompare}
                  className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2.5 text-[11px] font-medium text-[var(--vf-text-soft)] hover:border-[var(--vf-gold)]"
                >
                  <Columns2 className="h-3 w-3 text-[var(--vf-sage)]" />
                  <span>Compare</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setShowHighlightPalette(false);
                  onClearSelection();
                }}
                aria-label="Clear selection"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {showHighlightPalette && (
            <div className="flex items-center justify-between rounded-2xl bg-[var(--vf-surface)]/80 px-3.5 py-2.5">
              <div className="flex items-center gap-3">
                {HIGHLIGHT_COLORS.map((color) => (
                  <button
                    key={color.id}
                    type="button"
                    aria-label={`Highlight ${color.label}`}
                    onClick={() => {
                      onSelectHighlight(color.id);
                      setShowHighlightPalette(false);
                    }}
                    className={`h-7 w-7 rounded-full border transition-transform ${
                      activeHighlightColor === color.id
                        ? "border-[var(--vf-text)] scale-110 ring-2 ring-[var(--vf-gold)]/45"
                        : "border-black/15"
                    }`}
                    style={{ backgroundColor: color.swatch }}
                  />
                ))}
              </div>
              {activeHighlightColor && (
                <button
                  type="button"
                  onClick={() => {
                    onRemoveHighlight();
                    setShowHighlightPalette(false);
                  }}
                  className="text-xs font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                >
                  Clear
                </button>
              )}
            </div>
          )}

          <div className="grid grid-cols-4 gap-1.5">
            <MobileBtn icon={Quote} label="Copy Ref" onClick={onCopyWithReference} />
            <MobileBtn
              icon={Bookmark}
              label={isAllBookmarked ? "Saved" : "Save"}
              active={isAllBookmarked}
              onClick={onToggleBookmark}
            />
            <MobileBtn
              icon={Highlighter}
              label="Highlight"
              active={Boolean(activeHighlightColor)}
              onClick={() => setShowHighlightPalette((p) => !p)}
            />
            <MobileBtn
              icon={NotebookPen}
              label="Note"
              onClick={() => onAddNote(primaryVerse)}
            />
            <MobileBtn icon={Copy} label="Text" onClick={onCopyPlain} />
            <MobileBtn icon={ImageIcon} label="Card" onClick={onCreateCard} />
            <MobileBtn icon={Share2} label="Share" onClick={onShare} />
            {count === 1 ? (
              <MobileBtn
                icon={Info}
                label="Details"
                onClick={() => onOpenDetails(primaryVerse)}
              />
            ) : (
              <MobileBtn
                icon={X}
                label="Done"
                onClick={() => {
                  setShowHighlightPalette(false);
                  onClearSelection();
                }}
              />
            )}
          </div>
        </div>
      </div>
    </>
  );
}

function ActionBtn({ icon: Icon, label, onClick, active = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active || undefined}
      className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium whitespace-nowrap active:scale-95 transition-all ${
        active
          ? "bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
          : "text-[var(--vf-text-soft)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)]/80"
      }`}
    >
      <Icon
        className={`h-3.5 w-3.5 ${active ? "text-[var(--vf-gold)]" : ""}`}
        fill={active && label === "Saved" ? "currentColor" : "none"}
      />
      <span>{label}</span>
    </button>
  );
}

function MobileBtn({ icon: Icon, label, onClick, active = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active || undefined}
      className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl py-2 text-[11px] font-medium active:scale-[0.97] transition-all ${
        active
          ? "bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
          : "bg-[var(--vf-surface-elevated)]/85 text-[var(--vf-text-soft)] hover:bg-[var(--vf-surface)]"
      }`}
    >
      <Icon
        className={`h-4 w-4 ${active ? "text-[var(--vf-gold)]" : ""}`}
        fill={active && label === "Saved" ? "currentColor" : "none"}
      />
      <span>{label}</span>
    </button>
  );
}
