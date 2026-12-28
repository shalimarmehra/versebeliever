"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Heart,
  Pencil,
  Pin,
  Plus,
  Search,
  Sparkles,
  Trash2,
  User,
  X,
} from "lucide-react";
import { NAMES_OF_GOD } from "@/data/discoverCollections";
import { JESUS_PRAYER_TITLES } from "@/data/jesusGloryData";
import { parseScriptureReference, formatVerseReference } from "@/lib/bible/bibleReferences";
import { usePrayers } from "@/hooks/usePrayers";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";
import { useAppShell } from "@/components/shared/AppContext";
import LiveScriptureSnippet from "@/components/study/LiveScriptureSnippet";
import { copyToClipboard } from "@/lib/utils/share";
import { formatRelativeDate, getLocalDateStamp } from "@/lib/utils/verseKey";

const PRAYER_TABS = [
  { id: "active", label: "Active" },
  { id: "pinned", label: "Pinned" },
  { id: "intercession", label: "For Others" },
  { id: "answered", label: "Answered" },
  { id: "all", label: "All" },
];

const CATEGORY_OPTIONS = [
  { id: "personal", label: "Personal" },
  { id: "intercession", label: "For Someone" },
  { id: "family", label: "Family & Church" },
  { id: "guidance", label: "Wisdom" },
  { id: "healing", label: "Healing & Peace" },
  { id: "praise", label: "Praise" },
];

const CATEGORY_MAP = Object.fromEntries(CATEGORY_OPTIONS.map((c) => [c.id, c.label]));
const LORD_NAME_MAP = Object.fromEntries(NAMES_OF_GOD.map((n) => [n.id, n]));

const QUICK_ANCHOR_VERSES = [
  "Philippians 4:6-7",
  "Psalm 23:1",
  "Isaiah 41:10",
  "Matthew 11:28",
  "Proverbs 3:5-6",
];

const GUIDED_TEMPLATES = [
  {
    id: "acts",
    label: "ACTS Pattern",
    title: "Daily ACTS Prayer",
    category: "personal",
    verse: "Matthew 6:9-13",
    details:
      "Adoration: Lord, I praise You for who You are.\nConfession: Cleanse my heart where I have fallen short.\nThanksgiving: Thank You for Your grace and provision today.\nSupplication: Hear my specific request:",
  },
  {
    id: "peace",
    label: "Peace & Trust",
    title: "Laying Anxiety Before the LORD",
    category: "healing",
    verse: "Philippians 4:6-7",
    details:
      "Lord, I surrender this burden into Your hands and ask for Your peace to guard my heart and mind.",
  },
  {
    id: "wisdom",
    label: "Clear Guidance",
    title: "Seeking Wisdom & Direction",
    category: "guidance",
    verse: "James 1:5",
    details:
      "Father, make the right path clear, open the doors You intend, and give me patience to wait on You.",
  },
];

const ACTS_GUIDE = [
  { letter: "A", name: "Adoration", prompt: "Honor God's character & Names first." },
  { letter: "C", name: "Confession", prompt: "Bring honesty before grace cleanly." },
  { letter: "T", name: "Thanksgiving", prompt: "Recall blessings & answered prayers." },
  { letter: "S", name: "Supplication", prompt: "Ask boldly for yourself and others." },
];

