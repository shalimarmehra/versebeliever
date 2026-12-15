import Link from "next/link";
import { ArrowRight, Brain, HeartHandshake, Library, Trophy, Users } from "lucide-react";

const SANCTUARY_TOOLS = [
  {
    href: "/competition",
    title: "Verse Competition Studio",
    subtitle: "Last Sun of Jan · 6-Player",
    description: "Character/book buckets, >3s launch timer, 6-player elimination mock & volunteer sheet.",
    icon: Trophy,
  },
  {
    href: "/characters",
    title: "Bible Characters Atlas",
    subtitle: "96 Figures · 8 Eras",
    description: "Hebrew/Greek name meanings, 3-step life arcs, linked relationships & Quick Recall.",
    icon: Users,
  },
  {
    href: "/study",
    title: "Scripture Study Library",
    subtitle: "66 Books · Parables · Miracles",
    description: "Explore every Bible book outline, Christ connection, Gospel parable & miracle.",
    icon: Library,
  },
  {
    href: "/memorize",
    title: "Memorize & Quiz Studio",
    subtitle: "3-Step Trainer · Calm Quiz",
    description: "Lock promises into memory with first-letter scaffolding or calm recognition rounds.",
    icon: Brain,
  },
  {
    href: "/prayers",
    title: "Personal Prayer Journal",
    subtitle: "Requests · Intercession · Praise",
    description: "Keep active prayers and answered gratitude anchored privately to Scripture.",
    icon: HeartHandshake,
  },
];

export default function SanctuaryToolsStrip() {
  return (
    <section aria-label="Study and Growth Sanctuary" className="space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
            Study &amp; Growth Sanctuary
          </h2>
          <p className="text-xs text-[var(--vf-muted)] mt-0.5">
            Systematic tools for deeper understanding, memorization, and daily prayer
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {[
          { label: 'Jesus "I AM"', href: "/study?tab=i-am" },
          { label: "Beatitudes & 1 Cor 13", href: "/study?tab=beatitudes" },
          { label: "Fruit & Armor of God", href: "/study?tab=spirit-armor" },
          { label: "6 Covenants & Heb 11", href: "/study?tab=covenants" },
          { label: "OT → NT Prophecies", href: "/study?tab=prophecies" },
          { label: "Great Prayers", href: "/study?tab=prayers" },
          { label: "Psalms by Season", href: "/study?tab=psalms" },
          { label: "7 Feasts & Tabernacle", href: "/study?tab=feasts" },
          { label: "12 Tribes & Kings", href: "/study?tab=tribes-kings" },
          { label: "Sacred Places & Symbols", href: "/study?tab=places" },
        ].map((chip) => (
          <Link
            key={chip.href}
            href={chip.href}
            className="rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)]/80 px-3 py-1 text-[11px] font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
          >
            {chip.label}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {SANCTUARY_TOOLS.map((tool) => {
          const Icon = tool.icon;
          return (
            <Link
              key={tool.href}
              href={tool.href}
              className="group rounded-2xl vf-card vf-card-interactive p-5 hover:border-[var(--vf-gold)] flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--vf-gold-soft)] text-[var(--vf-gold)] border border-[var(--vf-gold)]/30">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--vf-gold)]">
                    {tool.subtitle}
                  </span>
                </div>
                <h3 className="font-serif-display text-lg font-medium text-[var(--vf-text)]">
                  {tool.title}
                </h3>
                <p className="text-xs text-[var(--vf-muted)] leading-relaxed">
                  {tool.description}
                </p>
              </div>
              <div className="inline-flex items-center gap-1 text-xs font-medium text-[var(--vf-forest)] pt-1">
                <span>Open</span>
                <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
