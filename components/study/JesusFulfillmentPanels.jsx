"use client";

import { HeartHandshake, Sparkles } from "lucide-react";
import {
  JOHNS_SEVEN_SIGNS,
  buildPrayBackToJesusTemplate,
} from "@/data/jesusGloryData";
import { StudyEmptyState, StudyPassageFooter } from "@/components/study/StudyCardPrimitives";
import { matchesStudyQuery } from "@/lib/bible/studySearch";
import { usePrayers } from "@/hooks/usePrayers";
import { useAppShell } from "@/components/shared/AppContext";

export function JohnsSevenSignsPanel({ query, expandedMap, onToggle, onReset }) {
  const { addPrayer } = usePrayers();
  const { showToast } = useAppShell();

  const items = JOHNS_SEVEN_SIGNS.filter((item) =>
    matchesStudyQuery(query, [
      item.signTitle,
      item.signRefLabel,
      item.iAmTitle,
      item.iAmRefLabel,
      item.worshipReflection,
    ])
  );

  const handleSaveSignPrayer = (item) => {
    addPrayer({
      ...buildPrayBackToJesusTemplate({
        reference: `${item.signRefLabel} / ${item.iAmRefLabel}`,
        text: item.worshipReflection,
        jesusTitle: item.iAmTitle,
        prayerPrompt: item.prayerPrompt,
      }),
      bookId: item.iAmSpec.bookId,
      chapter: item.iAmSpec.chapter,
      verse: item.iAmSpec.verse,
    });
    showToast(`Saved prayer from John's Sign #${item.signNumber}`);
  };

  if (items.length === 0) {
    return <StudyEmptyState query={query} label="signs" onReset={onReset} />;
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs sm:text-sm text-[var(--vf-muted)] max-w-2xl">
          Follow John&apos;s seven Gospel signs side-by-side with Jesus&apos;{" "}
          <strong>&ldquo;I AM&rdquo;</strong> self-revelations—seeing how every miracle points to who Christ is.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((item) => (
          <article
            key={item.id}
            className="rounded-3xl vf-card p-5 sm:p-6 flex flex-col justify-between gap-4 border border-[var(--vf-border)] hover:border-[var(--vf-gold)]/60 transition-colors"
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/35 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--vf-text)]">
                  <Sparkles className="h-3 w-3 text-[var(--vf-gold)]" />
                  Sign {item.signNumber} of 7 · {item.signRefLabel}
                </span>
                <button
                  type="button"
                  onClick={() => handleSaveSignPrayer(item)}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                >
                  <HeartHandshake className="h-3 w-3 text-[var(--vf-gold)]" />
                  Pray Back
                </button>
              </div>

              <div>
                <h2 className="font-serif-display text-xl sm:text-2xl font-medium text-[var(--vf-text)]">
                  {item.signTitle}
                </h2>
                <p className="text-xs font-semibold text-[var(--vf-forest)] mt-1">
                  Revelation: {item.iAmTitle} ({item.iAmRefLabel})
                </p>
              </div>

              <p className="text-xs sm:text-sm text-[var(--vf-text-soft)] leading-relaxed">
                {item.worshipReflection}
              </p>

              <p className="text-xs italic text-[var(--vf-muted)] rounded-xl bg-[var(--vf-surface)]/65 px-3 py-2 border-l-2 border-[var(--vf-gold)]">
                Prayer: &ldquo;{item.prayerPrompt}&rdquo;
              </p>
            </div>

            <StudyPassageFooter
              openKey={`jsign:${item.id}`}
              spec={item.signSpec}
              secondarySpec={item.iAmSpec}
              titlePrefix={`Sign ${item.signNumber}: ${item.signTitle}`}
              expandedMap={expandedMap}
              onToggle={onToggle}
            />
          </article>
        ))}
      </div>
    </section>
  );
}
