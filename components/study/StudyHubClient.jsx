"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  Cross,
  Flame,
  HeartHandshake,
  Library,
  MapPin,
  ScrollText,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { BIBLE_BOOKS } from "@/data/bibleBooks";
import { BIBLE_BOOK_GUIDE_MAP } from "@/data/bibleBooksGuide";
import { BIBLE_CHARACTER_MAP } from "@/data/bibleCharacters";
import {
  MIRACLE_CATEGORIES,
  MIRACLES_OF_SCRIPTURE,
  PARABLE_THEMES,
  PARABLES_OF_JESUS,
} from "@/data/parablesAndMiracles";
import { formatVerseReference } from "@/lib/bible/bibleReferences";
import LiveScriptureSnippet from "@/components/study/LiveScriptureSnippet";

const PanelSkeleton = () => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    <div className="h-52 rounded-3xl vf-card animate-pulse" />
    <div className="h-52 rounded-3xl vf-card animate-pulse" />
  </div>
);

const ExaltJesusSection = dynamic(
  () => import("@/components/discover/ExaltJesusSection"),
  { loading: PanelSkeleton }
);
const JohnsSevenSignsPanel = dynamic(
  () => import("@/components/study/JesusFulfillmentPanels").then((m) => m.JohnsSevenSignsPanel),
  { loading: PanelSkeleton }
);
const JesusIAmPanel = dynamic(
  () => import("@/components/study/ChristAndLifePanels").then((m) => m.JesusIAmPanel),
  { loading: PanelSkeleton }
);
const BeatitudesAndLovePanel = dynamic(
  () => import("@/components/study/ChristAndLifePanels").then((m) => m.BeatitudesAndLovePanel),
  { loading: PanelSkeleton }
);
const SpiritAndArmorPanel = dynamic(
  () => import("@/components/study/ChristAndLifePanels").then((m) => m.SpiritAndArmorPanel),
  { loading: PanelSkeleton }
);
const CovenantsAndFaithPanel = dynamic(
  () => import("@/components/study/CovenantsAndProphecyPanels").then((m) => m.CovenantsAndFaithPanel),
  { loading: PanelSkeleton }
);
const PropheciesPanel = dynamic(
  () => import("@/components/study/CovenantsAndProphecyPanels").then((m) => m.PropheciesPanel),
  { loading: PanelSkeleton }
);
const SevenChurchesPanel = dynamic(
  () => import("@/components/study/CovenantsAndProphecyPanels").then((m) => m.SevenChurchesPanel),
  { loading: PanelSkeleton }
);
const GreatPrayersPanel = dynamic(
  () => import("@/components/study/WorshipAndContextPanels").then((m) => m.GreatPrayersPanel),
  { loading: PanelSkeleton }
);
const PsalmsBySeasonPanel = dynamic(
  () => import("@/components/study/WorshipAndContextPanels").then((m) => m.PsalmsBySeasonPanel),
  { loading: PanelSkeleton }
);
const FeastsAndTabernaclePanel = dynamic(
  () => import("@/components/study/WorshipAndContextPanels").then((m) => m.FeastsAndTabernaclePanel),
  { loading: PanelSkeleton }
);
const TribesAndKingsPanel = dynamic(
  () => import("@/components/study/WorshipAndContextPanels").then((m) => m.TribesAndKingsPanel),
  { loading: PanelSkeleton }
);
const PlacesSymbolsCreationPanel = dynamic(
  () => import("@/components/study/WorshipAndContextPanels").then((m) => m.PlacesSymbolsCreationPanel),
  { loading: PanelSkeleton }
);

