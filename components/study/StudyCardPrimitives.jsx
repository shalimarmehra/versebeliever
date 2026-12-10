"use client";

import Link from "next/link";
import { BookOpen, ChevronDown, ChevronUp } from "lucide-react";
import { BIBLE_CHARACTER_MAP } from "@/data/bibleCharacters";
import { formatVerseReference } from "@/lib/bible/bibleReferences";
import LiveScriptureSnippet from "@/components/study/LiveScriptureSnippet";

export function formatSpec(spec) {
  if (!spec?.bookId) return "";
  return formatVerseReference({
    bookId: spec.bookId,
    chapter: spec.chapter,
    verse: spec.verse,
    endVerse: spec.endVerse,
  });
}

export function CharacterChipsRow({ characterIds }) {
  const valid = (characterIds || [])
    .map((id) => BIBLE_CHARACTER_MAP[id])
    .filter(Boolean);
  if (valid.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-[11px] font-medium text-[var(--vf-muted)] mr-0.5">
        Bible Figures:
      </span>
      {valid.map((ch) => (
        <Link
          key={ch.id}
          href={`/characters?focus=${ch.id}`}
          className="rounded-full border border-[var(--vf-border)] bg-[var(--vf-bg)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
        >
          {ch.name.split(" (")[0]}
        </Link>
      ))}
    </div>
  );
}

export function StudyPassageFooter({
  openKey,
  spec,
  secondarySpec = null,
  titlePrefix = "",
  expandedMap,
  onToggle,
}) {
  const isOpen = Boolean(expandedMap?.[openKey]);
  const primaryRef = formatSpec(spec);
  const secondaryRef = secondarySpec ? formatSpec(secondarySpec) : "";

  return (
    <div className="space-y-3">
      {isOpen && (
        <div className="space-y-2.5">
          {spec && <LiveScriptureSnippet spec={spec} titlePrefix={titlePrefix} />}
          {secondarySpec && (
            <LiveScriptureSnippet
              spec={secondarySpec}
              titlePrefix={`${titlePrefix} (Fulfillment)`}
            />
          )}
        </div>
      )}

      <div className="pt-3 border-t border-[var(--vf-border)] flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => onToggle(openKey)}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vf-gold)]/55 bg-[var(--vf-gold-soft)]/70 px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
        >
          {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          <span>
            {isOpen
              ? "Hide Scripture"
              : secondaryRef
              ? `Read ${primaryRef} + ${secondaryRef}`
              : `Read ${primaryRef}`}
          </span>
        </button>

        {spec?.bookId && (
          <Link
            href={`/read?book=${spec.bookId}&chapter=${spec.chapter}&verse=${spec.verse}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-3.5 py-1.5 text-xs font-medium hover:opacity-95"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Open {primaryRef}</span>
          </Link>
        )}
      </div>
    </div>
  );
}
