"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Compass,
  Eye,
  EyeOff,
  LayoutGrid,
  RotateCcw,
  Search,
  Sparkles,
  Table2,
  Users,
  X,
} from "lucide-react";
import {
  BIBLE_CHARACTERS,
  BIBLE_CHARACTER_MAP,
  CHARACTER_ERAS,
  CHARACTER_ROLE_FILTERS,
  searchBibleCharacters,
} from "@/data/bibleCharacters";
import { formatVerseReference } from "@/lib/bible/bibleReferences";
import { resolveTranslationId } from "@/lib/bible/bibleTranslations";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";

const CharacterProfileModal = dynamic(
  () => import("@/components/discover/CharacterProfileModal"),
  { ssr: false }
);

const TESTAMENT_TABS = [
  { id: "all", label: "Whole Bible" },
  { id: "old", label: "Old Testament" },
  { id: "new", label: "New Testament" },
];

function getSpecRef(spec) {
  return formatVerseReference({
    bookId: spec.bookId,
    chapter: spec.chapter,
    verse: spec.verse,
    endVerse: spec.endVerse,
  });
}

function CharacterUrlSync({ onSync }) {
  const searchParams = useSearchParams();
  const eraParam = searchParams.get("era");
  const focusParam = searchParams.get("focus");
  const lastSigRef = useRef("");

  useEffect(() => {
    const sig = `${eraParam || ""}:${focusParam || ""}`;
    if (!sig || sig === ":" || sig === lastSigRef.current) return;
    lastSigRef.current = sig;
    const timer = setTimeout(() => {
      onSync(eraParam, focusParam);
    }, 0);
    return () => clearTimeout(timer);
  }, [eraParam, focusParam, onSync]);

  return null;
}