const STUDY_PILLARS = [
  {
    id: "narratives",
    label: "Books & Narratives",
    icon: Library,
    tabs: [
      { id: "books", label: "66-Book Library" },
      { id: "parables", label: "Parables of Jesus" },
      { id: "miracles", label: "Miracles of Scripture" },
    ],
  },
  {
    id: "christ-life",
    label: "Christ & Discipleship",
    icon: Cross,
    tabs: [
      { id: "i-am", label: 'Jesus "I AM" & Titles' },
      { id: "exalt-jesus", label: "Exalted Name & Cross" },
      { id: "seven-signs", label: "John's 7 Signs & I AM" },
      { id: "beatitudes", label: "Beatitudes & 1 Cor 13" },
      { id: "spirit-armor", label: "Fruit of Spirit & Armor" },
    ],
  },
  {
    id: "covenants-prophecy",
    label: "Covenants & Prophecy",
    icon: ScrollText,
    tabs: [
      { id: "covenants", label: "Covenants & Heb 11" },
      { id: "prophecies", label: "OT → NT Prophecies" },
      { id: "churches", label: "7 Churches (Rev 2–3)" },
    ],
  },
  {
    id: "worship",
    label: "Prayers, Psalms & Feasts",
    icon: HeartHandshake,
    tabs: [
      { id: "prayers", label: "Great Prayers & Lord's Prayer" },
      { id: "psalms", label: "150 Psalms by Season" },
      { id: "feasts", label: "7 Feasts & Tabernacle" },
    ],
  },
  {
    id: "context",
    label: "Tribes, Kings & Places",
    icon: MapPin,
    tabs: [
      { id: "tribes-kings", label: "12 Tribes & Kings Timeline" },
      { id: "places", label: "Sacred Places, Symbols & Creation" },
    ],
  },
];

const ALL_TAB_TO_PILLAR = Object.fromEntries(
  STUDY_PILLARS.flatMap((p) => p.tabs.map((t) => [t.id, p.id]))
);

const BOOK_CATEGORIES = [
  "All Categories",
  "Law",
  "History",
  "Wisdom & Poetry",
  "Major Prophets",
  "Minor Prophets",
  "Gospels",
  "Acts",
  "Pauline Epistles",
  "General Epistles",
  "Prophecy",
];

function StudyUrlSync({ onSync }) {
  const params = useSearchParams();
  const tabParam = params.get("tab");
  const bookParam = params.get("book");
  const lastRef = useRef("");

  useEffect(() => {
    const sig = `${tabParam || ""}:${bookParam || ""}`;
    if (!sig || sig === ":" || sig === lastRef.current) return;
    lastRef.current = sig;
    const t = setTimeout(() => onSync(tabParam, bookParam), 0);
    return () => clearTimeout(t);
  }, [bookParam, onSync, tabParam]);

  return null;
}

