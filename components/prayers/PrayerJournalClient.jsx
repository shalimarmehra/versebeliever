"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Check,
  CheckCircle2,
  Heart,
  HeartHandshake,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { NAMES_OF_GOD } from "@/data/discoverCollections";
import { JESUS_PRAYER_TITLES } from "@/data/jesusGloryData";
import { parseScriptureReference, formatVerseReference } from "@/lib/bible/bibleReferences";
import { usePrayers } from "@/hooks/usePrayers";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";
import { useAppShell } from "@/components/shared/AppContext";
import { HindiCompanionBlock, HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";
import { formatRelativeDate } from "@/lib/utils/verseKey";

const PRAYER_TABS = [
  { id: "active", label: "Active Prayers" },
  { id: "intercession", label: "Praying for Others" },
  { id: "answered", label: "Answered & Praise" },
];

const CATEGORY_OPTIONS = [
  { id: "personal", label: "Personal Request" },
  { id: "intercession", label: "Someone Else" },
  { id: "praise", label: "Praise & Gratitude" },
];

const QUICK_ANCHOR_VERSES = [
  "Philippians 4:6-7",
  "Psalm 23:1",
  "Isaiah 41:10",
  "Matthew 11:28",
];

export default function PrayerJournalClient() {
  const { prayers, addPrayer, toggleAnswered, deletePrayer } = usePrayers();
  const hydrated = useIsHydrated();
  const { showToast } = useAppShell();

  const [tab, setTab] = useState("active");
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [category, setCategory] = useState("personal");
  const [lordNameId, setLordNameId] = useState("");
  const [verseInput, setVerseInput] = useState("");
  const [answeringId, setAnsweringId] = useState(null);
  const [answerDraft, setAnswerDraft] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;

    const selectedLord = NAMES_OF_GOD.find((n) => n.id === lordNameId);
    const parsedRef = verseInput.trim() ? parseScriptureReference(verseInput) : null;
    const validBook = parsedRef && !parsedRef.outOfRangeChapter ? parsedRef.book : null;

    addPrayer({
      title: cleanTitle,
      details,
      category,
      lordNameId,
      anchorRef: validBook
        ? formatVerseReference({
            bookId: validBook.id,
            chapter: parsedRef.chapter,
            verse: parsedRef.verse || 1,
            endVerse: parsedRef.endVerse,
          })
        : selectedLord
        ? `${selectedLord.name} (${selectedLord.meaning})`
        : "",
      bookId: validBook?.id || selectedLord?.bookId || "",
      chapter: validBook ? parsedRef.chapter : selectedLord?.chapter || 0,
      verse: validBook ? parsedRef.verse || 1 : selectedLord?.verse || 0,
    });

    setTitle("");
    setDetails("");
    setLordNameId("");
    setVerseInput("");
    setTab(category === "praise" ? "answered" : category === "intercession" ? "intercession" : "active");
    showToast(category === "praise" ? "Praise added to gratitude log" : "Prayer saved locally");
  };

  const counts = useMemo(() => {
    const list = hydrated ? prayers : [];
    return {
      active: list.filter((p) => p.status !== "answered").length,
      intercession: list.filter((p) => p.status !== "answered" && p.category === "intercession").length,
      answered: list.filter((p) => p.status === "answered").length,
    };
  }, [hydrated, prayers]);

  const visiblePrayers = useMemo(() => {
    const list = hydrated ? prayers : [];
    if (tab === "answered") return list.filter((p) => p.status === "answered");
    if (tab === "intercession") {
      return list.filter((p) => p.status !== "answered" && p.category === "intercession");
    }
    return list.filter((p) => p.status !== "answered");
  }, [hydrated, prayers, tab]);

  return (
    <div className="vf-container vf-page-shell space-y-6 sm:space-y-8">
      {/* Header */}
      <section className="rounded-3xl vf-card p-5 sm:p-8 border border-[var(--vf-gold)]/40 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.18em] text-[var(--vf-gold)]">
              <HeartHandshake className="h-3.5 w-3.5" />
              Private Prayer &amp; Praise Log
            </span>
            <h1 className="font-serif-display text-3xl sm:text-4xl font-medium text-[var(--vf-text)]">
              Prayer Journal
            </h1>
            <p className="text-sm text-[var(--vf-muted)] max-w-2xl leading-relaxed">
              Keep your requests, prayers for loved ones, and answered praises organized privately on
              your device—anchored to Scripture promises and Names of the LORD.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3.5 py-1.5 text-xs">
              <Heart className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              <strong className="font-semibold text-[var(--vf-text)]">{counts.active}</strong>
              <span className="text-[var(--vf-muted)]">active</span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3.5 py-1.5 text-xs">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
              <strong className="font-semibold text-[var(--vf-text)]">{counts.answered}</strong>
              <span className="text-[var(--vf-muted)]">answered &amp; praises</span>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Add Prayer Card */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-3xl vf-card p-6 space-y-4 border border-[var(--vf-border)]"
        >
          <h2 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
            Write a Prayer or Praise
          </h2>

          <div className="space-y-1.5">
            <label htmlFor="prayer-title" className="block text-xs font-medium text-[var(--vf-muted)]">
              Request or Praise Title
            </label>
            <input
              id="prayer-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Wisdom for upcoming work decision..."
              className="w-full min-h-[42px] rounded-xl border border-[var(--vf-border-strong)] bg-[var(--vf-bg)] px-3.5 py-2 text-base sm:text-sm text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[var(--vf-muted)]">Category</span>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={category === opt.id}
                  onClick={() => setCategory(opt.id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    category === opt.id
                      ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                      : "border border-[var(--vf-border)] bg-[var(--vf-surface)]/70 text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="prayer-details" className="block text-xs font-medium text-[var(--vf-muted)]">
              Details / Reflection (optional)
            </label>
            <textarea
              id="prayer-details"
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Share honestly what you're bringing before the Lord..."
              className="w-full rounded-xl border border-[var(--vf-border-strong)] bg-[var(--vf-bg)] px-3.5 py-2.5 text-base sm:text-sm text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="prayer-lord-name" className="block text-xs font-medium text-[var(--vf-muted)]">
              Call on a Name of the LORD (optional)
            </label>
            <select
              id="prayer-lord-name"
              value={lordNameId}
              onChange={(e) => setLordNameId(e.target.value)}
              className="w-full min-h-[40px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)] px-3 py-2 text-xs text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
            >
              <option value="">None selected</option>
              {NAMES_OF_GOD.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name} — {n.meaning}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[var(--vf-muted)]">
              Pray in the Name of Jesus (His Titles &amp; Promises)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {JESUS_PRAYER_TITLES.map((jt) => (
                <button
                  key={jt.id}
                  type="button"
                  onClick={() => {
                    setVerseInput(jt.anchorRef);
                    if (!title.trim()) setTitle(`Prayer to ${jt.name}`);
                  }}
                  title={jt.meaning}
                  className="rounded-full border border-[var(--vf-gold)]/45 bg-[var(--vf-gold-soft)]/45 px-2.5 py-1 text-[11px] font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                >
                  {jt.name} · {jt.anchorRef}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="prayer-verse" className="block text-xs font-medium text-[var(--vf-muted)]">
              Anchor Scripture Reference (optional)
            </label>
            <input
              id="prayer-verse"
              type="text"
              value={verseInput}
              onChange={(e) => setVerseInput(e.target.value)}
              placeholder="e.g. Philippians 4:6-7"
              className="w-full min-h-[40px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)] px-3.5 py-1.5 text-base sm:text-xs text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
            />
            <div className="flex flex-wrap gap-1 pt-0.5">
              {QUICK_ANCHOR_VERSES.map((ref) => (
                <button
                  key={ref}
                  type="button"
                  onClick={() => setVerseInput(ref)}
                  className="rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] px-2.5 py-0.5 text-[11px] text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                >
                  {ref}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-2 text-sm font-medium hover:opacity-95 transition-opacity"
          >
            <Plus className="h-4 w-4" />
            <span>Save to Journal</span>
          </button>
        </form>

        {/* Right: Prayer Tabs & List */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Prayer categories">
            {PRAYER_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`min-h-[38px] rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                  tab === t.id
                    ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/60 text-[var(--vf-text)]"
                    : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/70 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                {t.label} ({counts[t.id]})
              </button>
            ))}
          </div>

          {visiblePrayers.length === 0 ? (
            <div className="rounded-3xl vf-surface p-8 text-center space-y-2.5">
              <Sparkles className="h-6 w-6 text-[var(--vf-gold)] mx-auto" />
              <h3 className="font-serif-display text-xl text-[var(--vf-text)]">
                {tab === "answered"
                  ? "Answered prayers will gather here"
                  : "Quiet space ready for your prayers"}
              </h3>
              <p className="text-xs sm:text-sm text-[var(--vf-muted)] max-w-md mx-auto">
                Add a prayer request, intercede for someone you love, or log an answered praise to
                remember God&apos;s faithfulness over time.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {visiblePrayers.map((item) => {
                const isAnswered = item.status === "answered";
                const showAnswerForm = answeringId === item.id;
                const catLabel =
                  CATEGORY_OPTIONS.find((c) => c.id === item.category)?.label || "Prayer";

                return (
                  <article
                    key={item.id}
                    className={`rounded-2xl vf-card p-5 space-y-3 border ${
                      isAnswered ? "border-[var(--vf-sage)]/45" : "border-[var(--vf-border)]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[var(--vf-gold-soft)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--vf-text)]">
                            {catLabel}
                          </span>
                          <span className="text-[11px] text-[var(--vf-muted)]">
                            {formatRelativeDate(item.updatedAt)}
                          </span>
                        </div>
                        <h3 className="font-serif-display text-xl font-medium text-[var(--vf-text)] mt-1">
                          {item.title}
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          deletePrayer(item.id);
                          showToast("Removed from journal");
                        }}
                        aria-label={`Delete prayer ${item.title}`}
                        className="p-1.5 text-[var(--vf-muted)] hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {item.details && (
                      <p className="text-sm text-[var(--vf-text-soft)] leading-relaxed whitespace-pre-wrap">
                        {item.details}
                      </p>
                    )}

                    {item.answerNote && isAnswered && (
                      <div className="rounded-xl bg-[var(--vf-sage-soft)] border border-[var(--vf-sage)]/30 px-3.5 py-2.5 text-xs text-[var(--vf-text)] leading-relaxed">
                        <strong className="text-[var(--vf-forest)]">Answered Praise Note: </strong>
                        {item.answerNote}
                      </div>
                    )}

                    {showAnswerForm && !isAnswered && (
                      <div className="rounded-xl bg-[var(--vf-surface)] p-3 space-y-2 border border-[var(--vf-border)]">
                        <label className="block text-xs font-medium text-[var(--vf-text)]">
                          How did God answer? (optional gratitude note)
                        </label>
                        <input
                          type="text"
                          value={answerDraft}
                          onChange={(e) => setAnswerDraft(e.target.value)}
                          placeholder="Note God's faithfulness..."
                          className="w-full min-h-[38px] rounded-lg border border-[var(--vf-border)] bg-[var(--vf-bg)] px-3 py-1.5 text-xs text-[var(--vf-text)]"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              toggleAnswered(item.id, answerDraft);
                              setAnsweringId(null);
                              setAnswerDraft("");
                              showToast("Moved to Answered & Praise");
                            }}
                            className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-3.5 py-1.5 text-xs font-medium"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>Save as Answered</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAnsweringId(null);
                              setAnswerDraft("");
                            }}
                            className="text-xs text-[var(--vf-muted)] px-2 py-1"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {item.bookId && (
                      <HindiCompanionBlock
                        bookId={item.bookId}
                        chapter={item.chapter || 1}
                        verse={item.verse || 1}
                        showReference={false}
                        compact
                      />
                    )}

                    <div className="pt-2.5 border-t border-[var(--vf-border)] flex flex-wrap items-center justify-between gap-2">
                      {item.bookId ? (
                        <Link
                          href={`/read?book=${item.bookId}&chapter=${item.chapter}&verse=${item.verse || 1}`}
                          className="inline-flex flex-wrap items-center gap-1 text-xs font-medium text-[var(--vf-forest)] hover:underline"
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>{item.anchorRef || "Open Anchor Verse"}</span>
                          <HindiReferenceTag
                            bookId={item.bookId}
                            chapter={item.chapter || 1}
                            verse={item.verse || 1}
                          />
                        </Link>
                      ) : (
                        <span className="text-[11px] text-[var(--vf-muted)]">Stored privately</span>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          if (isAnswered) {
                            toggleAnswered(item.id);
                            showToast("Moved back to active prayers");
                          } else {
                            setAnsweringId(item.id);
                            setAnswerDraft("");
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                          isAnswered
                            ? "border-[var(--vf-sage)] bg-[var(--vf-sage-soft)] text-[var(--vf-forest)]"
                            : "border-[var(--vf-gold)]/55 bg-[var(--vf-gold-soft)]/50 text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{isAnswered ? "Answered (Reopen)" : "Mark Answered"}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
