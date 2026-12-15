"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  History,
  Trash2,
} from "lucide-react";
import { useReadingProgress } from "@/hooks/useReadingProgress";
import { getBookById } from "@/data/bibleBooks";
import { formatRelativeDate } from "@/lib/utils/verseKey";
import { useAppShell } from "@/components/shared/AppContext";
import { HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";

export default function HistoryPage() {
  const {
    lastRead,
    history,
    completedChapters,
    readingDays,
    streak,
    clearHistory,
    hydrated,
  } = useReadingProgress();
  const { showToast } = useAppShell();
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <div className="vf-container vf-page-shell space-y-6 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.18em] text-[var(--vf-muted)]">
            <History className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
            Reading Rhythm
          </p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-medium text-[var(--vf-text)] mt-1">
            Reading History & Progress
          </h1>
          <p className="text-sm text-[var(--vf-muted)] mt-1">
            A gentle overview of the chapters you have visited and completed.
          </p>
        </div>

        <Link
          href={`/read?book=${lastRead.bookId}&chapter=${lastRead.chapter}&verse=${lastRead.verse || 1}`}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-2 text-xs font-medium hover:opacity-95 active:scale-[0.98] transition-all self-start"
        >
          <BookOpen className="h-3.5 w-3.5" />
          Resume {lastRead.bookName} {lastRead.chapter}
        </Link>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-3xl vf-card p-5 space-y-1">
          <div className="flex items-center gap-2 text-xs text-[var(--vf-muted)]">
            <Flame className="h-4 w-4 text-[var(--vf-gold)]" />
            <span>Current Rhythm</span>
          </div>
          <p className="font-serif-display text-3xl font-medium text-[var(--vf-text)]">
            {streak} {streak === 1 ? "day" : "days"}
          </p>
        </div>

        <div className="rounded-3xl vf-card p-5 space-y-1">
          <div className="flex items-center gap-2 text-xs text-[var(--vf-muted)]">
            <CheckCircle2 className="h-4 w-4 text-[var(--vf-sage)]" />
            <span>Chapters Completed</span>
          </div>
          <p className="font-serif-display text-3xl font-medium text-[var(--vf-text)]">
            {completedChapters.length}
          </p>
        </div>

        <div className="rounded-3xl vf-card p-5 space-y-1">
          <div className="flex items-center gap-2 text-xs text-[var(--vf-muted)]">
            <Clock className="h-4 w-4 text-[var(--vf-forest)]" />
            <span>Active Reading Days</span>
          </div>
          <p className="font-serif-display text-3xl font-medium text-[var(--vf-text)]">
            {readingDays.length}
          </p>
        </div>
      </div>

      {/* Completed Chapters Badges */}
      {completedChapters.length > 0 && (
        <section className="rounded-3xl vf-card p-6 space-y-3">
          <h2 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
            Completed Chapters
          </h2>
          <div className="flex flex-wrap gap-2">
            {completedChapters.map((key) => {
              const [bookId, ch] = key.split(":");
              const book = getBookById(bookId);
              return (
                <Link
                  key={key}
                  href={`/read?book=${bookId}&chapter=${ch}`}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--vf-sage)]/50 bg-[var(--vf-sage-soft)] px-3.5 py-1 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                >
                  <CheckCircle2 className="h-3 w-3 text-[var(--vf-sage)]" />
                  <span>
                    {book?.name || bookId} {ch}
                    <HindiReferenceTag bookId={bookId} chapter={Number(ch)} />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Recent Reading Log */}
      <section className="rounded-3xl vf-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
            Recently Visited Passages
          </h2>
          {history.length > 0 && (
            confirmClear ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    clearHistory();
                    setConfirmClear(false);
                    showToast("Reading history cleared");
                  }}
                  className="min-h-[38px] rounded-full bg-red-600 text-white px-3.5 py-1 text-xs font-medium hover:bg-red-700"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[38px] px-2 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex min-h-[38px] items-center gap-1 px-2 text-xs text-[var(--vf-muted)] hover:text-red-600 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear History
              </button>
            )
          )}
        </div>

        {!hydrated ? (
          <div className="space-y-3 py-2 animate-pulse" aria-label="Loading reading history">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="flex items-center justify-between py-2.5">
                <div className="space-y-1.5">
                  <div className="h-4 w-32 rounded bg-[var(--vf-surface)]" />
                  <div className="h-3 w-24 rounded bg-[var(--vf-surface)]/70" />
                </div>
                <div className="h-4 w-4 rounded bg-[var(--vf-surface)]" />
              </div>
            ))}
          </div>
        ) : history.length === 0 ? (
          <div className="py-8 text-center space-y-3">
            <p className="text-sm text-[var(--vf-muted)]">
              No reading sessions recorded yet. Open any chapter in the reader to begin.
            </p>
            <Link
              href="/read"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2 text-xs font-medium hover:opacity-95 transition-opacity"
            >
              Open Reader
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-[var(--vf-border)]">
            {history.map((item) => (
              <Link
                key={`${item.bookId}-${item.chapter}`}
                href={`/read?book=${item.bookId}&chapter=${item.chapter}&verse=${item.verse || 1}`}
                className="flex min-h-[56px] items-center justify-between py-3.5 px-2 -mx-2 rounded-xl hover:bg-[var(--vf-surface)]/55 transition-colors group"
              >
                <div>
                  <span className="text-sm font-medium text-[var(--vf-text)] block">
                    {item.reference}
                    <HindiReferenceTag
                      bookId={item.bookId}
                      chapter={item.chapter}
                      verse={item.verse > 1 ? item.verse : undefined}
                    />
                  </span>
                  <span className="text-xs text-[var(--vf-muted)]">
                    {item.translation || "WEB"} • Visited {formatRelativeDate(item.visitedAt)}
                  </span>
                </div>
                <ArrowRight className="h-4 w-4 text-[var(--vf-muted)] group-hover:translate-x-0.5 transition-transform" />
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
