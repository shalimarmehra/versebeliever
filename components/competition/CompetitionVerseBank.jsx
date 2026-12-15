"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  Check,
  FileCheck2,
  Flag,
  Heart,
  Loader2,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { BIBLE_BOOKS } from "@/data/bibleBooks";
import { COMPETITION_BUCKETS } from "@/data/competitionVerses";
import { loadPassage } from "@/lib/bible/bibleProvider";
import { DEFAULT_TRANSLATION_ID, HINDI_TRANSLATION_ID } from "@/lib/bible/bibleTranslations";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useMomentLikes } from "@/hooks/useMomentLikes";

export default function CompetitionVerseBank({
  allVerses,
  sheetSet,
  masteredSet,
  weakSet = new Set(),
  toggleInSheet,
  selectAllToSheet,
  toggleMastered,
  toggleWeak,
  addCustomVerse,
  importVersesBatch,
  removeCustomVerse,
  coordinatorTranslation,
  showHindi,
  showToast,
}) {
  const { bookmarks } = useBookmarks();
  const { likedMoments } = useMomentLikes();
  const [bucketFilter, setBucketFilter] = useState("all");
  const [tierFilter, setTierFilter] = useState("all"); // all | safe | iconic | in-sheet | unmastered
  const [query, setQuery] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);

  // Add custom verse state
  const [bookId, setBookId] = useState("luke");
  const [chapter, setChapter] = useState(2);
  const [verse, setVerse] = useState(10);
  const [customText, setCustomText] = useState("");
  const [customHindiText, setCustomHindiText] = useState("");
  const [bucket, setBucket] = useState("luke");
  const [tier, setTier] = useState("safe");
  const [watchOut, setWatchOut] = useState("");
  const [fetchingVerse, setFetchingVerse] = useState(false);

  const selectedBookMeta = useMemo(
    () => BIBLE_BOOKS.find((b) => b.id === bookId) || BIBLE_BOOKS[0],
    [bookId]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allVerses.filter((v) => {
      if (bucketFilter !== "all" && v.bucket !== bucketFilter) return false;
      if (tierFilter === "safe" && v.tier !== "safe") return false;
      if (tierFilter === "iconic" && v.tier !== "iconic") return false;
      if (tierFilter === "in-sheet" && !sheetSet.has(v.id)) return false;
      if (tierFilter === "unmastered" && masteredSet.has(v.id)) return false;
      if (tierFilter === "weak" && !weakSet.has(v.id)) return false;
      if (tierFilter === "traps" && !v.watchOut) return false;
      if (!q) return true;
      return `${v.reference} ${v.hindiReference} ${v.text} ${v.hindiText}`
        .toLowerCase()
        .includes(q);
    });
  }, [allVerses, bucketFilter, masteredSet, query, sheetSet, tierFilter, weakSet]);

  const handleAutoFillFromBible = async () => {
    setFetchingVerse(true);
    try {
      const [enRes, hiRes] = await Promise.all([
        loadPassage(
          { bookId, chapter: Number(chapter), verse: Number(verse) },
          { translation: DEFAULT_TRANSLATION_ID, sourceMode: "auto" }
        ),
        loadPassage(
          { bookId, chapter: Number(chapter), verse: Number(verse) },
          { translation: HINDI_TRANSLATION_ID, sourceMode: "auto" }
        ),
      ]);
      if (enRes?.status === "ok" && enRes.verses?.[0]?.text) {
        setCustomText(enRes.verses[0].text);
      } else {
        showToast("English verse unavailable offline — type wording manually");
      }
      if (hiRes?.status === "ok" && hiRes.verses?.[0]?.text) {
        setCustomHindiText(hiRes.verses[0].text);
      }
    } finally {
      setFetchingVerse(false);
    }
  };

  const handleSubmitCustom = (e) => {
    e.preventDefault();
    if (!customText.trim()) {
      showToast("Enter the exact verse wording for your volunteer sheet");
      return;
    }
    const created = addCustomVerse({
      bookId,
      bookName: selectedBookMeta.name,
      chapter: Number(chapter),
      verse: Number(verse),
      text: customText.trim(),
      hindiText: customHindiText.trim(),
      bucket,
      tier,
      watchOut: watchOut.trim(),
      translation: coordinatorTranslation || "WEB",
    });
    if (created) {
      setCustomText("");
      setCustomHindiText("");
      setWatchOut("");
      setShowAddForm(false);
      showToast(`Added ${created.reference} to your Competition Sheet`);
    }
  };

  const safeInSheetCount = useMemo(
    () => allVerses.filter((v) => sheetSet.has(v.id) && v.tier === "safe").length,
    [allVerses, sheetSet]
  );

  const importableLibrary = useMemo(() => {
    const byCanonical = new Map();
    for (const item of [...likedMoments, ...bookmarks]) {
      if (!item?.bookId || !item?.chapter || !item?.verse || !item?.text) continue;
      const cid = `${item.bookId}:${Number(item.chapter)}:${Number(item.verse)}`;
      if (!byCanonical.has(cid)) {
        byCanonical.set(cid, item);
      }
    }
    return Array.from(byCanonical.values());
  }, [bookmarks, likedMoments]);

  const handleImportLibrary = () => {
    if (!importVersesBatch || importableLibrary.length === 0) {
      showToast("Like moments or bookmark verses first to import them here");
      return;
    }
    const { addedNew, enabledExisting } = importVersesBatch(importableLibrary);
    const total = addedNew + enabledExisting;
    showToast(
      total > 0
        ? `Imported ${total} verse${total === 1 ? "" : "s"} from your Liked & Saved library`
        : "All Liked & Saved verses are already in your Volunteer Sheet"
    );
  };

  return (
    <div className="space-y-5">
      {/* Toolbar: Search + Add Verse + Quick Sheet Fill */}
      <div className="rounded-3xl vf-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[var(--vf-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search verse, reference (Luke / लूका / John), or keyword..."
              className="w-full rounded-full border border-[var(--vf-border)] bg-[var(--vf-bg)] pl-10 pr-4 py-2 text-xs sm:text-sm text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {importVersesBatch && importableLibrary.length > 0 && (
              <button
                type="button"
                onClick={handleImportLibrary}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--vf-crimson)]/40 bg-[var(--vf-crimson-soft)]/50 px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-crimson)] transition-colors"
              >
                <Heart className="h-3.5 w-3.5 text-[var(--vf-crimson)]" fill="currentColor" />
                <span>Import Liked &amp; Saved ({importableLibrary.length})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                selectAllToSheet(filtered.map((v) => v.id));
                showToast(`Added ${filtered.length} visible verses to your Sheet`);
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
            >
              <FileCheck2 className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
              <span>Add Filtered to Sheet</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAddForm((p) => !p)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-1.5 text-xs font-medium hover:opacity-95 transition-opacity"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{showAddForm ? "Close Form" : "Add Any Verse"}</span>
            </button>
          </div>
        </div>

        {/* Add Custom / Specific Translation Verse Form */}
        {showAddForm && (
          <form
            onSubmit={handleSubmitCustom}
            className="rounded-2xl border border-[var(--vf-gold)]/45 bg-[var(--vf-bg)]/60 p-4 space-y-3.5 vf-animate-pop"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--vf-gold)]">
                Add Verse to Competition Bank (Matches Your Printout Word-for-Word)
              </p>
              <button
                type="button"
                disabled={fetchingVerse}
                onClick={handleAutoFillFromBible}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-3 py-1 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] disabled:opacity-60"
              >
                {fetchingVerse ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
                )}
                <span>Auto-Fill Text (WEB + हिन्दी)</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-4">
                <label className="block text-[11px] text-[var(--vf-muted)] mb-1">Book</label>
                <select
                  value={bookId}
                  onChange={(e) => {
                    setBookId(e.target.value);
                    setChapter(1);
                  }}
                  className="w-full rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-2 text-xs text-[var(--vf-text)]"
                >
                  {BIBLE_BOOKS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-[var(--vf-muted)] mb-1">Chapter</label>
                <input
                  type="number"
                  min={1}
                  max={selectedBookMeta.chapters}
                  value={chapter}
                  onChange={(e) => setChapter(Number(e.target.value) || 1)}
                  className="w-full rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-2 text-xs text-[var(--vf-text)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-[var(--vf-muted)] mb-1">Verse</label>
                <input
                  type="number"
                  min={1}
                  max={176}
                  value={verse}
                  onChange={(e) => setVerse(Number(e.target.value) || 1)}
                  className="w-full rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-2 text-xs text-[var(--vf-text)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-[var(--vf-muted)] mb-1">Bucket</label>
                <select
                  value={bucket}
                  onChange={(e) => setBucket(e.target.value)}
                  className="w-full rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-2 text-xs text-[var(--vf-text)]"
                >
                  {COMPETITION_BUCKETS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-[var(--vf-muted)] mb-1">Priority</label>
                <select
                  value={tier}
                  onChange={(e) => setTier(e.target.value)}
                  className="w-full rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-2 text-xs text-[var(--vf-text)]"
                >
                  <option value="safe">Safe Backup</option>
                  <option value="iconic">Iconic Popular</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-[var(--vf-muted)] mb-1">
                  Exact Spoken / Printout Text ({coordinatorTranslation})
                </label>
                <textarea
                  rows={2}
                  required
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  placeholder="Enter exact wording written on your notebook or printout..."
                  className="w-full rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-2 text-xs text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--vf-muted)] mb-1">
                  Hindi Wording (हिन्दी — optional)
                </label>
                <textarea
                  rows={2}
                  value={customHindiText}
                  onChange={(e) => setCustomHindiText(e.target.value)}
                  placeholder="वचन का हिन्दी अनुवाद (वैकल्पिक)..."
                  className="w-full font-scripture-hindi rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-2 text-xs text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <input
                type="text"
                value={watchOut}
                onChange={(e) => setWatchOut(e.target.value)}
                placeholder="Optional warning note (e.g. Watch Matthew vs Luke wording)"
                className="flex-1 rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-2 text-xs text-[var(--vf-text)]"
              />
              <button
                type="submit"
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-1.5 text-xs font-medium hover:opacity-95"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Save to Sheet</span>
              </button>
            </div>
          </form>
        )}

        {/* Speaker / Character & Book Bucket Filters */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setBucketFilter("all")}
              className={`rounded-full px-3 py-1 text-xs transition-colors ${
                bucketFilter === "all"
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] font-medium"
                  : "border border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              }`}
            >
              All Buckets ({allVerses.length})
            </button>
            {COMPETITION_BUCKETS.map((b) => {
              const active = bucketFilter === b.id;
              const count = allVerses.filter((v) => v.bucket === b.id).length;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBucketFilter(b.id)}
                  className={`rounded-full px-3 py-1 text-xs transition-colors ${
                    active
                      ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] font-medium"
                      : "border border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {b.label} {showHindi ? `· ${b.hindiLabel}` : ""} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "all", label: "All Tiers" },
                { id: "safe", label: `Safe Reserves (${safeInSheetCount} in sheet)` },
                { id: "iconic", label: "Iconic Picks" },
                { id: "in-sheet", label: `In My Sheet (${sheetSet.size})` },
                { id: "unmastered", label: "Needs Practice" },
                { id: "weak", label: `Flagged (${weakSet.size})` },
                { id: "traps", label: "Confusion Traps" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTierFilter(t.id)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    tierFilter === t.id
                      ? "bg-[var(--vf-gold-soft)] text-[var(--vf-text)] border border-[var(--vf-gold)]/50"
                      : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-[var(--vf-muted)]">
              Showing {filtered.length} verses
            </span>
          </div>
        </div>
      </div>

      {/* Verse Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filtered.map((item) => {
          const inSheet = sheetSet.has(item.id);
          const mastered = masteredSet.has(item.id);
          const isWeak = weakSet.has(item.id);
          return (
            <article
              key={item.id}
              className={`rounded-2xl vf-card p-4 sm:p-5 flex flex-col justify-between gap-3 transition-colors ${
                mastered
                  ? "border-[var(--vf-sage)]/60 bg-[var(--vf-surface-elevated)]"
                  : isWeak
                  ? "border-amber-500/45 bg-[var(--vf-surface-elevated)]"
                  : inSheet
                  ? "border-[var(--vf-border-strong)]"
                  : "opacity-75"
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="font-serif-display text-base sm:text-lg font-medium text-[var(--vf-forest)]">
                      {item.reference}
                    </span>
                    {showHindi && item.hindiReference && (
                      <span
                        lang="hi"
                        className="font-scripture-hindi text-xs sm:text-sm font-medium text-[var(--vf-muted)]"
                      >
                        · {item.hindiReference}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                        item.tier === "safe"
                          ? "bg-[var(--vf-sage-soft)] text-[var(--vf-forest)]"
                          : "bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                      }`}
                    >
                      {item.tier === "safe" ? "Safe Reserve" : "Iconic"}
                    </span>
                    {item.isCustom && (
                      <button
                        type="button"
                        onClick={() => removeCustomVerse(item.id)}
                        aria-label={`Delete custom verse ${item.reference}`}
                        className="rounded-full p-1 text-[var(--vf-muted)] hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Launchpad & Chapter Context Link */}
                <div className="rounded-xl bg-[var(--vf-bg)]/70 border border-[var(--vf-border)] px-3 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <span className="block text-[var(--vf-muted)]">
                      Launch (<span className="text-[var(--vf-text)] font-medium">&lt;3s start</span>):{" "}
                      <strong className="text-[var(--vf-forest)]">{item.launchpad}</strong>
                    </span>
                    {showHindi && item.hindiLaunchpad && (
                      <span lang="hi" className="block font-scripture-hindi text-[var(--vf-muted)]">
                        शुरुआत: <strong className="text-[var(--vf-text)]">{item.hindiLaunchpad}</strong>
                      </span>
                    )}
                  </div>
                  {item.bookId && item.bookId !== "custom" && (
                    <Link
                      href={`/read?book=${item.bookId}&chapter=${item.chapter}&verse=${item.verse}`}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--vf-gold)] hover:underline shrink-0"
                    >
                      <BookOpen className="h-3 w-3" />
                      <span>Context</span>
                    </Link>
                  )}
                </div>

                <p className="font-scripture-newsreader text-sm sm:text-[15px] leading-relaxed text-[var(--vf-text)]">
                  &ldquo;{item.text}&rdquo;
                </p>

                {showHindi && item.hindiText && (
                  <p
                    lang="hi"
                    className="font-scripture-hindi text-xs sm:text-sm text-[var(--vf-text-soft)] border-l-2 border-[var(--vf-gold)]/45 pl-2.5"
                  >
                    &ldquo;{item.hindiText}&rdquo;
                  </p>
                )}

                {item.watchOut && (
                  <p className="flex items-start gap-1.5 rounded-xl bg-[var(--vf-gold-soft)]/50 px-2.5 py-1.5 text-[11px] text-[var(--vf-text)]">
                    <AlertTriangle className="h-3.5 w-3.5 text-[var(--vf-gold)] shrink-0 mt-0.5" />
                    <span>{item.watchOut}</span>
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--vf-border)]">
                <button
                  type="button"
                  onClick={() => toggleInSheet(item.id)}
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    inSheet
                      ? "bg-[var(--vf-forest-soft)] text-[var(--vf-forest)] border border-[var(--vf-forest)]/30"
                      : "border border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  <FileCheck2 className="h-3.5 w-3.5" />
                  <span>{inSheet ? "In Volunteer Sheet" : "+ Add to Sheet"}</span>
                </button>

                <div className="flex flex-wrap items-center gap-1.5">
                  {toggleWeak && (
                    <button
                      type="button"
                      onClick={() => {
                        const flagged = toggleWeak(item.id);
                        showToast(
                          flagged
                            ? `Flagged ${item.reference} for extra 3s drill`
                            : `Cleared drill flag on ${item.reference}`
                        );
                      }}
                      title="Flag verse for focused review"
                      className={`inline-flex min-h-[34px] items-center gap-1 rounded-full px-2.5 py-1 text-xs transition-colors ${
                        isWeak
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/40 font-medium"
                          : "border border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                      }`}
                    >
                      <Flag className="h-3 w-3" />
                      <span>{isWeak ? "Flagged" : "Flag"}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      const added = toggleMastered(item.id);
                      showToast(
                        added
                          ? `Marked ${item.reference} competition-ready`
                          : `Unmarked ${item.reference}`
                      );
                    }}
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      mastered
                        ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                        : "border border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                    }`}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>{mastered ? "Lock-Solid" : "Mark Ready"}</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
