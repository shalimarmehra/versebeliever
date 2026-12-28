"use client";

import Link from "next/link";
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Columns2,
  Copy,
  Image as ImageIcon,
  Info,
  Link2,
  NotebookPen,
  Pause,
  Play,
  Share2,
  Shuffle,
  Wind,
  X,
} from "lucide-react";

const AUTO_FLOW_OPTIONS = [
  { ms: 0, label: "Off" },
  { ms: 8000, label: "8s" },
  { ms: 15000, label: "15s" },
];

export default function MomentsMoreSheet({
  slide,
  hindiRef,
  hindiBookName,
  showHindi,
  hasCompanionText,
  notesCount,
  crossRefsCount,
  activeIndex,
  slidesLength,
  autoAdvanceMs,
  breathGuide,
  onPrev,
  onNext,
  onShuffle,
  onOpenNote,
  onOpenCompare,
  onOpenCard,
  onCopy,
  onShare,
  onOpenDetails,
  onChangeAutoAdvance,
  onToggleBreathGuide,
  onClose,
}) {
  if (!slide) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="More Verse Actions"
      className="md:hidden fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-xs vf-animate-fade"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-h-[86dvh] overflow-y-auto vf-animate-sheet rounded-t-3xl vf-card p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4">
        <div className="mx-auto h-1 w-10 rounded-full bg-[var(--vf-border-strong)]" />

        {/* Header with active verse context */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-gold)]">
              Verse Actions · {activeIndex + 1} / {slidesLength}
            </p>
            <h2 className="font-serif-display text-lg font-medium text-[var(--vf-text)] truncate">
              {slide.reference}
              {showHindi && hindiRef ? (
                <span lang="hi" className="text-sm font-normal text-[var(--vf-muted)]">
                  {" "}
                  · {hindiRef}
                </span>
              ) : null}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close verse actions"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* One-Handed Quick Navigation Controls */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={activeIndex === 0}
            onClick={() => {
              onPrev();
              onClose();
            }}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/70 px-3 text-xs font-medium text-[var(--vf-text)] disabled:opacity-35 active:scale-[0.98]"
          >
            <ChevronUp className="h-4 w-4" />
            <span>Previous</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onShuffle();
              onClose();
            }}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-[var(--vf-forest)] px-3 text-xs font-medium text-[var(--vf-accent-text)] active:scale-[0.98]"
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span>Shuffle</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onNext();
              onClose();
            }}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/70 px-3 text-xs font-medium text-[var(--vf-text)] active:scale-[0.98]"
          >
            <span>Next</span>
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>

        {/* Study & Share Actions */}
        <div className="grid grid-cols-2 gap-2">
          <ActionTile
            icon={NotebookPen}
            label="Personal Note"
            subtitle={notesCount > 0 ? `${notesCount} saved` : "Write reflection"}
            active={notesCount > 0}
            onClick={() => {
              onClose();
              onOpenNote();
            }}
          />

          <ActionTile
            icon={Columns2}
            label="Compare"
            subtitle="WEB · KJV · IRV"
            onClick={() => {
              onClose();
              onOpenCompare();
            }}
          />

          <ActionTile
            icon={ImageIcon}
            label="Verse Card"
            subtitle="Create image card"
            onClick={() => {
              onClose();
              onOpenCard();
            }}
          />

          <ActionTile
            icon={crossRefsCount > 0 ? Link2 : Info}
            label="Verse Details"
            subtitle={
              crossRefsCount > 0 ? `${crossRefsCount} cross-refs` : "Context & history"
            }
            active={crossRefsCount > 0}
            onClick={() => {
              onClose();
              onOpenDetails();
            }}
          />

          <ActionTile
            icon={Copy}
            label="Copy Verse"
            subtitle={showHindi && hasCompanionText ? "EN + HI included" : slide.translation}
            onClick={async () => {
              onClose();
              await onCopy();
            }}
          />

          <ActionTile
            icon={Share2}
            label="Share"
            subtitle="Send to someone"
            onClick={async () => {
              onClose();
              await onShare();
            }}
          />
        </div>

        {/* Read Full Chapter Shortcut */}
        <Link
          href={`/read?book=${slide.bookId}&chapter=${slide.chapter}&verse=${slide.verse}`}
          onClick={onClose}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.98] transition-all"
        >
          <BookOpen className="h-4 w-4 text-[var(--vf-sage)] shrink-0" />
          <span>
            Read {slide.bookName} Chapter {slide.chapter}
            {showHindi && hindiBookName ? ` · ${hindiBookName}` : ""}
          </span>
        </Link>

        {/* Meditation Flow Controls */}
        <div className="pt-2 border-t border-[var(--vf-border)] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--vf-text)]">
              {autoAdvanceMs > 0 ? (
                <Pause className="h-4 w-4 text-[var(--vf-gold)]" />
              ) : (
                <Play className="h-4 w-4 text-[var(--vf-muted)]" />
              )}
              <span>Auto-Advance Stream</span>
            </span>
            <div className="inline-flex rounded-full border border-[var(--vf-border)] p-0.5 bg-[var(--vf-surface)]/75">
              {AUTO_FLOW_OPTIONS.map((opt) => (
                <button
                  key={opt.ms}
                  type="button"
                  onClick={() => onChangeAutoAdvance(opt.ms)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    autoAdvanceMs === opt.ms
                      ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                      : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            aria-pressed={breathGuide}
            onClick={onToggleBreathGuide}
            className={`w-full flex min-h-[44px] items-center justify-between rounded-2xl border px-3.5 py-2 text-xs font-medium transition-colors ${
              breathGuide
                ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)]/55 text-[var(--vf-text)]"
                : "border-[var(--vf-border)] text-[var(--vf-muted)]"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Wind className="h-4 w-4 text-[var(--vf-sage)]" />
              <span>Stillness Breath Halo</span>
            </span>
            <span>{breathGuide ? "On" : "Off"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function ActionTile({ icon: Icon, label, subtitle, active = false, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-[56px] items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-all active:scale-[0.98] ${
        active
          ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)]/55"
          : "border-[var(--vf-border)] bg-[var(--vf-bg)]/65 hover:border-[var(--vf-gold)]/55"
      }`}
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
          active
            ? "bg-[var(--vf-gold-soft)] text-[var(--vf-gold)]"
            : "bg-[var(--vf-surface)] text-[var(--vf-text-soft)]"
        }`}
      >
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-semibold text-[var(--vf-text)] truncate">
          {label}
        </span>
        {subtitle && (
          <span className="block text-[11px] text-[var(--vf-muted)] truncate">
            {subtitle}
          </span>
        )}
      </span>
    </button>
  );
}
