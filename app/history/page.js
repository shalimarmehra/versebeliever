"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useReadingProgress } from "@/hooks/useReadingProgress";
import { BIBLE_BOOKS, getBookById } from "@/data/bibleBooks";
import { getHindiBookName } from "@/data/hindiBookNames";
import { formatRelativeDate, getLocalDateStamp } from "@/lib/utils/verseKey";
import { useAppShell } from "@/components/shared/AppContext";
import { HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";

const TOTAL_BIBLE_CHAPTERS = 1189;
const TOTAL_OT_CHAPTERS = 929;
const TOTAL_NT_CHAPTERS = 260;

function getBucketLabel(isoString, todayStamp, yesterdayStamp) {
  if (!isoString) return "Earlier";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "Earlier";
  const stamp = getLocalDateStamp(d);
  if (stamp === todayStamp) return "Today";
  if (stamp === yesterdayStamp) return "Yesterday";
  const diffDays = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (diffDays < 7) return "This Week";
  return "Earlier";
}

export default function HistoryPage() {
  const {
    lastRead,
    history,
    completedChapters,
    readingDays,
    streak,
    markChapterCompleted,
    removeHistoryItem,
    clearHistory,
    hydrated,
  } = useReadingProgress();
  const { showToast } = useAppShell();

  const [tab, setTab] = useState("recent"); // "recent" | "completed" | "books"
  const [query, setQuery] = useState("");
  const [bookFilter, setBookFilter] = useState("started"); // "started" | "all" | "old" | "new"
  const [confirmClear, setConfirmClear] = useState(false);

  const completedSet = useMemo(() => new Set(completedChapters), [completedChapters]);

  const { otDone, ntDone, biblePct } = useMemo(() => {
    let ot = 0;
    let nt = 0;
    for (const key of completedChapters) {
      const [bookId] = key.split(":");
      const b = getBookById(bookId);
      if (b?.testament === "new") nt += 1;
      else if (b) ot += 1;
    }
    const pct = Math.min(
      100,
      Math.round((completedChapters.length / TOTAL_BIBLE_CHAPTERS) * 1000) / 10
    );
    return { otDone: ot, ntDone: nt, biblePct: pct };
  }, [completedChapters]);

  const rhythm14Days = useMemo(() => {
    if (!hydrated) return [];
    const daySet = new Set(readingDays);
    const out = [];
    const today = new Date();
    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const stamp = getLocalDateStamp(d);
      const shortDay = new Intl.DateTimeFormat("en-US", { weekday: "narrow" }).format(d);
      out.push({
        stamp,
        shortDay,
        dayNum: d.getDate(),
        active: daySet.has(stamp),
        isToday: i === 0,
      });
    }
    return out;
  }, [hydrated, readingDays]);

  const filteredHistory = useMemo(() => {
    const q = query.trim().toLowerCase();
    return history.filter((item) => {
      if (!q) return true;
      const hi = getHindiBookName(item.bookId)?.name || "";
      return `${item.reference} ${item.bookName} ${hi} ${item.translation || ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [history, query]);

  const groupedHistory = useMemo(() => {
    if (!hydrated || filteredHistory.length === 0) return [];
    const now = new Date();
    const todayStamp = getLocalDateStamp(now);
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const yesterdayStamp = getLocalDateStamp(yesterday);

    const groups = new Map();
    for (const item of filteredHistory) {
      const label = getBucketLabel(item.visitedAt, todayStamp, yesterdayStamp);
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label).push(item);
    }
    return Array.from(groups.entries()).map(([label, items]) => ({ label, items }));
  }, [filteredHistory, hydrated]);

  const completedEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return completedChapters
      .map((key) => {
        const [bookId, ch] = key.split(":");
        const book = getBookById(bookId);
        const hi = getHindiBookName(bookId)?.name || "";
        return {
          key,
          bookId,
          chapter: Number(ch),
          bookName: book?.name || bookId,
          bookOrder: book?.order || 999,
          hindiName: hi,
        };
      })
      .filter((entry) => {
        if (!q) return true;
        return `${entry.bookName} ${entry.chapter} ${entry.hindiName}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => a.bookOrder - b.bookOrder || a.chapter - b.chapter);
  }, [completedChapters, query]);

  const bookProgressRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const completedByBook = new Map();
    for (const key of completedChapters) {
      const [bookId, ch] = key.split(":");
      const chNum = Number(ch);
      if (!completedByBook.has(bookId)) completedByBook.set(bookId, new Set());
      completedByBook.get(bookId).add(chNum);
    }

    return BIBLE_BOOKS.map((b) => {
      const doneSet = completedByBook.get(b.id) || new Set();
      let nextUnread = 1;
      while (nextUnread <= b.chapters && doneSet.has(nextUnread)) {
        nextUnread += 1;
      }
      const hi = getHindiBookName(b.id)?.name || "";
      return {
        ...b,
        hindiName: hi,
        doneCount: doneSet.size,
        pct: Math.round((doneSet.size / Math.max(1, b.chapters)) * 100),
        nextChapter: nextUnread > b.chapters ? 1 : nextUnread,
      };
    }).filter((b) => {
      if (bookFilter === "started" && b.doneCount === 0) return false;
      if (bookFilter === "old" && b.testament !== "old") return false;
      if (bookFilter === "new" && b.testament !== "new") return false;
      if (!q) return true;
      return `${b.name} ${b.hindiName} ${b.category}`.toLowerCase().includes(q);
    });
  }, [bookFilter, completedChapters, query]);

  return (
    <div className="vf-container vf-page-shell space-y-5 sm:space-y-6">
      {/* Compact Header */}
      <section className="rounded-3xl vf-card p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Home</span>
            </Link>
            <h1 className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--vf-text)]">
              Reading History &amp; Progress
            </h1>
            <p className="text-xs sm:text-sm text-[var(--vf-muted)]">
              Track your daily rhythm, completed chapters, and book-by-book Bible progress.
            </p>
          </div>

          <Link
            href={`/read?book=${lastRead.bookId}&chapter=${lastRead.chapter}&verse=${lastRead.verse || 1}`}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-1.5 text-xs font-medium hover:opacity-95 active:scale-[0.98] transition-all shrink-0"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Resume {lastRead.bookName} {lastRead.chapter}</span>
          </Link>
        </div>

        {/* 4 Summary Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/45 p-3.5 space-y-0.5">
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--vf-muted)]">
              <Flame className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              <span>Rhythm</span>
            </div>
            <p className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
              {streak} {streak === 1 ? "day" : "days"}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/45 p-3.5 space-y-0.5">
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--vf-muted)]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
              <span>Completed</span>
            </div>
            <p className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
              {completedChapters.length}
              <span className="text-xs font-sans text-[var(--vf-muted)] ml-1">
                / {TOTAL_BIBLE_CHAPTERS} ({biblePct}%)
              </span>
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/45 p-3.5 space-y-0.5">
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--vf-muted)]">
              <BookOpen className="h-3.5 w-3.5 text-[var(--vf-forest)]" />
              <span>OT · NT Split</span>
            </div>
            <p className="text-sm font-semibold text-[var(--vf-text)] pt-1">
              {otDone}/{TOTAL_OT_CHAPTERS} OT · {ntDone}/{TOTAL_NT_CHAPTERS} NT
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/45 p-3.5 space-y-0.5">
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--vf-muted)]">
              <Clock className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              <span>Active Days</span>
            </div>
            <p className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
              {readingDays.length}
            </p>
          </div>
        </div>

        {/* Last 14-Day Reading Activity Strip */}
        {hydrated && rhythm14Days.length > 0 && (
          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/55 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 font-medium text-[var(--vf-muted)]">
                <Calendar className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
                Last 14 Days
              </span>
              <span className="text-[var(--vf-forest)] font-medium">
                {rhythm14Days.filter((d) => d.active).length} / 14 active days
              </span>
            </div>
            <div className="grid grid-cols-14 gap-1">
              {rhythm14Days.map((d) => (
                <div
                  key={d.stamp}
                  title={`${d.stamp}${d.active ? " (Read)" : ""}`}
                  className="flex flex-col items-center gap-1"
                >
                  <span
                    className={`h-6 w-full rounded-md border flex items-center justify-center text-[10px] font-medium transition-colors ${
                      d.active
                        ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent"
                        : d.isToday
                        ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)]/35 text-[var(--vf-text)]"
                        : "border-[var(--vf-border)] bg-[var(--vf-surface)]/45 text-[var(--vf-muted)]"
                    }`}
                  >
                    {d.dayNum}
                  </span>
                  <span className="text-[9px] text-[var(--vf-muted)]">{d.shortDay}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Tabs + Search */}
      <section className="rounded-3xl vf-card p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar" role="tablist">
            {[
              { id: "recent", label: `Recent (${history.length})` },
              { id: "completed", label: `Completed (${completedChapters.length})` },
              { id: "books", label: "66-Book Progress" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  tab === t.id
                    ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                    : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === "recent" && history.length > 0 && (
            confirmClear ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    clearHistory();
                    setConfirmClear(false);
                    showToast("Reading history cleared");
                  }}
                  className="rounded-full bg-red-600 text-white px-3 py-1 text-xs font-medium"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-2 text-xs text-[var(--vf-muted)]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1 text-xs text-[var(--vf-muted)] hover:text-red-600 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear All</span>
              </button>
            )
          )}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--vf-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search reading history"
            placeholder="Filter by book name (English or हिन्दी)..."
            className="w-full min-h-[38px] rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-bg)] pl-9 pr-8 py-1 text-xs sm:text-sm text-[var(--vf-text)] placeholder:text-[var(--vf-muted)] focus:outline-none focus:border-[var(--vf-gold)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {tab === "books" && (
          <div className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5">
            {[
              { id: "started", label: "Started Books" },
              { id: "all", label: "All 66 Books" },
              { id: "old", label: "Old Testament (39)" },
              { id: "new", label: "New Testament (27)" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={bookFilter === f.id}
                onClick={() => setBookFilter(f.id)}
                className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                  bookFilter === f.id
                    ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/60 text-[var(--vf-text)]"
                    : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/50 text-[var(--vf-muted)]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Content Panel */}
      {!hydrated ? (
        <section className="rounded-3xl vf-card p-6 space-y-3 animate-pulse" aria-label="Loading reading history">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-10 rounded-xl bg-[var(--vf-surface)]/75" />
          ))}
        </section>
      ) : tab === "recent" ? (
        groupedHistory.length === 0 ? (
          <section className="rounded-3xl vf-card p-8 text-center space-y-3">
            <p className="text-sm text-[var(--vf-muted)]">
              {history.length === 0
                ? "No reading sessions recorded yet. Open any chapter in the reader to begin."
                : "No history entries match your filter."}
            </p>
            <Link
              href="/read"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2 text-xs font-medium"
            >
              Open Reader
            </Link>
          </section>
        ) : (
          <div className="space-y-4">
            {groupedHistory.map((group) => (
              <section key={group.label} className="rounded-3xl vf-card p-4 sm:p-5 space-y-2">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-gold)] px-1">
                  {group.label}
                </h2>
                <div className="divide-y divide-[var(--vf-border)]">
                  {group.items.map((item) => {
                    const isDone = completedSet.has(`${item.bookId}:${item.chapter}`);
                    return (
                      <div
                        key={`${item.bookId}-${item.chapter}`}
                        className="flex items-center justify-between gap-2 py-2.5 px-1"
                      >
                        <Link
                          href={`/read?book=${item.bookId}&chapter=${item.chapter}&verse=${item.verse || 1}`}
                          className="min-w-0 flex-1 group"
                        >
                          <span className="text-sm font-medium text-[var(--vf-text)] group-hover:text-[var(--vf-forest)] transition-colors block truncate">
                            {item.reference}
                            <HindiReferenceTag
                              bookId={item.bookId}
                              chapter={item.chapter}
                              verse={item.verse > 1 ? item.verse : undefined}
                            />
                          </span>
                          <span className="text-[11px] text-[var(--vf-muted)]">
                            {item.translation || "WEB"} · {formatRelativeDate(item.visitedAt)}
                          </span>
                        </Link>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              markChapterCompleted(item.bookId, item.chapter, !isDone);
                              showToast(
                                isDone
                                  ? `Unmarked ${item.bookName} ${item.chapter}`
                                  : `Completed ${item.bookName} ${item.chapter}`
                              );
                            }}
                            title={isDone ? "Completed (click to unmark)" : "Mark chapter completed"}
                            aria-label={`Toggle completion for ${item.reference}`}
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
                              isDone
                                ? "border-[var(--vf-sage)] bg-[var(--vf-sage-soft)] text-[var(--vf-sage)]"
                                : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                            }`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              removeHistoryItem(item.bookId, item.chapter);
                              showToast(`Removed ${item.reference} from history`);
                            }}
                            aria-label={`Remove ${item.reference} from history`}
                            title="Remove from history"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-red-600"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )
      ) : tab === "completed" ? (
        completedEntries.length === 0 ? (
          <section className="rounded-3xl vf-card p-8 text-center space-y-2">
            <p className="text-sm text-[var(--vf-muted)]">
              {completedChapters.length === 0
                ? "Mark any chapter completed in the Reader or tap the checkmark in Recent History."
                : "No completed chapters match your search."}
            </p>
          </section>
        ) : (
          <section className="rounded-3xl vf-card p-4 sm:p-6">
            <div className="flex flex-wrap gap-2">
              {completedEntries.map((entry) => (
                <div
                  key={entry.key}
                  className="inline-flex items-center rounded-full border border-[var(--vf-sage)]/45 bg-[var(--vf-sage-soft)] pl-3 pr-1.5 py-1 text-xs font-medium text-[var(--vf-text)]"
                >
                  <Link
                    href={`/read?book=${entry.bookId}&chapter=${entry.chapter}`}
                    className="inline-flex items-center gap-1.5 hover:underline"
                  >
                    <CheckCircle2 className="h-3 w-3 text-[var(--vf-sage)]" />
                    <span>
                      {entry.bookName} {entry.chapter}
                      <HindiReferenceTag bookId={entry.bookId} chapter={entry.chapter} />
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      markChapterCompleted(entry.bookId, entry.chapter, false);
                      showToast(`Unmarked ${entry.bookName} ${entry.chapter}`);
                    }}
                    aria-label={`Unmark ${entry.bookName} ${entry.chapter}`}
                    className="ml-1.5 rounded-full p-0.5 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )
      ) : bookProgressRows.length === 0 ? (
        <section className="rounded-3xl vf-card p-8 text-center space-y-2.5">
          <p className="text-sm text-[var(--vf-muted)]">
            {bookFilter === "started"
              ? "No chapters completed yet — switch to All 66 Books to pick a book to start."
              : "No books match that search."}
          </p>
          {bookFilter === "started" && (
            <button
              type="button"
              onClick={() => setBookFilter("all")}
              className="rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-1.5 text-xs font-medium"
            >
              Show All 66 Books
            </button>
          )}
        </section>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {bookProgressRows.map((b) => (
            <Link
              key={b.id}
              href={`/read?book=${b.id}&chapter=${b.nextChapter}`}
              className="rounded-2xl vf-card p-3.5 space-y-2 hover:border-[var(--vf-gold)] transition-colors"
            >
              <div className="flex items-baseline justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-serif-display text-lg font-medium text-[var(--vf-text)] truncate block">
                    {b.name}
                    {b.hindiName && (
                      <span lang="hi" className="font-scripture-hindi text-xs text-[var(--vf-gold)] ml-1.5">
                        {b.hindiName}
                      </span>
                    )}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-[var(--vf-forest)] shrink-0">
                  {b.doneCount}/{b.chapters} ({b.pct}%)
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--vf-surface)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--vf-sage)] transition-all duration-300"
                  style={{ width: `${b.pct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[var(--vf-muted)]">
                <span>{b.category}</span>
                <span className="inline-flex items-center gap-0.5 text-[var(--vf-forest)] font-medium">
                  Ch. {b.nextChapter}
                  <ArrowRight className="h-3 w-3" />
                </span>
              </div>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