export default function PrayerJournalClient() {
  const {
    prayers,
    addPrayer,
    updatePrayer,
    togglePinned,
    logPrayed,
    toggleAnswered,
    deletePrayer,
  } = usePrayers();
  const hydrated = useIsHydrated();
  const { showToast } = useAppShell();

  const [tab, setTab] = useState("active");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileComposerOpen, setMobileComposerOpen] = useState(false);
  const [showActsGuide, setShowActsGuide] = useState(false);
  const [showScriptureDrawer, setShowScriptureDrawer] = useState(false);

  // Composer / Edit state
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [category, setCategory] = useState("personal");
  const [personName, setPersonName] = useState("");
  const [lordNameId, setLordNameId] = useState("");
  const [verseInput, setVerseInput] = useState("");
  const [pinned, setPinned] = useState(false);

  // Inline answered note prompt
  const [answeringId, setAnsweringId] = useState(null);
  const [answerDraft, setAnswerDraft] = useState("");

  const todayStamp = hydrated ? getLocalDateStamp(new Date()) : "";

  const resetComposer = () => {
    setEditingId(null);
    setTitle("");
    setDetails("");
    setCategory("personal");
    setPersonName("");
    setLordNameId("");
    setVerseInput("");
    setPinned(false);
  };

  const handleStartEdit = (item) => {
    setEditingId(item.id);
    setTitle(item.title || "");
    setDetails(item.details || "");
    setCategory(item.category || "personal");
    setPersonName(item.personName || "");
    setLordNameId(item.lordNameId || "");
    setVerseInput(item.bookId ? item.anchorRef || "" : "");
    setPinned(Boolean(item.pinned));
    setShowScriptureDrawer(Boolean(item.lordNameId || item.bookId));
    setMobileComposerOpen(true);
  };

  const handleApplyTemplate = (tpl) => {
    setTitle(tpl.title);
    setCategory(tpl.category);
    setDetails(tpl.details);
    setVerseInput(tpl.verse);
    setShowScriptureDrawer(true);
    setMobileComposerOpen(true);
  };

  const resolveScriptureAnchor = () => {
    const selectedLord = NAMES_OF_GOD.find((n) => n.id === lordNameId);
    const parsedRef = verseInput.trim() ? parseScriptureReference(verseInput) : null;
    const validBook = parsedRef && !parsedRef.outOfRangeChapter ? parsedRef.book : null;
    return {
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
      endVerse: validBook ? parsedRef.endVerse || 0 : 0,
    };
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;

    const anchor = resolveScriptureAnchor();

    if (editingId) {
      updatePrayer(editingId, {
        title: cleanTitle,
        details,
        category,
        personName,
        lordNameId,
        pinned,
        ...anchor,
      });
      showToast("Prayer updated");
      resetComposer();
      setMobileComposerOpen(false);
      return;
    }

    addPrayer({
      title: cleanTitle,
      details,
      category,
      personName,
      lordNameId,
      pinned,
      ...anchor,
    });

    resetComposer();
    setMobileComposerOpen(false);
    setTab(
      category === "praise"
        ? "answered"
        : category === "intercession"
        ? "intercession"
        : "active"
    );
    showToast(category === "praise" ? "Praise added to gratitude log" : "Prayer saved locally");
  };

  const counts = useMemo(() => {
    const list = hydrated ? prayers : [];
    const prayedToday = list.filter(
      (p) => p.lastPrayedAt && todayStamp && getLocalDateStamp(new Date(p.lastPrayedAt)) === todayStamp
    ).length;
    return {
      active: list.filter((p) => p.status !== "answered").length,
      pinned: list.filter((p) => p.pinned && p.status !== "answered").length,
      intercession: list.filter(
        (p) => p.status !== "answered" && (p.category === "intercession" || Boolean(p.personName))
      ).length,
      answered: list.filter((p) => p.status === "answered").length,
      all: list.length,
      prayedToday,
    };
  }, [hydrated, prayers, todayStamp]);

  const visiblePrayers = useMemo(() => {
    const list = hydrated ? prayers : [];
    const q = searchQuery.trim().toLowerCase();

    return list
      .filter((p) => {
        if (tab === "active" && p.status === "answered") return false;
        if (tab === "pinned" && (!p.pinned || p.status === "answered")) return false;
        if (
          tab === "intercession" &&
          (p.status === "answered" || (p.category !== "intercession" && !p.personName))
        ) {
          return false;
        }
        if (tab === "answered" && p.status !== "answered") return false;
        if (categoryFilter !== "all" && p.category !== categoryFilter) return false;
        if (!q) return true;
        const lordName = LORD_NAME_MAP[p.lordNameId];
        return [
          p.title,
          p.details,
          p.personName,
          p.anchorRef,
          p.answerNote,
          lordName?.name,
          lordName?.meaning,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(q);
      })
      .slice()
      .sort((a, b) => {
        if (Boolean(b.pinned) !== Boolean(a.pinned)) {
          return Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
        }
        return new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime();
      });
  }, [categoryFilter, hydrated, prayers, searchQuery, tab]);

  const handleCopyVisibleList = async () => {
    if (visiblePrayers.length === 0) return;
    const text = visiblePrayers
      .map((p, i) => {
        const who = p.personName ? ` [For: ${p.personName}]` : "";
        const ref = p.anchorRef ? ` (${p.anchorRef})` : "";
        const note = p.status === "answered" && p.answerNote ? `\n   Answered: ${p.answerNote}` : "";
        return `${i + 1}. ${p.title}${who}${ref}${p.details ? `\n   ${p.details}` : ""}${note}`;
      })
      .join("\n\n");
    const ok = await copyToClipboard(text);
    if (ok) showToast(`Copied ${visiblePrayers.length} prayer${visiblePrayers.length === 1 ? "" : "s"}`);
  };

  return (
    <div className="vf-container vf-page-shell space-y-5 sm:space-y-6">
      {/* Compact Header & Clear Status Overview */}
      <section className="rounded-3xl vf-card p-4 sm:p-6 space-y-3.5">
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
              Prayer Journal
            </h1>
            <p className="text-xs sm:text-sm text-[var(--vf-muted)] max-w-xl">
              Track requests, intercessions, daily prayers, and answered praises anchored to Scripture.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              aria-expanded={showActsGuide}
              onClick={() => setShowActsGuide((prev) => !prev)}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                showActsGuide
                  ? "bg-[var(--vf-gold-soft)] border-[var(--vf-gold)]/70 text-[var(--vf-text)]"
                  : "border-[var(--vf-border)] bg-[var(--vf-surface)]/70 text-[var(--vf-text-soft)] hover:border-[var(--vf-gold)]"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              <span>ACTS Guide</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (editingId) resetComposer();
                setMobileComposerOpen((prev) => !prev);
              }}
              className="lg:hidden inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-3.5 py-1.5 text-xs font-medium hover:opacity-95"
            >
              {mobileComposerOpen ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              <span>{mobileComposerOpen ? "Close" : "New Prayer"}</span>
            </button>
          </div>
        </div>

        {/* Clear 4-Metric Snapshot Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/50 px-3 py-2 flex items-center justify-between">
            <span className="text-[var(--vf-muted)]">Active</span>
            <strong className="font-semibold text-[var(--vf-text)]">{counts.active}</strong>
          </div>
          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/50 px-3 py-2 flex items-center justify-between">
            <span className="text-[var(--vf-muted)]">Pinned</span>
            <strong className="font-semibold text-[var(--vf-gold)]">{counts.pinned}</strong>
          </div>
          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/50 px-3 py-2 flex items-center justify-between">
            <span className="text-[var(--vf-muted)]">Prayed Today</span>
            <strong className="font-semibold text-[var(--vf-forest)]">{counts.prayedToday}</strong>
          </div>
          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/50 px-3 py-2 flex items-center justify-between">
            <span className="text-[var(--vf-muted)]">Answered</span>
            <strong className="font-semibold text-[var(--vf-sage)]">{counts.answered}</strong>
          </div>
        </div>

        {/* Optional Collapsible ACTS Prayer Pattern Helper */}
        {showActsGuide && (
          <div className="rounded-2xl border border-[var(--vf-gold)]/40 bg-[var(--vf-gold-soft)]/35 p-3.5 sm:p-4 space-y-3 vf-animate-pop">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--vf-text)]">
                ACTS Guided Prayer Structure
              </span>
              <button
                type="button"
                onClick={() => handleApplyTemplate(GUIDED_TEMPLATES[0])}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-3 py-1 text-[11px] font-medium hover:opacity-95"
              >
                <Plus className="h-3 w-3" />
                <span>Start ACTS Prayer</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {ACTS_GUIDE.map((step) => (
                <div
                  key={step.letter}
                  className="rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/80 px-3 py-2 space-y-0.5"
                >
                  <p className="text-xs font-semibold text-[var(--vf-forest)]">
                    <span className="text-[var(--vf-gold)] mr-1">{step.letter}</span>
                    {step.name}
                  </p>
                  <p className="text-[11px] text-[var(--vf-text-soft)]">{step.prompt}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Add / Edit Prayer Composer (Toggleable on Mobile, Visible on Desktop) */}
        <form
          onSubmit={handleSubmit}
          className={`lg:col-span-5 rounded-3xl vf-card p-4 sm:p-6 space-y-4 border border-[var(--vf-border)] ${
            mobileComposerOpen ? "block" : "hidden lg:block"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
              {editingId ? "Edit Prayer Entry" : "Write a Prayer or Praise"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  resetComposer();
                  setMobileComposerOpen(false);
                }}
                className="text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              >
                Cancel Edit
              </button>
            )}
          </div>

          {/* Guided Quick Starters */}
          {!editingId && (
            <div className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5">
              <span className="shrink-0 text-[11px] text-[var(--vf-muted)]">Templates:</span>
              {GUIDED_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleApplyTemplate(tpl)}
                  className="shrink-0 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)]/65 px-2.5 py-1 text-[11px] font-medium text-[var(--vf-text-soft)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          )}

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[var(--vf-muted)]">Type</span>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={category === opt.id}
                  onClick={() => setCategory(opt.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    category === opt.id
                      ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                      : "border border-[var(--vf-border)] bg-[var(--vf-surface)]/60 text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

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
              placeholder="e.g. Wisdom for work transition..."
              className="w-full min-h-[40px] rounded-xl border border-[var(--vf-border-strong)] bg-[var(--vf-bg)] px-3.5 py-2 text-sm text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label htmlFor="prayer-person" className="block text-xs font-medium text-[var(--vf-muted)]">
                Praying For (optional)
              </label>
              <input
                id="prayer-person"
                type="text"
                value={personName}
                onChange={(e) => setPersonName(e.target.value)}
                placeholder="e.g. Mom, Church..."
                className="w-full min-h-[38px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)] px-3 py-1.5 text-xs text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
              />
            </div>

            <div className="flex items-end">
              <button
                type="button"
                aria-pressed={pinned}
                onClick={() => setPinned((p) => !p)}
                className={`w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                  pinned
                    ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                    : "border-[var(--vf-border)] bg-[var(--vf-surface)]/50 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                <Pin className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
                <span>{pinned ? "Pinned Priority" : "Pin to Top"}</span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="prayer-details" className="block text-xs font-medium text-[var(--vf-muted)]">
              Notes &amp; Reflection (optional)
            </label>
            <textarea
              id="prayer-details"
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Write clearly what you're bringing before the Lord..."
              className="w-full rounded-xl border border-[var(--vf-border-strong)] bg-[var(--vf-bg)] px-3.5 py-2 text-sm text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
            />
          </div>

          {/* Collapsible Scripture & Divine Names Attachment */}
          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/35 overflow-hidden">
            <button
              type="button"
              aria-expanded={showScriptureDrawer}
              onClick={() => setShowScriptureDrawer((p) => !p)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium text-[var(--vf-text)] hover:bg-[var(--vf-surface)]/60 transition-colors"
            >
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
                <span>
                  Attach Scripture or Name of God
                  {verseInput || lordNameId ? " (set)" : " (optional)"}
                </span>
              </span>
              {showScriptureDrawer ? (
                <ChevronUp className="h-3.5 w-3.5 text-[var(--vf-muted)]" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-[var(--vf-muted)]" />
              )}
            </button>

            {showScriptureDrawer && (
              <div className="p-3.5 pt-2 space-y-3 border-t border-[var(--vf-border)]/70">
                <div className="space-y-1">
                  <label htmlFor="prayer-verse" className="block text-[11px] font-medium text-[var(--vf-muted)]">
                    Anchor Verse Reference
                  </label>
                  <input
                    id="prayer-verse"
                    type="text"
                    value={verseInput}
                    onChange={(e) => setVerseInput(e.target.value)}
                    placeholder="e.g. Philippians 4:6-7"
                    className="w-full min-h-[38px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)] px-3 py-1.5 text-xs text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
                  />
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {QUICK_ANCHOR_VERSES.map((ref) => (
                      <button
                        key={ref}
                        type="button"
                        onClick={() => setVerseInput(ref)}
                        className="rounded-full border border-[var(--vf-border)] bg-[var(--vf-bg)] px-2 py-0.5 text-[10px] text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                      >
                        {ref}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="prayer-lord-name" className="block text-[11px] font-medium text-[var(--vf-muted)]">
                    Call on a Name of the LORD
                  </label>
                  <select
                    id="prayer-lord-name"
                    value={lordNameId}
                    onChange={(e) => setLordNameId(e.target.value)}
                    className="w-full min-h-[38px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)] px-3 py-1.5 text-xs text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
                  >
                    <option value="">None selected</option>
                    {NAMES_OF_GOD.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.name} — {n.meaning}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <span className="block text-[11px] font-medium text-[var(--vf-muted)]">
                    Pray in the Name of Jesus
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {JESUS_PRAYER_TITLES.map((jt) => (
                      <button
                        key={jt.id}
                        type="button"
                        onClick={() => {
                          setVerseInput(jt.anchorRef);
                          if (!title.trim()) setTitle(`Prayer to ${jt.name}`);
                        }}
                        title={jt.meaning}
                        className="rounded-full border border-[var(--vf-gold)]/45 bg-[var(--vf-gold-soft)]/45 px-2 py-0.5 text-[10px] font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                      >
                        {jt.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            className="w-full inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-2 text-sm font-medium hover:opacity-95 transition-opacity"
          >
            {editingId ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            <span>{editingId ? "Save Changes" : "Save to Journal"}</span>
          </button>
        </form>

        {/* Right: Search, Tabs, Filters & Prayer Cards */}
        <div className="lg:col-span-7 space-y-4">
          {/* Status Tabs + Search + Type Filter */}
          <div className="rounded-3xl vf-card p-3.5 sm:p-4 space-y-3">
            <div className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5" role="tablist" aria-label="Prayer views">
              {PRAYER_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    tab === t.id
                      ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                      : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {t.label} ({counts[t.id]})
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="h-3.5 w-3.5 text-[var(--vf-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search prayers"
                  placeholder="Search prayers, names, verses, or praises..."
                  className="w-full min-h-[38px] rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-bg)] pl-9 pr-8 py-1 text-xs sm:text-sm text-[var(--vf-text)] placeholder:text-[var(--vf-muted)] focus:outline-none focus:border-[var(--vf-gold)]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {visiblePrayers.length > 0 && (
                <button
                  type="button"
                  onClick={handleCopyVisibleList}
                  className="shrink-0 inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)]/70 px-3 py-1 text-xs font-medium text-[var(--vf-text-soft)] hover:border-[var(--vf-gold)]"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy List</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5">
              <button
                type="button"
                aria-pressed={categoryFilter === "all"}
                onClick={() => setCategoryFilter("all")}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  categoryFilter === "all"
                    ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/60 text-[var(--vf-text)]"
                    : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/50 text-[var(--vf-muted)]"
                }`}
              >
                All Types
              </button>
              {CATEGORY_OPTIONS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={categoryFilter === c.id}
                  onClick={() => setCategoryFilter(c.id)}
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    categoryFilter === c.id
                      ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/60 text-[var(--vf-text)]"
                      : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/50 text-[var(--vf-muted)]"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Prayer Cards List */}
          {visiblePrayers.length === 0 ? (
            <div className="rounded-3xl vf-surface p-8 text-center space-y-3">
              <Sparkles className="h-6 w-6 text-[var(--vf-gold)] mx-auto" />
              <h3 className="font-serif-display text-xl text-[var(--vf-text)]">
                {searchQuery || categoryFilter !== "all"
                  ? "No prayers match that filter"
                  : tab === "answered"
                  ? "Answered prayers will gather here"
                  : tab === "pinned"
                  ? "No pinned prayers yet"
                  : "Quiet space ready for your prayers"}
              </h3>
              <p className="text-xs sm:text-sm text-[var(--vf-muted)] max-w-md mx-auto">
                {searchQuery || categoryFilter !== "all"
                  ? "Clear your search or filter, or add a new request anchored in Scripture."
                  : "Tap + New Prayer (or choose a guided template) to track requests, daily praying, and God's answers cleanly."}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {(searchQuery || categoryFilter !== "all") ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setCategoryFilter("all");
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-1.5 text-xs font-medium"
                  >
                    <span>Reset Filters</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setMobileComposerOpen(true)}
                    className="lg:hidden inline-flex items-center gap-1 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-1.5 text-xs font-medium"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Write First Prayer</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {visiblePrayers.map((item) => {
                const isAnswered = item.status === "answered";
                const showAnswerForm = answeringId === item.id;
                const catLabel = CATEGORY_MAP[item.category] || "Prayer";
                const lordObj = item.lordNameId ? LORD_NAME_MAP[item.lordNameId] : null;
                const prayedToday =
                  Boolean(item.lastPrayedAt) &&
                  Boolean(todayStamp) &&
                  getLocalDateStamp(new Date(item.lastPrayedAt)) === todayStamp;

                return (
                  <article
                    key={item.id}
                    className={`rounded-2xl vf-card p-4 sm:p-5 space-y-3 border transition-colors ${
                      isAnswered
                        ? "border-[var(--vf-sage)]/45"
                        : item.pinned
                        ? "border-[var(--vf-gold)]/65"
                        : "border-[var(--vf-border)]"
                    }`}
                  >
                    {/* Header Metadata + Card Actions */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-[var(--vf-surface)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--vf-text)]">
                            {catLabel}
                          </span>
                          {item.pinned && !isAnswered && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/45 px-2 py-0.5 text-[10px] font-semibold text-[var(--vf-text)]">
                              <Pin className="h-2.5 w-2.5 text-[var(--vf-gold)]" />
                              Pinned
                            </span>
                          )}
                          {item.personName && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-forest-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--vf-forest)]">
                              <User className="h-2.5 w-2.5" />
                              For: {item.personName}
                            </span>
                          )}
                          {lordObj && (
                            <span className="rounded-full border border-[var(--vf-border)] px-2 py-0.5 text-[10px] text-[var(--vf-gold)]">
                              {lordObj.name}
                            </span>
                          )}
                        </div>

                        <h3 className="font-serif-display text-lg sm:text-xl font-medium text-[var(--vf-text)] leading-snug">
                          {item.title}
                        </h3>

                        <p className="text-[11px] text-[var(--vf-muted)]">
                          Added {formatRelativeDate(item.createdAt)}
                          {(item.prayedCount || 0) > 0 && ` · Prayed ${item.prayedCount}×`}
                          {isAnswered && item.answeredAt && ` · Answered ${formatRelativeDate(item.answeredAt)}`}
                        </p>
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        {!isAnswered && (
                          <button
                            type="button"
                            onClick={() => {
                              togglePinned(item.id);
                              showToast(item.pinned ? "Unpinned prayer" : "Pinned to top");
                            }}
                            aria-label={item.pinned ? `Unpin ${item.title}` : `Pin ${item.title}`}
                            title={item.pinned ? "Unpin" : "Pin priority"}
                            className={`p-1.5 rounded-full transition-colors ${
                              item.pinned
                                ? "text-[var(--vf-gold)] bg-[var(--vf-gold-soft)]/60"
                                : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                            }`}
                          >
                            <Pin className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleStartEdit(item)}
                          aria-label={`Edit prayer ${item.title}`}
                          title="Edit"
                          className="p-1.5 rounded-full text-[var(--vf-muted)] hover:text-[var(--vf-text)] transition-colors"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deletePrayer(item.id);
                            showToast("Removed from journal");
                          }}
                          aria-label={`Delete prayer ${item.title}`}
                          title="Delete"
                          className="p-1.5 rounded-full text-[var(--vf-muted)] hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {item.details && (
                      <p className="text-xs sm:text-sm text-[var(--vf-text-soft)] leading-relaxed whitespace-pre-wrap">
                        {item.details}
                      </p>
                    )}

                    {/* Verbatim English + Hindi Scripture Anchor */}
                    {item.bookId && item.chapter > 0 && (
                      <LiveScriptureSnippet
                        spec={{
                          bookId: item.bookId,
                          chapter: item.chapter,
                          verse: item.verse || 1,
                          ...(item.endVerse > item.verse ? { endVerse: item.endVerse } : {}),
                        }}
                        titlePrefix={item.title}
                        compact
                      />
                    )}

                    {item.answerNote && isAnswered && (
                      <div className="rounded-xl bg-[var(--vf-sage-soft)] border border-[var(--vf-sage)]/30 px-3.5 py-2.5 text-xs text-[var(--vf-text)] leading-relaxed">
                        <strong className="text-[var(--vf-forest)]">Answered Praise Note: </strong>
                        {item.answerNote}
                      </div>
                    )}

                    {showAnswerForm && !isAnswered && (
                      <div className="rounded-xl bg-[var(--vf-surface)] p-3 space-y-2 border border-[var(--vf-border)] vf-animate-pop">
                        <label className="block text-xs font-medium text-[var(--vf-text)]">
                          How did God answer? (optional praise note)
                        </label>
                        <input
                          type="text"
                          value={answerDraft}
                          onChange={(e) => setAnswerDraft(e.target.value)}
                          placeholder="Record God's faithfulness..."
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

                    {/* Thumb-Friendly Prayer Card Footer */}
                    <div className="pt-2.5 border-t border-[var(--vf-border)]/70 flex flex-wrap items-center justify-between gap-2">
                      {!isAnswered ? (
                        <button
                          type="button"
                          onClick={() => {
                            logPrayed(item.id);
                            showToast(`Prayed for "${item.title}"`);
                          }}
                          className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                            prayedToday
                              ? "border-[var(--vf-forest)]/30 bg-[var(--vf-forest-soft)] text-[var(--vf-forest)]"
                              : "border-[var(--vf-border)] bg-[var(--vf-surface)]/70 text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                          }`}
                        >
                          <Heart
                            className="h-3.5 w-3.5 text-[var(--vf-crimson)]"
                            fill={prayedToday ? "currentColor" : "none"}
                          />
                          <span>
                            {prayedToday
                              ? `Prayed Today (${item.prayedCount || 1}×)`
                              : "Log Prayed"}
                          </span>
                        </button>
                      ) : (
                        <span className="text-[11px] font-medium text-[var(--vf-sage)]">
                          Praise recorded
                        </span>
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
                        className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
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
