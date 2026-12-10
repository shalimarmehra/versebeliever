"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  Sparkles,
  Users,
} from "lucide-react";
import {
  BIBLE_CHARACTERS,
  CHARACTER_ERAS,
  CHARACTER_ERA_MAP,
} from "@/data/bibleCharacters";
import { formatVerseReference } from "@/lib/bible/bibleReferences";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";

const CharacterProfileModal = dynamic(
  () => import("@/components/discover/CharacterProfileModal"),
  { ssr: false }
);

const FEATURED_GROUPS = [
  { id: "all", label: "Featured Spotlight" },
  { id: "old", label: "Old Testament" },
  { id: "new", label: "New Testament" },
];

export default function BibleCharactersSection({ variant = "discover" }) {
  const hydrated = useIsHydrated();
  const [groupFilter, setGroupFilter] = useState("all");
  const [recallMode, setRecallMode] = useState(false);
  const [revealedIds, setRevealedIds] = useState({});
  const [activeCharacterId, setActiveCharacterId] = useState(null);

  const isHome = variant === "home";

  const eraCounts = useMemo(() => {
    const counts = {};
    for (const c of BIBLE_CHARACTERS) {
      counts[c.eraId] = (counts[c.eraId] || 0) + 1;
    }
    return counts;
  }, []);

  const spotlightCharacters = useMemo(() => {
    const featured = BIBLE_CHARACTERS.filter((c) => c.featured);
    const filtered = featured.filter((c) => {
      if (groupFilter === "all") return true;
      return c.testament === groupFilter || c.testament === "both";
    });
    return filtered.slice(0, isHome ? 6 : 9);
  }, [groupFilter, isHome]);

  const toggleReveal = (id) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      id="bible-characters"
      aria-labelledby="bible-characters-heading"
      className="vf-section-auto rounded-3xl vf-card p-5 sm:p-8 space-y-5 scroll-mt-24 border border-[var(--vf-gold)]/40"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] text-[var(--vf-gold)]">
            <Users className="h-3.5 w-3.5" />
            Systematic Reference · {BIBLE_CHARACTERS.length} Figures · 8 Eras
          </span>
          <h2
            id="bible-characters-heading"
            className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--vf-text)] mt-1"
          >
            Bible Characters Encyclopedia
          </h2>
          <p className="text-xs sm:text-sm text-[var(--vf-muted)] mt-1 max-w-2xl leading-relaxed">
            Study every major figure from Creation to the Early Church in systematic order—with
            Hebrew &amp; Greek name meanings, 3-step life arcs, linked relationships, and verified Scripture.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            aria-pressed={recallMode}
            onClick={() => {
              setRecallMode((prev) => !prev);
              setRevealedIds({});
            }}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-medium transition-all ${
              recallMode
                ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent"
                : "border-[var(--vf-gold)]/55 bg-[var(--vf-gold-soft)] text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
            }`}
          >
            {recallMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{recallMode ? "Exit Recall Mode" : "Quick Recall Practice"}</span>
          </button>

          <Link
            href="/characters"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-1.5 text-xs font-medium hover:opacity-95 active:scale-[0.98] transition-all"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Explore All {BIBLE_CHARACTERS.length} Characters</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* 8-Era Chronological Strip */}
      <div className="rounded-2xl bg-[var(--vf-surface)]/55 border border-[var(--vf-border)] p-3.5 sm:p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-muted)]">
            Chronological Timeline — Tap Any Era to Open Systematic Study
          </span>
          <Link
            href="/characters"
            className="text-xs font-medium text-[var(--vf-forest)] hover:underline"
          >
            Master Table &amp; Search →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          {CHARACTER_ERAS.map((era) => (
            <Link
              key={era.id}
              href={`/characters?era=${era.id}`}
              className="rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/85 px-3 py-2 hover:border-[var(--vf-gold)] transition-colors"
            >
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--vf-gold)]">
                Era {era.order} · {era.span}
              </span>
              <span className="block text-xs font-semibold text-[var(--vf-text)] truncate">
                {era.title}
              </span>
              <span className="block text-[11px] text-[var(--vf-muted)]">
                {eraCounts[era.id] || 0} characters
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter spotlight characters">
        {FEATURED_GROUPS.map((tab) => {
          const active = groupFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={active}
              onClick={() => setGroupFilter(tab.id)}
              className={`min-h-[36px] rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                active
                  ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/60 text-[var(--vf-text)]"
                  : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Spotlight Character Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
        {spotlightCharacters.map((char) => {
          const hidden = recallMode && !revealedIds[char.id];
          const era = CHARACTER_ERA_MAP[char.eraId];
          const refText = formatVerseReference({
            bookId: char.passageSpec.bookId,
            chapter: char.passageSpec.chapter,
            verse: char.passageSpec.verse,
            endVerse: char.passageSpec.endVerse,
          });

          return (
            <article
              key={char.id}
              className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/75 p-4 sm:p-5 flex flex-col justify-between gap-3 hover:border-[var(--vf-gold)]/60 transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-serif-display text-xl font-semibold text-[var(--vf-text)] leading-tight">
                      {char.name}
                    </h3>
                    <span className="mt-1 inline-block rounded-lg bg-[var(--vf-surface)] px-2 py-0.5 text-xs font-medium text-[var(--vf-forest)]">
                      {char.hebrewOrGreek}
                    </span>
                  </div>
                  <span className="shrink-0 text-[10px] font-medium uppercase tracking-wider text-[var(--vf-gold)]">
                    Era {era?.order}
                  </span>
                </div>

                {hidden ? (
                  <button
                    type="button"
                    onClick={() => toggleReveal(char.id)}
                    className="w-full min-h-[96px] rounded-xl border border-dashed border-[var(--vf-gold)]/60 bg-[var(--vf-surface)]/45 p-4 flex flex-col items-center justify-center gap-1 text-xs font-medium text-[var(--vf-forest)] hover:bg-[var(--vf-gold-soft)]/45 transition-colors"
                  >
                    <Eye className="h-4 w-4 text-[var(--vf-gold)]" />
                    <span>Tap to reveal name meaning &amp; role</span>
                    <span className="text-[11px] text-[var(--vf-muted)] font-normal">
                      {refText}
                    </span>
                  </button>
                ) : (
                  <>
                    <div>
                      <span className="inline-block rounded-full bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/35 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--vf-text)]">
                        {char.nameMeaning}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[var(--vf-text)]">{char.role}</p>
                    <p className="text-xs font-medium text-[var(--vf-forest)] bg-[var(--vf-forest-soft)] rounded-xl px-3 py-2 leading-relaxed">
                      {char.quickRecall}
                    </p>
                  </>
                )}
              </div>

              <div className="pt-2.5 border-t border-[var(--vf-border)] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setActiveCharacterId(char.id)}
                  className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-forest-soft)] text-[var(--vf-forest)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--vf-forest)] hover:text-[var(--vf-accent-text)] transition-colors"
                >
                  <span>In-Depth Profile</span>
                  <ArrowRight className="h-3 w-3" />
                </button>

                <Link
                  href={`/read?book=${char.passageSpec.bookId}&chapter=${char.passageSpec.chapter}&verse=${char.passageSpec.verse}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--vf-forest)] hover:underline"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>{refText}</span>
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      {hydrated && activeCharacterId && (
        <CharacterProfileModal
          characterId={activeCharacterId}
          onSelectCharacter={(nextId) => setActiveCharacterId(nextId)}
          onClose={() => setActiveCharacterId(null)}
        />
      )}
    </section>
  );
}
