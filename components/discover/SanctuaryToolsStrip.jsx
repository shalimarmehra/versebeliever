import Link from "next/link";
import { ArrowRight, Brain, HeartHandshake, Library } from "lucide-react";

const STUDY_SHORTCUTS = [
  { label: "66 Books", href: "/study?tab=books" },
  { label: "Parables", href: "/study?tab=parables" },
  { label: "Miracles", href: "/study?tab=miracles" },
  { label: 'Jesus "I AM"', href: "/study?tab=i-am" },
  { label: "Beatitudes & Love", href: "/study?tab=beatitudes" },
  { label: "Fruit & Armor", href: "/study?tab=spirit-armor" },
  { label: "Covenants & Heb 11", href: "/study?tab=covenants" },
  { label: "Prophecies", href: "/study?tab=prophecies" },
  { label: "Great Prayers", href: "/study?tab=prayers" },
  { label: "Psalms", href: "/study?tab=psalms" },
  { label: "7 Feasts", href: "/study?tab=feasts" },
  { label: "Tribes & Kings", href: "/study?tab=tribes-kings" },
  { label: "Sacred Places", href: "/study?tab=places" },
];

const SANCTUARY_TOOLS = [
  {
    href: "/study",
    title: "Study Library",
    subtitle: "66 Books · 14 Guides",
    description: "Book outlines in English & हिन्दी, parables, miracles, covenants, feasts & prophecies.",
    icon: Library,
  },
  {
    href: "/memorize",
    title: "Memorize & Quiz",
    subtitle: "3-Step Trainer",
    description: "Lock promises into memory with first-letter cues and calm recognition rounds.",
    icon: Brain,
  },
  {
    href: "/prayers",
    title: "Prayer Journal",
    subtitle: "Requests · Praise",
    description: "Keep active prayers and answered gratitude anchored privately to Scripture.",
    icon: HeartHandshake,
  },
];

export default function SanctuaryToolsStrip() {
  return (
    <section
      aria-label="Study Library and Growth Tools"
      className="vf-section-auto rounded-3xl vf-card p-4 sm:p-6 space-y-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--vf-gold-soft)] text-[var(--vf-gold)]">
            <Library className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h2 className="font-serif-display text-xl sm:text-2xl font-medium text-[var(--vf-text)] leading-tight">
              Study Library &amp; Tools
            </h2>
            <p className="text-[11px] sm:text-xs text-[var(--vf-muted)]">
              66 books · 14 systematic study guides · memorize &amp; prayer
            </p>
          </div>
        </div>

        <Link
          href="/study"
          className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-3 py-1 text-xs font-medium hover:opacity-95 active:scale-[0.98] transition-all"
        >
          <span>Open Library</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Single-Row Scrollable Topic Jumps */}
      <div className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5">
        {STUDY_SHORTCUTS.map((chip) => (
          <Link
            key={chip.href}
            href={chip.href}
            className="shrink-0 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)]/55 px-2.5 py-1 text-[11px] text-[var(--vf-text-soft)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
          >
            {chip.label}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {SANCTUARY_TOOLS.map((tool) => {
          const Icon = tool.icon;
          return (
            <Link
              key={tool.href}
              href={tool.href}
              className="group rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/70 p-3.5 sm:p-4 hover:border-[var(--vf-gold)]/70 transition-colors flex flex-col justify-between gap-2.5"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-serif-display text-lg font-medium text-[var(--vf-text)] group-hover:text-[var(--vf-forest)] transition-colors">
                    <Icon className="h-4 w-4 text-[var(--vf-gold)] shrink-0" />
                    <span>{tool.title}</span>
                  </span>
                  <span className="text-[10px] font-medium text-[var(--vf-muted)] shrink-0">
                    {tool.subtitle}
                  </span>
                </div>
                <p className="text-xs text-[var(--vf-text-soft)] leading-relaxed line-clamp-2">
                  {tool.description}
                </p>
              </div>
              <div className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--vf-forest)]">
                <span>Open</span>
                <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

