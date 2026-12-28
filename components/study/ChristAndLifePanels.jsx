"use client";

import Link from "next/link";
import {
  ARMOR_OF_GOD,
  BEATITUDES_LIST,
  FRUIT_OF_THE_SPIRIT,
  JESUS_I_AM_AND_TITLES,
  LOVE_TRAITS_1COR13,
} from "@/data/bibleTheology";
import { CharacterChipsRow, StudyEmptyState, StudyPassageFooter } from "@/components/study/StudyCardPrimitives";
import { matchesStudyQuery } from "@/lib/bible/studySearch";

export function JesusIAmPanel({ query, expandedMap, onToggle, onReset }) {
  const items = JESUS_I_AM_AND_TITLES.filter((x) =>
    matchesStudyQuery(query, [x.title, x.referenceLabel, x.oldTestamentRoot, x.meaning, x.jesusDeclaration])
  );

  if (items.length === 0) {
    return <StudyEmptyState query={query} label='"I AM" titles' onReset={onReset} />;
  }

  return (
    <section className="space-y-4">
      <p className="text-xs sm:text-sm text-[var(--vf-muted)]">
        John&apos;s seven personal <strong>&ldquo;I AM&rdquo; (Egō Eimi)</strong> declarations echo
        Yahweh&apos;s burning bush name, paired with Jesus&apos; core Scriptural titles.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((item) => (
          <article
            key={item.id}
            className="rounded-3xl vf-card p-5 sm:p-6 flex flex-col justify-between gap-4 border border-[var(--vf-border)] hover:border-[var(--vf-gold)]/60 transition-colors"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-block rounded-full bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/35 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--vf-text)]">
                    {item.kind === "i-am" ? 'John "I AM"' : "Messianic Title"} · {item.referenceLabel}
                  </span>
                  <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)] mt-1.5">
                    {item.title}
                  </h2>
                </div>
              </div>

              <blockquote className="font-scripture-newsreader text-sm italic text-[var(--vf-forest)] border-l-2 border-[var(--vf-gold)] pl-3">
                &ldquo;{item.jesusDeclaration}&rdquo;
              </blockquote>

              <p className="text-xs sm:text-sm text-[var(--vf-text-soft)] leading-relaxed">
                {item.meaning}
              </p>

              <p className="text-xs rounded-xl bg-[var(--vf-surface)]/65 px-3 py-2 text-[var(--vf-muted)]">
                <strong className="text-[var(--vf-text)]">OT Root:</strong> {item.oldTestamentRoot}
              </p>
            </div>

            <StudyPassageFooter
              openKey={`iam:${item.id}`}
              spec={item.passageSpec}
              titlePrefix={item.title}
              expandedMap={expandedMap}
              onToggle={onToggle}
            />
          </article>
        ))}
      </div>
    </section>
  );
}