export default function BibleCharactersAtlas() {
  const { preferences } = useReadingPreferences();
  const hydrated = useIsHydrated();

  const [query, setQuery] = useState("");
  const [selectedEra, setSelectedEra] = useState("all");
  const [selectedTestament, setSelectedTestament] = useState("all");
  const [selectedRole, setSelectedRole] = useState("all");
  const [viewMode, setViewMode] = useState("cards"); // "cards" | "table"
  const [recallMode, setRecallMode] = useState(false);
  const [revealedIds, setRevealedIds] = useState({});
  const [activeCharacterId, setActiveCharacterId] = useState(null);

  const handleUrlSync = useMemo(
    () => (eraParam, focusParam) => {
      if (eraParam && CHARACTER_ERAS.some((e) => e.id === eraParam)) {
        setSelectedEra(eraParam);
      }
      if (focusParam && BIBLE_CHARACTER_MAP[focusParam]) {
        setActiveCharacterId(focusParam);
      }
    },
    []
  );

  resolveTranslationId(preferences.translation, { fallbackToDefault: true });

  const eraCounts = useMemo(() => {
    const map = {};
    for (const era of CHARACTER_ERAS) map[era.id] = 0;
    for (const char of BIBLE_CHARACTERS) {
      map[char.eraId] = (map[char.eraId] || 0) + 1;
    }
    return map;
  }, []);

  const filteredCharacters = useMemo(() => {
    return searchBibleCharacters(query, {
      eraId: selectedEra,
      role: selectedRole,
      testament: selectedTestament,
    });
  }, [query, selectedEra, selectedRole, selectedTestament]);

  const groupedByEra = useMemo(() => {
    const groups = [];
    for (const era of CHARACTER_ERAS) {
      if (selectedEra !== "all" && era.id !== selectedEra) continue;
      const items = filteredCharacters.filter((c) => c.eraId === era.id);
      if (items.length > 0) {
        groups.push({ era, items });
      }
    }
    return groups;
  }, [filteredCharacters, selectedEra]);

  const hasFilters =
    query.trim() !== "" ||
    selectedEra !== "all" ||
    selectedTestament !== "all" ||
    selectedRole !== "all";

  const clearAllFilters = () => {
    setQuery("");
    setSelectedEra("all");
    setSelectedTestament("all");
    setSelectedRole("all");
  };

  const toggleReveal = (id) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleToggleRecall = () => {
    setRecallMode((prev) => {
      setRevealedIds({});
      return !prev;
    });
  };

  const revealedCount = filteredCharacters.filter((c) => revealedIds[c.id]).length;

  return (
    <div className="vf-container vf-page-shell space-y-6 sm:space-y-8">
      <Suspense fallback={null}>
        <CharacterUrlSync onSync={handleUrlSync} />
      </Suspense>
      {/* Header Banner */}
      <section className="rounded-3xl vf-card p-5 sm:p-8 border border-[var(--vf-gold)]/40 space-y-4 sm:space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.18em] text-[var(--vf-gold)]">
              <Users className="h-3.5 w-3.5" />
              Systematic Bible Reference • {BIBLE_CHARACTERS.length} Key Figures
            </span>
            <h1 className="font-serif-display text-3xl sm:text-4xl font-medium text-[var(--vf-text)]">
              Bible Characters Atlas
            </h1>
            <p className="text-sm text-[var(--vf-muted)] max-w-2xl leading-relaxed">
              Explore every major figure from Creation to the Early Church in chronological order—with
              Hebrew/Greek name meanings, 3-step life arcs, connected relationships, and direct Scripture links.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              aria-pressed={recallMode}
              onClick={handleToggleRecall}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-medium transition-all ${
                recallMode
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent"
                  : "border-[var(--vf-gold)]/55 bg-[var(--vf-gold-soft)] text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
              }`}
            >
              {recallMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span>{recallMode ? "Exit Recall Mode" : "Quick Recall Practice"}</span>
            </button>

            <Link
              href="/discover#names-of-god"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-4 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              <span>Names of the LORD</span>
            </Link>
          </div>
        </div>

        {/* 8-Era Chronological Storyline Strip */}
        <div className="rounded-2xl bg-[var(--vf-surface)]/55 border border-[var(--vf-border)] p-3.5 sm:p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-muted)]">
              Chronological Timeline — 8 Eras of Scripture
            </span>
            <span className="text-xs text-[var(--vf-forest)] font-medium">
              Showing {filteredCharacters.length} of {BIBLE_CHARACTERS.length} characters
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-9 gap-2">
            <button
              type="button"
              onClick={() => setSelectedEra("all")}
              aria-pressed={selectedEra === "all"}
              className={`rounded-xl border px-3 py-2 text-left transition-colors ${
                selectedEra === "all"
                  ? "border-[var(--vf-forest)] bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                  : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
              }`}
            >
              <span className="block text-[10px] font-semibold uppercase tracking-wider opacity-80">
                Complete
              </span>
              <span className="block text-xs font-semibold truncate">All 8 Eras</span>
              <span className="block text-[11px] opacity-85">{BIBLE_CHARACTERS.length} people</span>
            </button>

            {CHARACTER_ERAS.map((era) => {
              const active = selectedEra === era.id;
              return (
                <button
                  key={era.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedEra(era.id)}
                  className={`rounded-xl border px-3 py-2 text-left transition-colors ${
                    active
                      ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)] ring-1 ring-[var(--vf-gold)]/45"
                      : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/85 text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                  }`}
                >
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--vf-gold)]">
                    Era {era.order} • {era.span}
                  </span>
                  <span className="block text-xs font-semibold truncate">{era.title}</span>
                  <span className="block text-[11px] text-[var(--vf-muted)]">
                    {eraCounts[era.id]} people
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search, Testament, Role & View Mode Bar */}
        <div className="space-y-3">
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-[var(--vf-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search Bible characters"
                placeholder="Search by name, Hebrew/Greek meaning, role, or book (e.g. Ruth, Peter, 'friend')..."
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

            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] p-0.5"
                role="group"
                aria-label="Filter by Testament"
              >
                {TESTAMENT_TABS.map((t) => {
                  const active = selectedTestament === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedTestament(t.id)}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                          : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>

              <div
                className="inline-flex rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] p-0.5"
                role="group"
                aria-label="Switch layout view"
              >
                <button
                  type="button"
                  aria-pressed={viewMode === "cards"}
                  onClick={() => setViewMode("cards")}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    viewMode === "cards"
                      ? "bg-[var(--vf-gold-soft)] text-[var(--vf-text)] border border-[var(--vf-gold)]/50"
                      : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span>Study Cards</span>
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === "table"}
                  onClick={() => setViewMode("table")}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    viewMode === "table"
                      ? "bg-[var(--vf-gold-soft)] text-[var(--vf-text)] border border-[var(--vf-gold)]/50"
                      : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  <Table2 className="h-3.5 w-3.5" />
                  <span>Master Table</span>
                </button>
              </div>
            </div>
          </div>

          {/* Role Filter Pills + Recall Counter */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by role">
              {CHARACTER_ROLE_FILTERS.map((rf) => {
                const active = selectedRole === rf.id;
                return (
                  <button
                    key={rf.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedRole(rf.id)}
                    className={`min-h-[34px] rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      active
                        ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/60 text-[var(--vf-text)]"
                        : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/70 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                    }`}
                  >
                    {rf.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              {recallMode && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-medium text-[var(--vf-forest)]">
                    {revealedCount} / {filteredCharacters.length} revealed
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedIds(
                        Object.fromEntries(filteredCharacters.map((c) => [c.id, true]))
                      )
                    }
                    className="text-[var(--vf-forest)] font-medium hover:underline"
                  >
                    Reveal All
                  </button>
                  <button
                    type="button"
                    onClick={() => setRevealedIds({})}
                    className="text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  >
                    Hide All
                  </button>
                </div>
              )}

              {hasFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--vf-border)] px-3 py-1 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Results */}
      {filteredCharacters.length === 0 ? (
        <section className="rounded-3xl vf-surface p-10 text-center space-y-3">
          <Compass className="h-7 w-7 text-[var(--vf-gold)] mx-auto" />
          <h2 className="font-serif-display text-2xl text-[var(--vf-text)]">
            No characters match those filters
          </h2>
          <p className="text-sm text-[var(--vf-muted)] max-w-md mx-auto">
            Try clearing the role or era filter, or searching with a shorter keyword like a name or Bible book.
          </p>
          <button
            type="button"
            onClick={clearAllFilters}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-2 text-xs font-medium"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Show All {BIBLE_CHARACTERS.length} Characters</span>
          </button>
        </section>
      ) : viewMode === "table" ? (
        <section className="rounded-3xl vf-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--vf-border)] bg-[var(--vf-surface)]/75 text-[11px] font-semibold uppercase tracking-wider text-[var(--vf-muted)]">
                  <th className="py-3.5 px-4">Character &amp; Script</th>
                  <th className="py-3.5 px-4">Name Meaning</th>
                  <th className="py-3.5 px-4">Era &amp; Origin</th>
                  <th className="py-3.5 px-4">Role &amp; Memory Hook</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--vf-border)] text-sm">
                {filteredCharacters.map((char) => {
                  const hidden = recallMode && !revealedIds[char.id];
                  const era = CHARACTER_ERAS.find((e) => e.id === char.eraId);
                  const refText = getSpecRef(char.passageSpec);
                  return (
                    <tr
                      key={char.id}
                      className="hover:bg-[var(--vf-surface)]/45 transition-colors align-top"
                    >
                      <td className="py-3.5 px-4 min-w-[180px]">
                        <button
                          type="button"
                          onClick={() => setActiveCharacterId(char.id)}
                          className="text-left font-serif-display text-lg font-medium text-[var(--vf-text)] hover:text-[var(--vf-forest)] transition-colors"
                        >
                          {char.name}
                        </button>
                        <span className="block text-xs text-[var(--vf-forest)] mt-0.5">
                          {char.hebrewOrGreek}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 min-w-[160px]">
                        {hidden ? (
                          <button
                            type="button"
                            onClick={() => toggleReveal(char.id)}
                            className="inline-flex items-center gap-1 rounded-full border border-dashed border-[var(--vf-gold)]/60 px-2.5 py-1 text-xs text-[var(--vf-forest)]"
                          >
                            <Eye className="h-3 w-3" />
                            <span>Tap to recall</span>
                          </button>
                        ) : (
                          <span className="inline-block rounded-lg bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/30 px-2.5 py-1 text-xs font-medium text-[var(--vf-text)]">
                            {char.nameMeaning}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 min-w-[170px]">
                        <span className="block text-xs font-semibold text-[var(--vf-gold)]">
                          Era {era?.order}: {era?.title}
                        </span>
                        <span className="block text-xs text-[var(--vf-muted)] mt-0.5">
                          {char.origin}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 min-w-[260px]">
                        {hidden ? (
                          <span className="text-xs text-[var(--vf-muted)] italic">
                            Hidden for recall practice
                          </span>
                        ) : (
                          <div className="space-y-1">
                            <span className="block text-xs font-semibold text-[var(--vf-text)]">
                              {char.role}
                            </span>
                            <span className="block text-xs text-[var(--vf-muted)] leading-relaxed">
                              {char.quickRecall}
                            </span>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => setActiveCharacterId(char.id)}
                          className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-3 py-1.5 text-xs font-medium hover:opacity-95"
                        >
                          <span>Full Profile</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                        <Link
                          href={`/read?book=${char.passageSpec.bookId}&chapter=${char.passageSpec.chapter}&verse=${char.passageSpec.verse}`}
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--vf-border)] px-3 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                        >
                          <BookOpen className="h-3 w-3 text-[var(--vf-sage)]" />
                          <span>{refText}</span>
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
        <div className="space-y-10">
          {groupedByEra.map(({ era, items }) => (
            <section
              key={era.id}
              aria-labelledby={`era-heading-${era.id}`}
              className="vf-section-auto space-y-4 scroll-mt-24"
            >
              {/* Era Section Header */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-2 border-b border-[var(--vf-border)]">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--vf-gold)]">
                    Era {era.order} of 8 • {era.span}
                  </span>
                  <h2
                    id={`era-heading-${era.id}`}
                    className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--vf-text)]"
                  >
                    {era.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--vf-muted)] mt-0.5 max-w-2xl">
                    {era.summary}
                  </p>
                </div>
                <span className="text-xs font-medium text-[var(--vf-forest)] shrink-0">
                  {items.length} {items.length === 1 ? "character" : "characters"}
                </span>
              </div>

              {/* Systematic Character Study Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map((char) => {
                  const hidden = recallMode && !revealedIds[char.id];
                  const refText = getSpecRef(char.passageSpec);

                  return (
                    <article
                      key={char.id}
                      id={`char-card-${char.id}`}
                      className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/80 p-5 flex flex-col justify-between gap-4 hover:border-[var(--vf-gold)]/65 transition-colors shadow-[var(--vf-shadow-soft)] scroll-mt-24"
                    >
                      <div className="space-y-3">
                        {/* Name + Script */}
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-serif-display text-xl font-semibold text-[var(--vf-text)] leading-tight">
                              {char.name}
                            </h3>
                            <span className="shrink-0 rounded-full bg-[var(--vf-surface)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--vf-muted)]">
                              {char.testament === "old"
                                ? "OT"
                                : char.testament === "new"
                                ? "NT"
                                : "OT / NT"}
                            </span>
                          </div>
                          <span className="inline-block rounded-lg bg-[var(--vf-surface)] px-2 py-0.5 text-xs font-medium text-[var(--vf-forest)]">
                            {char.hebrewOrGreek}
                          </span>
                          <div>
                            <span className="inline-block rounded-full bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/35 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--vf-text)]">
                              {hidden ? "Meaning hidden — test recall" : char.nameMeaning}
                            </span>
                          </div>
                        </div>

                        {hidden ? (
                          <button
                            type="button"
                            onClick={() => toggleReveal(char.id)}
                            className="w-full min-h-[108px] rounded-xl border border-dashed border-[var(--vf-gold)]/60 bg-[var(--vf-surface)]/45 p-4 flex flex-col items-center justify-center gap-1.5 text-xs font-medium text-[var(--vf-forest)] hover:bg-[var(--vf-gold-soft)]/45 transition-colors"
                          >
                            <Eye className="h-4 w-4 text-[var(--vf-gold)]" />
                            <span>Tap to reveal meaning, role &amp; life story</span>
                            <span className="text-[11px] text-[var(--vf-muted)] font-normal">
                              Anchor: {refText}
                            </span>
                          </button>
                        ) : (
                          <>
                            <div className="text-xs space-y-1">
                              <p className="font-semibold text-[var(--vf-text)]">{char.role}</p>
                              <p className="text-[var(--vf-muted)]">{char.origin}</p>
                            </div>

                            <p className="text-xs font-medium text-[var(--vf-forest)] bg-[var(--vf-forest-soft)] rounded-xl px-3 py-2 leading-relaxed">
                              {char.quickRecall}
                            </p>

                            <p className="text-xs sm:text-[13px] text-[var(--vf-text-soft)] leading-relaxed line-clamp-3">
                              {char.summary}
                            </p>

                            {char.keyRelationships?.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-0.5">
                                {char.keyRelationships.slice(0, 2).map((rel) => (
                                  <button
                                    key={rel.label + rel.characterId}
                                    type="button"
                                    onClick={() => setActiveCharacterId(rel.characterId)}
                                    className="rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)]/75 px-2 py-0.5 text-[11px] text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                                  >
                                    {rel.label}
                                  </button>
                                ))}
                              </div>
                            )}
                          </>
                        )}
                      </div>

                      {/* Footer CTA */}
                      <div className="pt-3 border-t border-[var(--vf-border)] flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveCharacterId(char.id)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-3.5 py-1.5 text-xs font-medium hover:opacity-95 transition-opacity"
                        >
                          <span>In-Depth Profile</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>

                        <Link
                          href={`/read?book=${char.passageSpec.bookId}&chapter=${char.passageSpec.chapter}&verse=${char.passageSpec.verse}`}
                          className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-[var(--vf-forest)] hover:underline"
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>{refText}</span>
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* In-Depth Profile Overlay Modal */}
      {hydrated && activeCharacterId && (
        <CharacterProfileModal
          characterId={activeCharacterId}
          onSelectCharacter={(nextId) => setActiveCharacterId(nextId)}
          onClose={() => setActiveCharacterId(null)}
        />
      )}
    </div>
  );
}
