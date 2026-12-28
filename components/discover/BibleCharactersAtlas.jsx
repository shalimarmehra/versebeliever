"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  Eye,
  EyeOff,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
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
  { id: "all", label: "All" },
  { id: "old", label: "OT" },
  { id: "new", label: "NT" },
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
    <div className="vf-container vf-page-shell space-y-5 sm:space-y-6">
      <Suspense fallback={null}>
        <CharacterUrlSync onSync={handleUrlSync} />
      </Suspense>

      {/* Compact Minimal Header & Filters */}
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
                Bible Characters
              </h1>
              <span className="text-xs text-[var(--vf-muted)]">
                {filteredCharacters.length} of {BIBLE_CHARACTERS.length} · 8 eras
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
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

            <button
              type="button"
              aria-pressed={recallMode}
              onClick={handleToggleRecall}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all ${
                recallMode
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent"
                  : "border-[var(--vf-border)] bg-[var(--vf-surface)]/70 text-[var(--vf-text-soft)] hover:border-[var(--vf-gold)]"
              }`}
            >
              {recallMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span>{recallMode ? "Exit Recall" : "Recall"}</span>
            </button>
          </div>
        </div>

        {/* Search + Testament Toggle */}
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[var(--vf-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search Bible characters"
              placeholder="Search name, meaning, role, or book..."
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

          <div
            className="inline-flex self-start rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] p-0.5 shrink-0"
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
        </div>

        {/* Single-Line Scrollable Era Strip */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5"
          role="group"
          aria-label="Filter by biblical era"
        >
          <button
            type="button"
            onClick={() => setSelectedEra("all")}
            aria-pressed={selectedEra === "all"}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              selectedEra === "all"
                ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
            }`}
          >
            All ({BIBLE_CHARACTERS.length})
          </button>

          {CHARACTER_ERAS.map((era) => {
            const active = selectedEra === era.id;
            return (
              <button
                key={era.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedEra(era.id)}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/60 text-[var(--vf-text)]"
                    : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                <span className="text-[var(--vf-gold)] mr-1">{era.order}.</span>
                {era.title}
                <span className="opacity-65 ml-1">({eraCounts[era.id]})</span>
              </button>
            );
          })}
        </div>

        {/* Single-Line Scrollable Role Filter Strip */}
        <div className="flex items-center justify-between gap-2">
          <div
            className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5"
            role="group"
            aria-label="Filter by role"
          >
            {CHARACTER_ROLE_FILTERS.map((rf) => {
              const active = selectedRole === rf.id;
              return (
                <button
                  key={rf.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedRole(rf.id)}
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/60 text-[var(--vf-text)]"
                      : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/50 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {rf.label}
                </button>
              );
            })}
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="shrink-0 inline-flex items-center gap-1 rounded-full border border-[var(--vf-border)] px-2.5 py-1 text-[11px] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {recallMode && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--vf-surface)]/70 px-3.5 py-2 text-xs">
            <span className="font-medium text-[var(--vf-forest)]">
              Recall Practice: {revealedCount} / {filteredCharacters.length} revealed
            </span>
            <div className="flex items-center gap-3">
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
          </div>
        )}
      </section>

      {/* Main Content Results */}
      {filteredCharacters.length === 0 ? (
        <section className="rounded-3xl vf-surface p-8 text-center space-y-3">
          <Compass className="h-6 w-6 text-[var(--vf-gold)] mx-auto" />
          <h2 className="font-serif-display text-xl text-[var(--vf-text)]">
            No characters match those filters
          </h2>
          <p className="text-xs sm:text-sm text-[var(--vf-muted)] max-w-md mx-auto">
            Try clearing your filter or searching a shorter name, meaning, or Bible book.
          </p>
          <button
            type="button"
            onClick={clearAllFilters}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-2 text-xs font-medium"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Show All {BIBLE_CHARACTERS.length}</span>
          </button>
        </section>
      ) : viewMode === "table" ? (
        <section className="rounded-3xl vf-card overflow-hidden">
          {/* Mobile Compact List Rows */}
          <div className="divide-y divide-[var(--vf-border)] sm:hidden">
            {filteredCharacters.map((char) => {
              const hidden = recallMode && !revealedIds[char.id];
              const era = CHARACTER_ERAS.find((e) => e.id === char.eraId);
              const refText = getSpecRef(char.passageSpec);
              return (
                <div key={char.id} className="p-3.5 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveCharacterId(char.id)}
                      className="text-left min-w-0"
                    >
                      <span className="font-serif-display text-lg font-medium text-[var(--vf-text)] block truncate">
                        {char.name}
                      </span>
                      <span className="text-[11px] text-[var(--vf-muted)]">
                        Era {era?.order} · {char.hebrewOrGreek}
                      </span>
                    </button>
                    <Link
                      href={`/read?book=${char.passageSpec.bookId}&chapter=${char.passageSpec.chapter}&verse=${char.passageSpec.verse}`}
                      className="shrink-0 inline-flex items-center gap-1 rounded-full border border-[var(--vf-border)] px-2.5 py-1 text-[11px] font-medium text-[var(--vf-text)]"
                    >
                      <BookOpen className="h-3 w-3 text-[var(--vf-sage)]" />
                      <span>{refText}</span>
                    </Link>
                  </div>

                  {hidden ? (
                    <button
                      type="button"
                      onClick={() => toggleReveal(char.id)}
                      className="inline-flex items-center gap-1 rounded-full border border-dashed border-[var(--vf-gold)]/60 px-2.5 py-1 text-xs text-[var(--vf-forest)]"
                    >
                      <Eye className="h-3 w-3" />
                      <span>Tap to recall meaning</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveCharacterId(char.id)}
                      className="text-left block w-full space-y-0.5"
                    >
                      <p className="text-xs font-medium text-[var(--vf-gold)]">
                        {char.nameMeaning} · {char.role}
                      </p>
                      <p className="text-xs text-[var(--vf-text-soft)] line-clamp-1">
                        {char.quickRecall}
                      </p>
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Desktop Compact Master Table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--vf-border)] bg-[var(--vf-surface)]/65 text-[11px] font-semibold uppercase tracking-wider text-[var(--vf-muted)]">
                  <th className="py-3 px-4">Character</th>
                  <th className="py-3 px-4">Meaning</th>
                  <th className="py-3 px-4">Role &amp; Summary</th>
                  <th className="py-3 px-4 text-right">Read</th>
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
                      <td className="py-3 px-4 min-w-[165px]">
                        <button
                          type="button"
                          onClick={() => setActiveCharacterId(char.id)}
                          className="text-left font-serif-display text-base font-medium text-[var(--vf-text)] hover:text-[var(--vf-forest)] transition-colors"
                        >
                          {char.name}
                        </button>
                        <span className="block text-[11px] text-[var(--vf-muted)] mt-0.5">
                          Era {era?.order} · {char.hebrewOrGreek}
                        </span>
                      </td>

                      <td className="py-3 px-4 min-w-[155px]">
                        {hidden ? (
                          <button
                            type="button"
                            onClick={() => toggleReveal(char.id)}
                            className="inline-flex items-center gap-1 rounded-full border border-dashed border-[var(--vf-gold)]/60 px-2.5 py-0.5 text-xs text-[var(--vf-forest)]"
                          >
                            <Eye className="h-3 w-3" />
                            <span>Tap to recall</span>
                          </button>
                        ) : (
                          <span className="text-xs font-medium text-[var(--vf-gold)]">
                            {char.nameMeaning}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        {hidden ? (
                          <span className="text-xs text-[var(--vf-muted)] italic">
                            Hidden for recall practice
                          </span>
                        ) : (
                          <div className="space-y-0.5">
                            <span className="block text-xs font-medium text-[var(--vf-text)]">
                              {char.role}
                            </span>
                            <span className="block text-xs text-[var(--vf-muted)] line-clamp-2">
                              {char.quickRecall}
                            </span>
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => setActiveCharacterId(char.id)}
                          className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-forest-soft)] text-[var(--vf-forest)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--vf-forest)] hover:text-[var(--vf-accent-text)] transition-colors"
                        >
                          <span>Profile</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                        <Link
                          href={`/read?book=${char.passageSpec.bookId}&chapter=${char.passageSpec.chapter}&verse=${char.passageSpec.verse}`}
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--vf-border)] px-2.5 py-1 text-xs text-[var(--vf-text-soft)] hover:border-[var(--vf-gold)]"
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
        <div className="space-y-7">
          {groupedByEra.map(({ era, items }) => (
            <section
              key={era.id}
              aria-labelledby={`era-heading-${era.id}`}
              className="vf-section-auto space-y-3 scroll-mt-24"
            >
              {/* Clean Era Header */}
              <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b border-[var(--vf-border)]">
                <div className="min-w-0">
                  <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--vf-gold)]">
                    Era {era.order} · {era.span}
                  </span>
                  <h2
                    id={`era-heading-${era.id}`}
                    className="font-serif-display text-xl sm:text-2xl font-medium text-[var(--vf-text)]"
                  >
                    {era.title}
                  </h2>
                </div>
                <span className="text-xs text-[var(--vf-muted)] shrink-0">
                  {items.length}
                </span>
              </div>

              {/* Minimal Character Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
                {items.map((char) => {
                  const hidden = recallMode && !revealedIds[char.id];
                  const refText = getSpecRef(char.passageSpec);

                  return (
                    <article
                      key={char.id}
                      id={`char-card-${char.id}`}
                      className="group rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/85 p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 hover:border-[var(--vf-gold)]/65 transition-colors scroll-mt-24"
                    >
                      {hidden ? (
                        <button
                          type="button"
                          onClick={() => toggleReveal(char.id)}
                          className="text-left space-y-2 focus-visible:outline-none"
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <h3 className="font-serif-display text-lg font-medium text-[var(--vf-text)]">
                              {char.name}
                            </h3>
                            <span className="text-[10px] uppercase tracking-wider text-[var(--vf-muted)]">
                              {char.testament === "old"
                                ? "OT"
                                : char.testament === "new"
                                ? "NT"
                                : "OT/NT"}
                            </span>
                          </div>
                          <div className="rounded-xl border border-dashed border-[var(--vf-gold)]/55 bg-[var(--vf-surface)]/40 px-3 py-4 flex items-center justify-center gap-1.5 text-xs font-medium text-[var(--vf-forest)]">
                            <Eye className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
                            <span>Tap to reveal meaning &amp; role</span>
                          </div>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setActiveCharacterId(char.id)}
                          className="text-left space-y-1.5 focus-visible:outline-none"
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <h3 className="font-serif-display text-lg font-medium text-[var(--vf-text)] group-hover:text-[var(--vf-forest)] transition-colors truncate">
                              {char.name}
                            </h3>
                            <span className="shrink-0 text-[10px] uppercase tracking-wider text-[var(--vf-muted)]">
                              {char.testament === "old"
                                ? "OT"
                                : char.testament === "new"
                                ? "NT"
                                : "OT/NT"}
                            </span>
                          </div>

                          <p className="text-xs font-medium text-[var(--vf-gold)] truncate">
                            {char.nameMeaning}
                            <span className="text-[var(--vf-muted)] font-normal">
                              {" "}· {char.hebrewOrGreek}
                            </span>
                          </p>

                          <p className="text-xs font-medium text-[var(--vf-text)] truncate">
                            {char.role}
                          </p>

                          <p className="text-xs text-[var(--vf-text-soft)] leading-relaxed line-clamp-2">
                            {char.quickRecall}
                          </p>
                        </button>
                      )}

                      <div className="pt-2 border-t border-[var(--vf-border)]/70 flex items-center justify-between gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setActiveCharacterId(char.id)}
                          className="inline-flex items-center gap-1 font-medium text-[var(--vf-forest)] hover:underline"
                        >
                          <span>Read profile</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>

                        <Link
                          href={`/read?book=${char.passageSpec.bookId}&chapter=${char.passageSpec.chapter}&verse=${char.passageSpec.verse}`}
                          className="inline-flex items-center gap-1 text-[var(--vf-muted)] hover:text-[var(--vf-text)] transition-colors"
                        >
                          <BookOpen className="h-3 w-3 text-[var(--vf-sage)]" />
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