export function BeatitudesAndLovePanel({ query, expandedMap, onToggle, onReset }) {
  const beatitudes = BEATITUDES_LIST.filter((b) =>
    matchesStudyQuery(query, [b.blessing, b.promise, b.plainMeaning, b.contrast])
  );
  const loveTraits = LOVE_TRAITS_1COR13.filter((l) =>
    matchesStudyQuery(query, [l.trait, l.meaning])
  );

  if (beatitudes.length === 0 && loveTraits.length === 0) {
    return <StudyEmptyState query={query} label="Beatitudes or love traits" onReset={onReset} />;
  }

  return (
    <div className="space-y-10">
      {/* Section A: The 8 Beatitudes */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
              The 8 Beatitudes (Matthew 5:3–12)
            </h2>
            <p className="text-xs text-[var(--vf-muted)] mt-0.5">
              Jesus&apos; upside-down Kingdom blessings on the Mount—pairing grace with Sinai&apos;s Ten Commandments
            </p>
          </div>
          <Link
            href="/read?book=matthew&chapter=5&verse=1"
            className="text-xs font-medium text-[var(--vf-forest)] hover:underline"
          >
            Read Sermon on the Mount →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {beatitudes.map((b) => (
            <article
              key={b.order}
              className="rounded-2xl vf-card p-5 flex flex-col justify-between gap-3 border border-[var(--vf-border)]"
            >
              <div className="space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--vf-forest-soft)] font-serif-display text-xs font-semibold text-[var(--vf-forest)]">
                    {b.order}
                  </span>
                  <h3 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
                    Blessed are the {b.blessing}
                  </h3>
                </div>
                <span className="inline-block rounded-full bg-[var(--vf-gold-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--vf-text)]">
                  Promise: {b.promise}
                </span>
                <p className="text-xs sm:text-sm text-[var(--vf-text-soft)] leading-relaxed">
                  {b.plainMeaning}
                </p>
                <p className="text-[11px] text-[var(--vf-muted)]">{b.contrast}</p>
              </div>

              <StudyPassageFooter
                openKey={`beat:${b.order}`}
                spec={b.passageSpec}
                titlePrefix={`Beatitude #${b.order}`}
                expandedMap={expandedMap}
                onToggle={onToggle}
              />
            </article>
          ))}
        </div>
      </section>

      {/* Section B: 1 Corinthians 13 Agape Love Breakdown */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
              The Architecture of Agapē Love (1 Corinthians 13:4–8)
            </h2>
            <p className="text-xs text-[var(--vf-muted)] mt-0.5">
              Practical everyday portraits of Christian love that never fails
            </p>
          </div>
          <Link
            href="/read?book=1-corinthians&chapter=13&verse=1"
            className="text-xs font-medium text-[var(--vf-forest)] hover:underline"
          >
            Read 1 Corinthians 13 →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {loveTraits.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/55 p-4 space-y-1.5"
            >
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--vf-gold)]">
                1 Corinthians 13:{item.verse}
              </span>
              <h3 className="font-serif-display text-lg font-medium text-[var(--vf-text)]">
                {item.trait}
              </h3>
              <p className="text-xs text-[var(--vf-text-soft)] leading-relaxed">
                {item.meaning}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function SpiritAndArmorPanel({ query, expandedMap, onToggle, onReset }) {
  const fruits = FRUIT_OF_THE_SPIRIT.filter((f) =>
    matchesStudyQuery(query, [f.name, f.greek, f.meaning, f.biblicalExample])
  );
  const armor = ARMOR_OF_GOD.filter((a) =>
    matchesStudyQuery(query, [a.piece, a.otEcho, a.soldierRole, a.spiritualPractice])
  );

  if (fruits.length === 0 && armor.length === 0) {
    return <StudyEmptyState query={query} label="Fruit or Armor entries" onReset={onReset} />;
  }

  return (
    <div className="space-y-10">
      {/* Section A: 9 Fruits of the Spirit */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
              The 9-Fold Fruit of the Spirit (Galatians 5:22–23)
            </h2>
            <p className="text-xs text-[var(--vf-muted)] mt-0.5">
              Singular fruit produced together inside a life walking in step with God&apos;s Spirit
            </p>
          </div>
          <Link
            href="/read?book=galatians&chapter=5&verse=22"
            className="text-xs font-medium text-[var(--vf-forest)] hover:underline"
          >
            Read Galatians 5 →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {fruits.map((f) => (
            <article
              key={f.id}
              className="rounded-2xl vf-card p-5 flex flex-col justify-between gap-3 border border-[var(--vf-border)]"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold text-[var(--vf-gold)]">
                      #{f.order} · {f.greek}
                    </span>
                    <h3 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
                      {f.name}
                    </h3>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-[var(--vf-text-soft)] leading-relaxed">
                  {f.meaning}
                </p>
                <p className="text-xs rounded-xl bg-[var(--vf-forest-soft)] px-3 py-2 text-[var(--vf-forest)] leading-relaxed">
                  <strong>Living Example:</strong> {f.biblicalExample}
                </p>
                <CharacterChipsRow characterIds={f.characterId ? [f.characterId] : []} />
              </div>

              <StudyPassageFooter
                openKey={`fruit:${f.id}`}
                spec={f.passageSpec}
                titlePrefix={f.name}
                expandedMap={expandedMap}
                onToggle={onToggle}
              />
            </article>
          ))}
        </div>
      </section>

      {/* Section B: Full Armor of God */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
              The Full Armor of God (Ephesians 6:10–18)
            </h2>
            <p className="text-xs text-[var(--vf-muted)] mt-0.5">
              Every piece echoes Isaiah&apos;s prophecies of Yahweh Himself armoring salvation
            </p>
          </div>
          <Link
            href="/read?book=ephesians&chapter=6&verse=10"
            className="text-xs font-medium text-[var(--vf-forest)] hover:underline"
          >
            Read Ephesians 6 →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {armor.map((a) => (
            <article
              key={a.id}
              className="rounded-2xl vf-card p-5 flex flex-col justify-between gap-3 border border-[var(--vf-border)]"
            >
              <div className="space-y-2.5">
                <div>
                  <span className="inline-block rounded-full bg-[var(--vf-gold-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--vf-text)]">
                    Piece {a.order} · {a.reference}
                  </span>
                  <h3 className="font-serif-display text-xl font-medium text-[var(--vf-text)] mt-1">
                    {a.piece}
                  </h3>
                </div>
                <p className="text-xs text-[var(--vf-muted)]">
                  <strong className="text-[var(--vf-text)]">Function:</strong> {a.soldierRole}
                </p>
                <p className="text-xs sm:text-sm text-[var(--vf-text-soft)] leading-relaxed">
                  <strong>Practice:</strong> {a.spiritualPractice}
                </p>
                <p className="text-[11px] rounded-xl bg-[var(--vf-surface)]/65 px-3 py-1.5 text-[var(--vf-forest)]">
                  <strong>OT Echo:</strong> {a.otEcho}
                </p>
              </div>

              <StudyPassageFooter
                openKey={`armor:${a.id}`}
                spec={a.passageSpec}
                titlePrefix={a.piece}
                expandedMap={expandedMap}
                onToggle={onToggle}
              />
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