export default function StudyHubClient() {
  const [activePillar, setActivePillar] = useState("narratives");
  const [activeTab, setActiveTab] = useState("books");
  const [query, setQuery] = useState("");
  const [bookTestament, setBookTestament] = useState("all");
  const [bookCategory, setBookCategory] = useState("All Categories");
  const [parableTheme, setParableTheme] = useState("all");
  const [miracleCategory, setMiracleCategory] = useState("all");
  const [miracleTestament, setMiracleTestament] = useState("all");
  const [expandedPassages, setExpandedPassages] = useState({});

  const currentPillar = useMemo(
    () => STUDY_PILLARS.find((p) => p.id === activePillar) || STUDY_PILLARS[0],
    [activePillar]
  );

  const handleUrlSync = useMemo(
    () => (tabParam, bookParam) => {
      if (tabParam && ALL_TAB_TO_PILLAR[tabParam]) {
        setActivePillar(ALL_TAB_TO_PILLAR[tabParam]);
        setActiveTab(tabParam);
      }
      if (bookParam) {
        const match = BIBLE_BOOKS.find((b) => b.id === bookParam);
        if (match) {
          setActivePillar("narratives");
          setActiveTab("books");
          setQuery(match.name);
        }
      }
    },
    []
  );

  const handleSelectPillar = (pillar) => {
    setActivePillar(pillar.id);
    setActiveTab(pillar.tabs[0].id);
    setQuery("");
  };

  const toggleExpanded = (key) => {
    setExpandedPassages((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BIBLE_BOOKS.map((book) => ({
      ...book,
      guide: BIBLE_BOOK_GUIDE_MAP[book.id],
    })).filter((entry) => {
      if (bookTestament !== "all" && entry.testament !== bookTestament) return false;
      if (bookCategory !== "All Categories" && entry.category !== bookCategory) return false;
      if (!q) return true;
      const g = entry.guide;
      const hay = [
        entry.name,
        entry.shortName,
        entry.category,
        g?.author || "",
        g?.oneLineTheme || "",
        g?.christConnection || "",
        ...(g?.threePartOutline || []),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [bookCategory, bookTestament, query]);

  const filteredParables = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PARABLES_OF_JESUS.filter((p) => {
      if (parableTheme !== "all" && p.theme !== parableTheme) return false;
      if (!q) return true;
      return `${p.title} ${p.themeLabel} ${p.surfaceStory} ${p.surprisingTwist} ${p.coreLesson}`
        .toLowerCase()
        .includes(q);
    });
  }, [parableTheme, query]);

  const filteredMiracles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MIRACLES_OF_SCRIPTURE.filter((m) => {
      if (miracleTestament !== "all" && m.testament !== miracleTestament) return false;
      if (miracleCategory !== "all" && m.category !== miracleCategory) return false;
      if (!q) return true;
      return `${m.title} ${m.categoryLabel} ${m.whoExperienced} ${m.summary} ${m.spiritualMeaning}`
        .toLowerCase()
        .includes(q);
    });
  }, [miracleCategory, miracleTestament, query]);

  return (
    <div className="vf-container vf-page-shell space-y-6 sm:space-y-8">
      <Suspense fallback={null}>
        <StudyUrlSync onSync={handleUrlSync} />
      </Suspense>

      {/* Header + 5 Biblical Study Pillars */}
      <section className="rounded-3xl vf-card p-5 sm:p-8 border border-[var(--vf-gold)]/40 space-y-4 sm:space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.18em] text-[var(--vf-gold)]">
              <Sparkles className="h-3.5 w-3.5" />
              Complete Systematic Bible Encyclopedia
            </span>
            <h1 className="font-serif-display text-3xl sm:text-4xl font-medium text-[var(--vf-text)]">
              Scripture Study Library
            </h1>
            <p className="text-sm text-[var(--vf-muted)] max-w-2xl leading-relaxed">
              Every side of Scripture organized cleanly—66 books, Jesus&apos; I AM sayings, Beatitudes &amp;
              Armor, Covenants &amp; Prophecies, Great Prayers, Feasts, Tabernacle, 12 Tribes, and Sacred Geography.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/characters"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-4 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
            >
              <Users className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              <span>96 Bible Characters</span>
            </Link>
            <Link
              href="/memorize"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-1.5 text-xs font-medium hover:opacity-95 transition-opacity"
            >
              <span>Memorize &amp; Quiz</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Level 1: 5 Top Biblical Dimensions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2" role="tablist" aria-label="Biblical Study Pillars">
          {STUDY_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            const active = activePillar === pillar.id;
            return (
              <button
                key={pillar.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectPillar(pillar)}
                className={`flex items-center gap-2 rounded-2xl border px-3.5 py-2.5 text-left text-xs font-medium transition-all ${
                  active
                    ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent shadow-xs"
                    : "border-[var(--vf-border)] bg-[var(--vf-surface)]/75 text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? "text-[var(--vf-gold)]" : "text-[var(--vf-gold)]"}`} />
                <span className="truncate">{pillar.label}</span>
              </button>
            );
          })}
        </div>

        {/* Level 2: Focused Sub-Tabs for Active Pillar */}
        <div className="flex flex-wrap items-center gap-2 pt-1" role="tablist" aria-label="Study Section">
          {currentPillar.tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(tab.id);
                  setQuery("");
                }}
                className={`min-h-[38px] rounded-full px-4 py-1.5 text-xs sm:text-sm font-medium transition-colors ${
                  active
                    ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/70 text-[var(--vf-text)] shadow-xs"
                    : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/75 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="h-4 w-4 text-[var(--vf-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search current Bible study section"
            placeholder="Search within this section by keyword, verse, name, place, or theme..."
            className="w-full min-h-[42px] rounded-2xl border border-[var(--vf-border-strong)] bg-[var(--vf-bg)] pl-10 pr-9 py-2 text-sm text-[var(--vf-text)] placeholder:text-[var(--vf-muted)] focus:outline-none focus:border-[var(--vf-gold)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Narratives Sub-Filters */}
        {activeTab === "books" && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "all", label: "All 66 Books" },
                { id: "old", label: "Old Testament (39)" },
                { id: "new", label: "New Testament (27)" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={bookTestament === t.id}
                  onClick={() => setBookTestament(t.id)}
                  className={`min-h-[34px] rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                    bookTestament === t.id
                      ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                      : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/70 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {BOOK_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={bookCategory === cat}
                  onClick={() => setBookCategory(cat)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    bookCategory === cat
                      ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/60 text-[var(--vf-text)]"
                      : "border border-[var(--vf-border)] bg-[var(--vf-surface)]/50 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTab === "parables" && (
          <div className="flex flex-wrap gap-1.5">
            {PARABLE_THEMES.map((theme) => (
              <button
                key={theme.id}
                type="button"
                aria-pressed={parableTheme === theme.id}
                onClick={() => setParableTheme(theme.id)}
                className={`min-h-[34px] rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                  parableTheme === theme.id
                    ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/60 text-[var(--vf-text)]"
                    : "border border-[var(--vf-border)] bg-[var(--vf-surface)]/50 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                {theme.label}
              </button>
            ))}
          </div>
        )}

        {activeTab === "miracles" && (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              {[
                { id: "all", label: "Both Testaments" },
                { id: "old", label: "Old Testament Signs" },
                { id: "new", label: "Jesus & Acts Miracles" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={miracleTestament === t.id}
                  onClick={() => setMiracleTestament(t.id)}
                  className={`min-h-[34px] rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                    miracleTestament === t.id
                      ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                      : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/70 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {MIRACLE_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={miracleCategory === cat.id}
                  onClick={() => setMiracleCategory(cat.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    miracleCategory === cat.id
                      ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/60 text-[var(--vf-text)]"
                      : "border border-[var(--vf-border)] bg-[var(--vf-surface)]/50 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* ==================== PILLAR 1: BOOKS & NARRATIVES ==================== */}
      {activeTab === "books" && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredBooks.map((book) => {
            const g = book.guide;
            const openKey = `book:${book.id}`;
            const showVerse = Boolean(expandedPassages[openKey]);
            const goldenRef = g?.goldenVerse
              ? formatVerseReference({
                  bookId: g.goldenVerse.bookId,
                  chapter: g.goldenVerse.chapter,
                  verse: g.goldenVerse.verse,
                  endVerse: g.goldenVerse.endVerse,
                })
              : "";

            return (
              <article
                key={book.id}
                className="rounded-3xl vf-card p-5 sm:p-6 flex flex-col justify-between gap-4 border border-[var(--vf-border)] hover:border-[var(--vf-gold)]/60 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--vf-gold)]">
                        Book #{book.order} · {book.category} · {book.chapters} Chapters
                      </span>
                      <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)] mt-0.5">
                        {book.name}
                      </h2>
                      <p className="text-xs text-[var(--vf-muted)]">
                        {g?.author} · {g?.eraSetting}
                      </p>
                    </div>
                    <span className="rounded-full bg-[var(--vf-surface)] px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[var(--vf-forest)]">
                      {book.testament === "old" ? "OT" : "NT"}
                    </span>
                  </div>

                  <p className="text-sm font-medium text-[var(--vf-text)] leading-relaxed">
                    {g?.oneLineTheme}
                  </p>

                  {g?.threePartOutline && (
                    <ol className="rounded-2xl bg-[var(--vf-surface)]/55 border border-[var(--vf-border)] p-3.5 space-y-1.5 text-xs text-[var(--vf-text-soft)]">
                      {g.threePartOutline.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ol>
                  )}

                  {g?.christConnection && (
                    <p className="text-xs text-[var(--vf-forest)] bg-[var(--vf-forest-soft)] rounded-xl px-3 py-2 leading-relaxed">
                      <strong>Christ Connection:</strong> {g.christConnection}
                    </p>
                  )}

                  {g?.keyCharacterIds?.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-medium text-[var(--vf-muted)] mr-1">
                        Key People:
                      </span>
                      {g.keyCharacterIds.map((cid) => {
                        const ch = BIBLE_CHARACTER_MAP[cid];
                        if (!ch) return null;
                        return (
                          <Link
                            key={cid}
                            href={`/characters?focus=${cid}`}
                            className="rounded-full border border-[var(--vf-border)] bg-[var(--vf-bg)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                          >
                            {ch.name.split(" (")[0]}
                          </Link>
                        );
                      })}
                    </div>
                  )}

                  {showVerse && g?.goldenVerse && (
                    <LiveScriptureSnippet
                      spec={g.goldenVerse}
                      titlePrefix={`${book.name} Anchor`}
                    />
                  )}
                </div>

                <div className="pt-3 border-t border-[var(--vf-border)] flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    aria-expanded={showVerse}
                    onClick={() => toggleExpanded(openKey)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vf-gold)]/55 bg-[var(--vf-gold-soft)]/70 px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                  >
                    {showVerse ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    <span>{showVerse ? "Hide Golden Verse" : `Golden Verse (${goldenRef})`}</span>
                  </button>

                  <Link
                    href={`/read?book=${book.id}&chapter=1&verse=1`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-3.5 py-1.5 text-xs font-medium hover:opacity-95"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Open Chapter 1</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {activeTab === "parables" && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredParables.map((par) => {
            const openKey = `parable:${par.id}`;
            const showVerses = Boolean(expandedPassages[openKey]);
            return (
              <article
                key={par.id}
                className="rounded-3xl vf-card p-5 sm:p-6 flex flex-col justify-between gap-4 border border-[var(--vf-border)] hover:border-[var(--vf-gold)]/60 transition-colors"
              >
                <div className="space-y-3">
                  <div>
                    <span className="inline-block rounded-full bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/35 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--vf-text)]">
                      {par.themeLabel}
                    </span>
                    <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)] mt-1.5">
                      {par.title}
                    </h2>
                    <p className="text-xs text-[var(--vf-muted)] mt-0.5">{par.setting}</p>
                  </div>

                  <div className="space-y-2 text-xs sm:text-sm">
                    <div className="rounded-xl bg-[var(--vf-surface)]/65 p-3">
                      <span className="font-semibold text-[var(--vf-text)]">Story: </span>
                      <span className="text-[var(--vf-text-soft)]">{par.surfaceStory}</span>
                    </div>
                    <div className="rounded-xl bg-[var(--vf-gold-soft)]/50 border-l-2 border-[var(--vf-gold)] p-3">
                      <span className="font-semibold text-[var(--vf-text)]">Surprising Twist: </span>
                      <span className="text-[var(--vf-text-soft)]">{par.surprisingTwist}</span>
                    </div>
                    <p className="text-xs font-medium text-[var(--vf-forest)] bg-[var(--vf-forest-soft)] rounded-xl px-3 py-2 leading-relaxed">
                      <strong>Core Lesson:</strong> {par.coreLesson}
                    </p>
                  </div>

                  {showVerses && (
                    <div className="space-y-2.5">
                      {par.passages.map((spec, idx) => (
                        <LiveScriptureSnippet
                          key={`${par.id}-${idx}`}
                          spec={spec}
                          titlePrefix={par.title}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[var(--vf-border)] flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    aria-expanded={showVerses}
                    onClick={() => toggleExpanded(openKey)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vf-gold)]/55 bg-[var(--vf-gold-soft)]/70 px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                  >
                    {showVerses ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    <span>{showVerses ? "Hide Passage" : "Read Verbatim Text"}</span>
                  </button>

                  <div className="flex flex-wrap gap-1.5">
                    {par.passages.map((spec) => (
                      <Link
                        key={spec.label}
                        href={`/read?book=${spec.bookId}&chapter=${spec.chapter}&verse=${spec.verse}`}
                        className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-3 py-1.5 text-xs font-medium hover:opacity-95"
                      >
                        <BookOpen className="h-3 w-3" />
                        <span>{spec.label}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {activeTab === "miracles" && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredMiracles.map((mir) => {
            const openKey = `miracle:${mir.id}`;
            const showVerse = Boolean(expandedPassages[openKey]);
            const mirRef = formatVerseReference({
              bookId: mir.passageSpec.bookId,
              chapter: mir.passageSpec.chapter,
              verse: mir.passageSpec.verse,
              endVerse: mir.passageSpec.endVerse,
            });

            return (
              <article
                key={mir.id}
                className="rounded-3xl vf-card p-5 sm:p-6 flex flex-col justify-between gap-4 border border-[var(--vf-border)] hover:border-[var(--vf-gold)]/60 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block rounded-full bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/35 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--vf-text)]">
                        {mir.categoryLabel}
                      </span>
                      <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)] mt-1.5">
                        {mir.title}
                      </h2>
                      <p className="text-xs text-[var(--vf-muted)] mt-0.5">{mir.whoExperienced}</p>
                    </div>
                    <span className="rounded-full bg-[var(--vf-surface)] px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[var(--vf-forest)]">
                      {mir.testament === "old" ? "OT" : "NT"}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-[var(--vf-text-soft)] leading-relaxed">
                    {mir.summary}
                  </p>

                  <p className="text-xs font-medium text-[var(--vf-forest)] bg-[var(--vf-forest-soft)] rounded-xl px-3 py-2 leading-relaxed">
                    <strong>Significance:</strong> {mir.spiritualMeaning}
                  </p>

                  {mir.characterIds?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {mir.characterIds.map((cid) => {
                        const ch = BIBLE_CHARACTER_MAP[cid];
                        if (!ch) return null;
                        return (
                          <Link
                            key={cid}
                            href={`/characters?focus=${cid}`}
                            className="rounded-full border border-[var(--vf-border)] bg-[var(--vf-bg)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                          >
                            {ch.name.split(" (")[0]}
                          </Link>
                        );
                      })}
                    </div>
                  )}

                  {showVerse && (
                    <LiveScriptureSnippet spec={mir.passageSpec} titlePrefix={mir.title} />
                  )}
                </div>

                <div className="pt-3 border-t border-[var(--vf-border)] flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    aria-expanded={showVerse}
                    onClick={() => toggleExpanded(openKey)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vf-gold)]/55 bg-[var(--vf-gold-soft)]/70 px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                  >
                    {showVerse ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    <span>{showVerse ? "Hide Scripture" : `Show Passage (${mirRef})`}</span>
                  </button>

                  <Link
                    href={`/read?book=${mir.passageSpec.bookId}&chapter=${mir.passageSpec.chapter}&verse=${mir.passageSpec.verse}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-3.5 py-1.5 text-xs font-medium hover:opacity-95"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Read {mirRef}</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* ==================== PILLAR 2: CHRIST & DISCIPLESHIP ==================== */}
      {activeTab === "i-am" && (
        <JesusIAmPanel query={query} expandedMap={expandedPassages} onToggle={toggleExpanded} />
      )}
      {activeTab === "exalt-jesus" && <ExaltJesusSection variant="discover" />}
      {activeTab === "seven-signs" && (
        <JohnsSevenSignsPanel query={query} expandedMap={expandedPassages} onToggle={toggleExpanded} />
      )}
      {activeTab === "beatitudes" && (
        <BeatitudesAndLovePanel query={query} expandedMap={expandedPassages} onToggle={toggleExpanded} />
      )}
      {activeTab === "spirit-armor" && (
        <SpiritAndArmorPanel query={query} expandedMap={expandedPassages} onToggle={toggleExpanded} />
      )}

      {/* ==================== PILLAR 3: COVENANTS & PROPHECY ==================== */}
      {activeTab === "covenants" && (
        <CovenantsAndFaithPanel query={query} expandedMap={expandedPassages} onToggle={toggleExpanded} />
      )}
      {activeTab === "prophecies" && (
        <PropheciesPanel query={query} expandedMap={expandedPassages} onToggle={toggleExpanded} />
      )}
      {activeTab === "churches" && (
        <SevenChurchesPanel query={query} expandedMap={expandedPassages} onToggle={toggleExpanded} />
      )}

      {/* ==================== PILLAR 4: PRAYERS, PSALMS & FEASTS ==================== */}
      {activeTab === "prayers" && (
        <GreatPrayersPanel query={query} expandedMap={expandedPassages} onToggle={toggleExpanded} />
      )}
      {activeTab === "psalms" && (
        <PsalmsBySeasonPanel query={query} expandedMap={expandedPassages} onToggle={toggleExpanded} />
      )}
      {activeTab === "feasts" && (
        <FeastsAndTabernaclePanel query={query} expandedMap={expandedPassages} onToggle={toggleExpanded} />
      )}

      {/* ==================== PILLAR 5: TRIBES, KINGS & PLACES ==================== */}
      {activeTab === "tribes-kings" && (
        <TribesAndKingsPanel query={query} expandedMap={expandedPassages} onToggle={toggleExpanded} />
      )}
      {activeTab === "places" && (
        <PlacesSymbolsCreationPanel query={query} expandedMap={expandedPassages} onToggle={toggleExpanded} />
      )}
    </div>
  );
}
