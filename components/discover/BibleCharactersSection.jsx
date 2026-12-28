"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ArrowRight, BookOpen, Users } from "lucide-react";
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

const TESTAMENT_FILTERS = [
  { id: "all", label: "All" },
  { id: "old", label: "OT" },
  { id: "new", label: "NT" },
];

export default function BibleCharactersSection({ variant = "discover" }) {
  const hydrated = useIsHydrated();
  const [groupFilter, setGroupFilter] = useState("all");
  const [activeCharacterId, setActiveCharacterId] = useState(null);

  const isHome = variant === "home";

  const spotlightCharacters = useMemo(() => {
    const featured = BIBLE_CHARACTERS.filter((c) => c.featured);
    const filtered = featured.filter((c) => {
      if (groupFilter === "all") return true;
      return c.testament === groupFilter || c.testament === "both";
    });
    return filtered.slice(0, isHome ? 6 : 9);
  }, [groupFilter, isHome]);

  return (
    <section
      id="bible-characters"
      aria-labelledby="bible-characters-heading"
      className="vf-section-auto rounded-3xl vf-card p-4 sm:p-6 space-y-3.5 scroll-mt-24"
    >
      {/* Compact Minimal Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--vf-forest-soft)] text-[var(--vf-forest)]">
            <Users className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h2
              id="bible-characters-heading"
              className="font-serif-display text-xl sm:text-2xl font-medium text-[var(--vf-text)] leading-tight"
            >
              Bible Characters
            </h2>
            <p className="text-[11px] sm:text-xs text-[var(--vf-muted)]">
              {BIBLE_CHARACTERS.length} figures · {CHARACTER_ERAS.length} eras
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            className="inline-flex rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] p-0.5"
            role="group"
            aria-label="Filter spotlight characters"
          >
            {TESTAMENT_FILTERS.map((tab) => {
              const active = groupFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setGroupFilter(tab.id)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                      : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <Link
            href="/characters"
            className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-3 py-1 text-xs font-medium hover:opacity-95 active:scale-[0.98] transition-all"
          >
            <span>All {BIBLE_CHARACTERS.length}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Single-Row Scrollable Era Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5">
        {CHARACTER_ERAS.map((era) => (
          <Link
            key={era.id}
            href={`/characters?era=${era.id}`}
            className="shrink-0 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)]/55 px-2.5 py-1 text-[11px] text-[var(--vf-text-soft)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
          >
            <span className="text-[var(--vf-gold)] font-medium mr-1">{era.order}.</span>
            {era.title}
          </Link>
        ))}
      </div>

      {/* Minimal Character Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {spotlightCharacters.map((char) => {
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
              className="group rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/70 p-3.5 flex flex-col justify-between gap-2.5 hover:border-[var(--vf-gold)]/70 transition-colors"
            >
              <button
                type="button"
                onClick={() => setActiveCharacterId(char.id)}
                className="text-left space-y-1 focus-visible:outline-none"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-serif-display text-lg font-medium text-[var(--vf-text)] group-hover:text-[var(--vf-forest)] transition-colors truncate">
                    {char.name}
                  </h3>
                  <span className="shrink-0 text-[11px] text-[var(--vf-muted)]">
                    Era {era?.order}
                  </span>
                </div>

                <p className="text-xs font-medium text-[var(--vf-gold)] truncate">
                  {char.nameMeaning}
                  <span className="text-[var(--vf-muted)] font-normal">
                    {" "}· {char.hebrewOrGreek}
                  </span>
                </p>

                <p className="text-xs text-[var(--vf-text-soft)] line-clamp-2 leading-relaxed">
                  {char.quickRecall}
                </p>
              </button>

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
