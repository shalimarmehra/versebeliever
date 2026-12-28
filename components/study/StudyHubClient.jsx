"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Cross,
  HeartHandshake,
  LayoutGrid,
  Library,
  List,
  MapPin,
  RotateCcw,
  ScrollText,
  Search,
  Users,
  X,
} from "lucide-react";
import { BIBLE_BOOKS } from "@/data/bibleBooks";
import { BIBLE_CHARACTER_MAP } from "@/data/bibleCharacters";
import {
  MIRACLE_CATEGORIES,
  MIRACLES_OF_SCRIPTURE,
  PARABLE_THEMES,
  PARABLES_OF_JESUS,
} from "@/data/parablesAndMiracles";
import { formatVerseReference } from "@/lib/bible/bibleReferences";
import {
  filterStudyBooks,
  findStudyGuideMatches,
  matchesStudyQuery,
} from "@/lib/bible/studySearch";
import LiveScriptureSnippet from "@/components/study/LiveScriptureSnippet";
import { StudyEmptyState } from "@/components/study/StudyCardPrimitives";

const PanelSkeleton = () => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
    <div className="h-44 rounded-2xl vf-card animate-pulse" />
    <div className="h-44 rounded-2xl vf-card animate-pulse" />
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
    label: "Books & Stories",
    icon: Library,
    tabs: [
      { id: "books", label: "66 Books" },
      { id: "parables", label: "Parables" },
      { id: "miracles", label: "Miracles" },
    ],
  },
  {
    id: "christ-life",
    label: "Christ & Life",
    icon: Cross,
    tabs: [
      { id: "i-am", label: 'Jesus "I AM"' },
      { id: "exalt-jesus", label: "Exalted Name & Cross" },
      { id: "seven-signs", label: "John's 7 Signs" },
      { id: "beatitudes", label: "Beatitudes & 1 Cor 13" },
      { id: "spirit-armor", label: "Fruit & Armor" },
    ],
  },
  {
    id: "covenants-prophecy",
    label: "Covenants & Prophecy",
    icon: ScrollText,
    tabs: [
      { id: "covenants", label: "Covenants & Heb 11" },
      { id: "prophecies", label: "OT → NT Prophecies" },
      { id: "churches", label: "7 Churches" },
    ],
  },
  {
    id: "worship",
    label: "Prayers & Feasts",
    icon: HeartHandshake,
    tabs: [
      { id: "prayers", label: "Great Prayers" },
      { id: "psalms", label: "Psalms & Proverbs" },
      { id: "feasts", label: "7 Feasts & Tabernacle" },
    ],
  },
  {
    id: "context",
    label: "Tribes & Places",
    icon: MapPin,
    tabs: [
      { id: "tribes-kings", label: "12 Tribes & Kings" },
      { id: "places", label: "Sacred Places & Symbols" },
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

const LIST_ELIGIBLE_TABS = new Set(["books", "parables", "miracles"]);

function StudyUrlSync({ onSync }) {
  const params = useSearchParams();
  const tabParam = params.get("tab");
  const bookParam = params.get("book");
  const qParam = params.get("q");
  const lastRef = useRef("");

  useEffect(() => {
    const sig = `${tabParam || ""}:${bookParam || ""}:${qParam || ""}`;
    if (!sig || sig === "::" || sig === lastRef.current) return;
    lastRef.current = sig;
    const t = setTimeout(() => onSync(tabParam, bookParam, qParam), 0);
    return () => clearTimeout(t);
  }, [bookParam, onSync, qParam, tabParam]);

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
  const [viewMode, setViewMode] = useState("cards"); // "cards" | "table"
  const [expandedPassages, setExpandedPassages] = useState({});

  const currentPillar = useMemo(
    () => STUDY_PILLARS.find((p) => p.id === activePillar) || STUDY_PILLARS[0],
    [activePillar]
  );

  const handleUrlSync = useMemo(
    () => (tabParam, bookParam, qParam) => {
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
      } else if (typeof qParam === "string" && qParam.trim()) {
        setQuery(qParam.trim());
      }
    },
    []
  );

  const handleSelectPillar = (pillar) => {
    setActivePillar(pillar.id);
    setActiveTab(pillar.tabs[0].id);
  };

  const toggleExpanded = (key) => {
    setExpandedPassages((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const filteredBooks = useMemo(
    () =>
      filterStudyBooks(query, {
        testament: bookTestament,
        category: bookCategory,
      }),
    [bookCategory, bookTestament, query]
  );

  const filteredParables = useMemo(
    () =>
      PARABLES_OF_JESUS.filter((p) => {
        if (parableTheme !== "all" && p.theme !== parableTheme) return false;
        return matchesStudyQuery(query, [
          p.title,
          p.themeLabel,
          p.surfaceStory,
          p.surprisingTwist,
          p.coreLesson,
        ]);
      }),
    [parableTheme, query]
  );

  const filteredMiracles = useMemo(
    () =>
      MIRACLES_OF_SCRIPTURE.filter((m) => {
        if (miracleTestament !== "all" && m.testament !== miracleTestament) return false;
        if (miracleCategory !== "all" && m.category !== miracleCategory) return false;
        return matchesStudyQuery(query, [
          m.title,
          m.categoryLabel,
          m.whoExperienced,
          m.summary,
          m.spiritualMeaning,
        ]);
      }),
    [miracleCategory, miracleTestament, query]
  );

  const crossLibraryMatches = useMemo(() => findStudyGuideMatches(query), [query]);

  const hasNarrationFilters =
    query.trim() !== "" ||
    (activeTab === "books" &&
      (bookTestament !== "all" || bookCategory !== "All Categories")) ||
    (activeTab === "parables" && parableTheme !== "all") ||
    (activeTab === "miracles" &&
      (miracleTestament !== "all" || miracleCategory !== "all"));

  const resetActiveFilters = () => {
    setQuery("");
    if (activeTab === "books") {
      setBookTestament("all");
      setBookCategory("All Categories");
    } else if (activeTab === "parables") {
      setParableTheme("all");
    } else if (activeTab === "miracles") {
      setMiracleTestament("all");
      setMiracleCategory("all");
    }
  };

  const supportsListToggle = LIST_ELIGIBLE_TABS.has(activeTab);

  return (
    <div className="vf-container vf-page-shell space-y-5 sm:space-y-6">
      <Suspense fallback={null}>
        <StudyUrlSync onSync={handleUrlSync} />
      </Suspense>

      {/* Compact Minimal Study Library Header & Controls */}
      <section className="rounded-3xl vf-card p-4 sm:p-6 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Home</span>
            </Link>
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h1 className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--vf-text)]">
                Study Library
              </h1>
              <span className="text-xs text-[var(--vf-muted)]">
                66 Books · 14 Guides
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {supportsListToggle && (
              <div
                className="inline-flex rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] p-0.5"
                role="group"
                aria-label="Switch layout view"
              >
                <button
                  type="button"
                  aria-pressed={viewMode === "cards"}
                  onClick={() => setViewMode("cards")}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                    viewMode === "cards"
                      ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                      : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span>Cards</span>
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === "table"}
                  onClick={() => setViewMode("table")}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                    viewMode === "table"
                      ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                      : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                  <span>List</span>
                </button>
              </div>
            )}

            <Link
              href="/characters"
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)]/70 px-3 py-1 text-xs font-medium text-[var(--vf-text-soft)] hover:border-[var(--vf-gold)] transition-colors"
            >
              <Users className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              <span>Characters</span>
            </Link>
          </div>
        </div>

        {/* Row 1: 5 Study Pillars (single-row horizontal scroll) */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5"
          role="tablist"
          aria-label="Biblical Study Pillars"
        >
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
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                  active
                    ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] shadow-xs"
                    : "border border-[var(--vf-border)] bg-[var(--vf-surface)]/70 text-[var(--vf-text-soft)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
                <span>{pillar.label}</span>
              </button>
            );
          })}
        </div>

        {/* Row 2: Active Pillar Sub-Tabs */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5"
          role="tablist"
          aria-label="Study Section"
        >
          {currentPillar.tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/65 text-[var(--vf-text)]"
                    : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Row 3: Cross-Library Search (English, Hindi & Hinglish) */}
        <div className="space-y-2">
          <div className="relative">
            <Search className="h-4 w-4 text-[var(--vf-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search Bible Study Library in English, Hindi, or Hinglish"
              placeholder="Search 66 books, parables, miracles, Hinglish (shanti, yuhanna, prem)..."
              className="w-full min-h-[40px] rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-bg)] pl-10 pr-9 py-1.5 text-sm text-[var(--vf-text)] placeholder:text-[var(--vf-muted)] focus:outline-none focus:border-[var(--vf-gold)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {crossLibraryMatches.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5 text-[11px]">
              <span className="shrink-0 text-[var(--vf-muted)] font-medium mr-0.5">
                Found in:
              </span>
              {crossLibraryMatches.map((m) => {
                const isCurrent = m.tabId === activeTab;
                return (
                  <button
                    key={m.tabId}
                    type="button"
                    onClick={() => {
                      setActivePillar(m.pillarId);
                      setActiveTab(m.tabId);
                    }}
                    className={`shrink-0 rounded-full px-2.5 py-0.5 font-medium transition-colors ${
                      isCurrent
                        ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                        : "border border-[var(--vf-gold)]/45 bg-[var(--vf-gold-soft)]/60 text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                    }`}
                  >
                    {m.label} ({m.count})
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Row 4: Slim Contextual Sub-Filters */}
        {activeTab === "books" && (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5">
              {[
                { id: "all", label: "All (66)" },
                { id: "old", label: "OT (39)" },
                { id: "new", label: "NT (27)" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={bookTestament === t.id}
                  onClick={() => setBookTestament(t.id)}
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    bookTestament === t.id
                      ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                      : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
              <span className="text-[var(--vf-border-strong)] mx-0.5 shrink-0">|</span>
              {BOOK_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={bookCategory === cat}
                  onClick={() => setBookCategory(cat)}
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    bookCategory === cat
                      ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/60 text-[var(--vf-text)]"
                      : "border border-[var(--vf-border)] bg-[var(--vf-surface)]/45 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {hasNarrationFilters && (
              <button
                type="button"
                onClick={resetActiveFilters}
                className="shrink-0 inline-flex items-center gap-1 rounded-full border border-[var(--vf-border)] px-2.5 py-1 text-[11px] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        )}

        {activeTab === "parables" && (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5">
              {PARABLE_THEMES.map((theme) => (
                <button
                  key={theme.id}
                  type="button"
                  aria-pressed={parableTheme === theme.id}
                  onClick={() => setParableTheme(theme.id)}
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    parableTheme === theme.id
                      ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/60 text-[var(--vf-text)]"
                      : "border border-[var(--vf-border)] bg-[var(--vf-surface)]/45 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {theme.label}
                </button>
              ))}
            </div>
            {hasNarrationFilters && (
              <button
                type="button"
                onClick={resetActiveFilters}
                className="shrink-0 inline-flex items-center gap-1 rounded-full border border-[var(--vf-border)] px-2.5 py-1 text-[11px] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        )}

        {activeTab === "miracles" && (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5">
              {[
                { id: "all", label: "Both" },
                { id: "old", label: "OT Signs" },
                { id: "new", label: "NT Miracles" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={miracleTestament === t.id}
                  onClick={() => setMiracleTestament(t.id)}
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    miracleTestament === t.id
                      ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                      : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
              <span className="text-[var(--vf-border-strong)] mx-0.5 shrink-0">|</span>
              {MIRACLE_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={miracleCategory === cat.id}
                  onClick={() => setMiracleCategory(cat.id)}
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    miracleCategory === cat.id
                      ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/60 text-[var(--vf-text)]"
                      : "border border-[var(--vf-border)] bg-[var(--vf-surface)]/45 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
            {hasNarrationFilters && (
              <button
                type="button"
                onClick={resetActiveFilters}
                className="shrink-0 inline-flex items-center gap-1 rounded-full border border-[var(--vf-border)] px-2.5 py-1 text-[11px] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* ==================== TAB 1: 66-BOOK LIBRARY ==================== */}
      {activeTab === "books" && (
        filteredBooks.length === 0 ? (
          <StudyEmptyState query={query} label="Bible books" onReset={resetActiveFilters} />
        ) : viewMode === "table" ? (
          <section className="rounded-3xl vf-card overflow-hidden">
            {/* Mobile Compact Book Index */}
            <div className="divide-y divide-[var(--vf-border)] sm:hidden">
              {filteredBooks.map((book) => {
                const g = book.guide;
                const openKey = `book:${book.id}`;
                const showDetail = Boolean(expandedPassages[openKey]);
                return (
                  <div key={book.id} className="p-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleExpanded(openKey)}
                        className="text-left min-w-0"
                      >
                        <div className="flex flex-wrap items-baseline gap-1.5">
                          <span className="font-serif-display text-lg font-medium text-[var(--vf-text)]">
                            {book.order}. {book.name}
                          </span>
                          {book.hindi?.name && (
                            <span lang="hi" className="font-scripture-hindi text-xs text-[var(--vf-gold)]">
                              {book.hindi.name}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-[var(--vf-muted)]">
                          {book.category} · {book.chapters} chapters
                        </span>
                      </button>

                      <Link
                        href={`/read?book=${book.id}&chapter=1&verse=1`}
                        className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-2.5 py-1 text-[11px] font-medium"
                      >
                        <BookOpen className="h-3 w-3" />
                        <span>Read</span>
                      </Link>
                    </div>

                    <p className="text-xs text-[var(--vf-text-soft)] line-clamp-2">
                      {g?.oneLineTheme}
                    </p>

                    {showDetail && g && (
                      <div className="pt-1.5 space-y-2">
                        <ol className="rounded-xl bg-[var(--vf-surface)]/55 p-2.5 space-y-1 text-xs text-[var(--vf-text-soft)]">
                          {g.threePartOutline.map((line, i) => (
                            <li key={i}>{line}</li>
                          ))}
                        </ol>
                        {g.goldenVerse && (
                          <LiveScriptureSnippet spec={g.goldenVerse} titlePrefix={book.name} compact />
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop Compact Book Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--vf-border)] bg-[var(--vf-surface)]/65 text-[11px] font-semibold uppercase tracking-wider text-[var(--vf-muted)]">
                    <th className="py-3 px-4"># · Book</th>
                    <th className="py-3 px-4">Theme &amp; Christ Connection</th>
                    <th className="py-3 px-4">Chapters</th>
                    <th className="py-3 px-4 text-right">Read</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--vf-border)] text-sm">
                  {filteredBooks.map((book) => {
                    const g = book.guide;
                    const openKey = `book:${book.id}`;
                    const showDetail = Boolean(expandedPassages[openKey]);
                    return (
                      <tr key={book.id} className="hover:bg-[var(--vf-surface)]/40 transition-colors align-top">
                        <td className="py-3 px-4 min-w-[180px]">
                          <div className="flex flex-wrap items-baseline gap-1.5">
                            <span className="font-serif-display text-base font-medium text-[var(--vf-text)]">
                              {book.order}. {book.name}
                            </span>
                            {book.hindi?.name && (
                              <span lang="hi" className="font-scripture-hindi text-xs text-[var(--vf-gold)]">
                                {book.hindi.name}
                              </span>
                            )}
                          </div>
                          <span className="block text-[11px] text-[var(--vf-muted)]">
                            {book.category} · {book.testament === "old" ? "OT" : "NT"}
                          </span>
                        </td>

                        <td className="py-3 px-4 space-y-1.5">
                          <p className="text-xs text-[var(--vf-text)] leading-relaxed">
                            {g?.oneLineTheme}
                          </p>
                          <p className="text-[11px] text-[var(--vf-forest)]">
                            <strong>Christ:</strong> {g?.christConnection}
                          </p>
                          {showDetail && g && (
                            <div className="pt-2 space-y-2">
                              <ol className="rounded-xl bg-[var(--vf-surface)]/55 p-3 space-y-1 text-xs text-[var(--vf-text-soft)]">
                                {g.threePartOutline.map((line, i) => (
                                  <li key={i}>{line}</li>
                                ))}
                              </ol>
                              {g.goldenVerse && (
                                <LiveScriptureSnippet spec={g.goldenVerse} titlePrefix={book.name} compact />
                              )}
                            </div>
                          )}
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap text-xs text-[var(--vf-muted)]">
                          {book.chapters} ch
                        </td>

                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                          <button
                            type="button"
                            onClick={() => toggleExpanded(openKey)}
                            className="inline-flex items-center gap-1 rounded-full border border-[var(--vf-border)] px-2.5 py-1 text-xs font-medium text-[var(--vf-text-soft)] hover:border-[var(--vf-gold)]"
                          >
                            {showDetail ? "Hide" : "Guide"}
                          </button>
                          <Link
                            href={`/read?book=${book.id}&chapter=1&verse=1`}
                            className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-2.5 py-1 text-xs font-medium hover:opacity-95"
                          >
                            <BookOpen className="h-3 w-3" />
                            <span>Ch. 1</span>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
            {filteredBooks.map((book) => {
              const g = book.guide;
              const openKey = `book:${book.id}`;
              const showDetail = Boolean(expandedPassages[openKey]);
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
                  className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/85 p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 hover:border-[var(--vf-gold)]/65 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-1.5">
                          <h2 className="font-serif-display text-lg sm:text-xl font-medium text-[var(--vf-text)] leading-tight">
                            {book.name}
                          </h2>
                          {book.hindi?.name && (
                            <span lang="hi" className="font-scripture-hindi text-xs text-[var(--vf-gold)]">
                              {book.hindi.name}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[var(--vf-muted)] mt-0.5">
                          #{book.order} · {book.category} · {book.chapters} ch
                        </p>
                      </div>
                      <span className="shrink-0 text-[10px] uppercase tracking-wider text-[var(--vf-muted)]">
                        {book.testament === "old" ? "OT" : "NT"}
                      </span>
                    </div>

                    <p className="text-xs text-[var(--vf-text-soft)] leading-relaxed line-clamp-2">
                      {g?.oneLineTheme}
                    </p>

                    {g?.christConnection && (
                      <p className="text-[11px] font-medium text-[var(--vf-forest)] line-clamp-1">
                        Christ: {g.christConnection}
                      </p>
                    )}

                    {showDetail && g && (
                      <div className="pt-1.5 space-y-2.5">
                        <p className="text-[11px] text-[var(--vf-muted)]">
                          <strong className="text-[var(--vf-text)]">Author &amp; Era:</strong>{" "}
                          {g.author} · {g.eraSetting}
                        </p>
                        {g.threePartOutline && (
                          <ol className="rounded-xl bg-[var(--vf-surface)]/55 border border-[var(--vf-border)] p-3 space-y-1 text-xs text-[var(--vf-text-soft)]">
                            {g.threePartOutline.map((line, i) => (
                              <li key={i}>{line}</li>
                            ))}
                          </ol>
                        )}
                        {g.keyCharacterIds?.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="text-[11px] text-[var(--vf-muted)] mr-0.5">
                              People:
                            </span>
                            {g.keyCharacterIds.map((cid) => {
                              const ch = BIBLE_CHARACTER_MAP[cid];
                              if (!ch) return null;
                              return (
                                <Link
                                  key={cid}
                                  href={`/characters?focus=${cid}`}
                                  className="rounded-full border border-[var(--vf-border)] bg-[var(--vf-bg)] px-2 py-0.5 text-[11px] text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                                >
                                  {ch.name.split(" (")[0]}
                                </Link>
                              );
                            })}
                          </div>
                        )}
                        {g.goldenVerse && (
                          <LiveScriptureSnippet spec={g.goldenVerse} titlePrefix={book.name} compact />
                        )}
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-[var(--vf-border)]/70 flex items-center justify-between gap-2 text-[11px]">
                    <button
                      type="button"
                      aria-expanded={showDetail}
                      onClick={() => toggleExpanded(openKey)}
                      className="inline-flex items-center gap-1 font-medium text-[var(--vf-text-soft)] hover:text-[var(--vf-text)] transition-colors"
                    >
                      {showDetail ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      <span>{showDetail ? "Hide guide" : `Outline & ${goldenRef}`}</span>
                    </button>

                    <Link
                      href={`/read?book=${book.id}&chapter=1&verse=1`}
                      className="inline-flex items-center gap-1 font-medium text-[var(--vf-forest)] hover:underline"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Read Ch. 1</span>
                    </Link>
                  </div>
                </article>
              );
            })}
          </section>
        )
      )}

      {/* ==================== TAB 2: PARABLES ==================== */}
      {activeTab === "parables" && (
        filteredParables.length === 0 ? (
          <StudyEmptyState query={query} label="parables" onReset={resetActiveFilters} />
        ) : viewMode === "table" ? (
          <section className="rounded-3xl vf-card divide-y divide-[var(--vf-border)]">
            {filteredParables.map((par) => {
              const openKey = `parable:${par.id}`;
              const showVerses = Boolean(expandedPassages[openKey]);
              return (
                <div key={par.id} className="p-3.5 sm:p-4 space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleExpanded(openKey)}
                      className="text-left min-w-0"
                    >
                      <h2 className="font-serif-display text-lg font-medium text-[var(--vf-text)]">
                        {par.title}
                      </h2>
                      <p className="text-[11px] text-[var(--vf-gold)]">
                        {par.themeLabel} · {par.setting}
                      </p>
                    </button>
                    {par.passages[0] && (
                      <Link
                        href={`/read?book=${par.passages[0].bookId}&chapter=${par.passages[0].chapter}&verse=${par.passages[0].verse}`}
                        className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-2.5 py-1 text-[11px] font-medium"
                      >
                        <BookOpen className="h-3 w-3" />
                        <span>{par.passages[0].label}</span>
                      </Link>
                    )}
                  </div>
                  <p className="text-xs text-[var(--vf-text-soft)] line-clamp-2">
                    {par.coreLesson}
                  </p>
                  {showVerses && (
                    <div className="space-y-2 pt-1">
                      {par.passages.map((spec, idx) => (
                        <LiveScriptureSnippet key={`${par.id}-${idx}`} spec={spec} titlePrefix={par.title} compact />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredParables.map((par) => {
              const openKey = `parable:${par.id}`;
              const showVerses = Boolean(expandedPassages[openKey]);
              return (
                <article
                  key={par.id}
                  className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/85 p-4 flex flex-col justify-between gap-3 hover:border-[var(--vf-gold)]/60 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
                        {par.title}
                      </h2>
                      <span className="shrink-0 text-[11px] font-medium text-[var(--vf-gold)]">
                        {par.themeLabel}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--vf-muted)]">{par.setting}</p>

                    <p className="text-xs text-[var(--vf-text-soft)] leading-relaxed">
                      {par.surfaceStory}
                    </p>
                    <p className="text-xs border-l-2 border-[var(--vf-gold)] pl-2.5 text-[var(--vf-text)]">
                      <strong>Twist:</strong> {par.surprisingTwist}
                    </p>
                    <p className="text-xs font-medium text-[var(--vf-forest)] leading-relaxed">
                      Lesson: {par.coreLesson}
                    </p>

                    {showVerses && (
                      <div className="space-y-2 pt-1">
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

                  <div className="pt-2.5 border-t border-[var(--vf-border)]/70 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      aria-expanded={showVerses}
                      onClick={() => toggleExpanded(openKey)}
                      className="inline-flex items-center gap-1 font-medium text-[var(--vf-text-soft)] hover:text-[var(--vf-text)]"
                    >
                      {showVerses ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      <span>{showVerses ? "Hide Scripture" : "Read Passage"}</span>
                    </button>

                    <div className="flex flex-wrap gap-1.5">
                      {par.passages.map((spec) => (
                        <Link
                          key={spec.label}
                          href={`/read?book=${spec.bookId}&chapter=${spec.chapter}&verse=${spec.verse}`}
                          className="inline-flex items-center gap-1 font-medium text-[var(--vf-forest)] hover:underline"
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
        )
      )}

      {/* ==================== TAB 3: MIRACLES ==================== */}
      {activeTab === "miracles" && (
        filteredMiracles.length === 0 ? (
          <StudyEmptyState query={query} label="miracles" onReset={resetActiveFilters} />
        ) : viewMode === "table" ? (
          <section className="rounded-3xl vf-card divide-y divide-[var(--vf-border)]">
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
                <div key={mir.id} className="p-3.5 sm:p-4 space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleExpanded(openKey)}
                      className="text-left min-w-0"
                    >
                      <h2 className="font-serif-display text-lg font-medium text-[var(--vf-text)]">
                        {mir.title}
                      </h2>
                      <p className="text-[11px] text-[var(--vf-gold)]">
                        {mir.categoryLabel} · {mir.whoExperienced}
                      </p>
                    </button>
                    <Link
                      href={`/read?book=${mir.passageSpec.bookId}&chapter=${mir.passageSpec.chapter}&verse=${mir.passageSpec.verse}`}
                      className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-2.5 py-1 text-[11px] font-medium"
                    >
                      <BookOpen className="h-3 w-3" />
                      <span>{mirRef}</span>
                    </Link>
                  </div>
                  <p className="text-xs text-[var(--vf-text-soft)] line-clamp-2">{mir.summary}</p>
                  {showVerse && (
                    <LiveScriptureSnippet spec={mir.passageSpec} titlePrefix={mir.title} compact />
                  )}
                </div>
              );
            })}
          </section>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
                  className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/85 p-4 flex flex-col justify-between gap-3 hover:border-[var(--vf-gold)]/60 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-medium text-[var(--vf-gold)]">
                          {mir.categoryLabel}
                        </span>
                        <h2 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
                          {mir.title}
                        </h2>
                        <p className="text-[11px] text-[var(--vf-muted)]">{mir.whoExperienced}</p>
                      </div>
                      <span className="text-[10px] uppercase text-[var(--vf-muted)]">
                        {mir.testament === "old" ? "OT" : "NT"}
                      </span>
                    </div>

                    <p className="text-xs text-[var(--vf-text-soft)] leading-relaxed">
                      {mir.summary}
                    </p>

                    <p className="text-xs font-medium text-[var(--vf-forest)] leading-relaxed">
                      Significance: {mir.spiritualMeaning}
                    </p>

                    {mir.characterIds?.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {mir.characterIds.map((cid) => {
                          const ch = BIBLE_CHARACTER_MAP[cid];
                          if (!ch) return null;
                          return (
                            <Link
                              key={cid}
                              href={`/characters?focus=${cid}`}
                              className="rounded-full border border-[var(--vf-border)] bg-[var(--vf-bg)] px-2 py-0.5 text-[11px] text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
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

                  <div className="pt-2.5 border-t border-[var(--vf-border)]/70 flex items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      aria-expanded={showVerse}
                      onClick={() => toggleExpanded(openKey)}
                      className="inline-flex items-center gap-1 font-medium text-[var(--vf-text-soft)] hover:text-[var(--vf-text)]"
                    >
                      {showVerse ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      <span>{showVerse ? "Hide Scripture" : `Show ${mirRef}`}</span>
                    </button>

                    <Link
                      href={`/read?book=${mir.passageSpec.bookId}&chapter=${mir.passageSpec.chapter}&verse=${mir.passageSpec.verse}`}
                      className="inline-flex items-center gap-1 font-medium text-[var(--vf-forest)] hover:underline"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Read {mirRef}</span>
                    </Link>
                  </div>
                </article>
              );
            })}
          </section>
        )
      )}

      {/* ==================== OTHER STUDY PILLARS ==================== */}
      {activeTab === "i-am" && (
        <JesusIAmPanel query={query} expandedMap={expandedPassages} onToggle={toggleExpanded} onReset={resetActiveFilters} />
      )}
      {activeTab === "exalt-jesus" && <ExaltJesusSection variant="discover" />}
      {activeTab === "seven-signs" && (
        <JohnsSevenSignsPanel query={query} expandedMap={expandedPassages} onToggle={toggleExpanded} onReset={resetActiveFilters} />
      )}
      {activeTab === "beatitudes" && (
        <BeatitudesAndLovePanel query={query} expandedMap={expandedPassages} onToggle={toggleExpanded} onReset={resetActiveFilters} />
      )}
      {activeTab === "spirit-armor" && (
        <SpiritAndArmorPanel query={query} expandedMap={expandedPassages} onToggle={toggleExpanded} onReset={resetActiveFilters} />
      )}
      {activeTab === "covenants" && (
        <CovenantsAndFaithPanel query={query} expandedMap={expandedPassages} onToggle={toggleExpanded} onReset={resetActiveFilters} />
      )}
      {activeTab === "prophecies" && (
        <PropheciesPanel query={query} expandedMap={expandedPassages} onToggle={toggleExpanded} onReset={resetActiveFilters} />
      )}
      {activeTab === "churches" && (
        <SevenChurchesPanel query={query} expandedMap={expandedPassages} onToggle={toggleExpanded} onReset={resetActiveFilters} />
      )}
      {activeTab === "prayers" && (
        <GreatPrayersPanel query={query} expandedMap={expandedPassages} onToggle={toggleExpanded} onReset={resetActiveFilters} />
      )}
      {activeTab === "psalms" && (
        <PsalmsBySeasonPanel query={query} expandedMap={expandedPassages} onToggle={toggleExpanded} onReset={resetActiveFilters} />
      )}
      {activeTab === "feasts" && (
        <FeastsAndTabernaclePanel query={query} expandedMap={expandedPassages} onToggle={toggleExpanded} onReset={resetActiveFilters} />
      )}
      {activeTab === "tribes-kings" && (
        <TribesAndKingsPanel query={query} expandedMap={expandedPassages} onToggle={toggleExpanded} onReset={resetActiveFilters} />
      )}
      {activeTab === "places" && (
        <PlacesSymbolsCreationPanel query={query} expandedMap={expandedPassages} onToggle={toggleExpanded} onReset={resetActiveFilters} />
      )}
    </div>
  );
}
