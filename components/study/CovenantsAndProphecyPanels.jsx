"use client";

import Link from "next/link";
import { Play } from "lucide-react";
import {
  BIBLICAL_COVENANTS,
  HEBREWS_HALL_OF_FAITH,
  MESSIANIC_PROPHECIES,
  SEVEN_LETTERS_REVELATION,
} from "@/data/bibleCovenantsAndProphecy";
import { CharacterChipsRow, StudyPassageFooter } from "@/components/study/StudyCardPrimitives";

function matches(query, fields) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return true;
  return fields.join(" ").toLowerCase().includes(q);
}

export function CovenantsAndFaithPanel({ query, expandedMap, onToggle }) {
  const covenants = BIBLICAL_COVENANTS.filter((c) =>
    matches(query, [c.name, c.mediator, c.sign, c.keyPromise, c.christFulfillment])
  );
  const hall = HEBREWS_HALL_OF_FAITH.filter((h) =>
    matches(query, [h.witness, h.hebrewsRef, h.otRef, h.faithAct])
  );

  return (
    <div className="space-y-10">
      {/* 6 Covenants */}
      <section className="space-y-4">
        <div>
          <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
            The 6 Great Covenants of the Bible
          </h2>
          <p className="text-xs text-[var(--vf-muted)] mt-0.5">
            God&apos;s unifying promise spine connecting Eden to Bethlehem, Calvary, and the New Creation
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {covenants.map((cov) => (
            <article
              key={cov.id}
              className="rounded-3xl vf-card p-5 sm:p-6 flex flex-col justify-between gap-4 border border-[var(--vf-border)]"
            >
              <div className="space-y-3">
                <div>
                  <span className="inline-block rounded-full bg-[var(--vf-gold-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--vf-text)]">
                    Covenant #{cov.order} · Sign: {cov.sign}
                  </span>
                  <h3 className="font-serif-display text-2xl font-medium text-[var(--vf-text)] mt-1">
                    {cov.name}
                  </h3>
                  <p className="text-xs text-[var(--vf-muted)]">Mediator: {cov.mediator}</p>
                </div>

                <p className="text-xs sm:text-sm text-[var(--vf-text-soft)] leading-relaxed">
                  <strong>Promise:</strong> {cov.keyPromise}
                </p>

                <p className="text-xs rounded-xl bg-[var(--vf-forest-soft)] px-3 py-2 text-[var(--vf-forest)] leading-relaxed">
                  <strong>Fulfillment in Christ:</strong> {cov.christFulfillment}
                </p>
              </div>

              <StudyPassageFooter
                openKey={`cov:${cov.id}`}
                spec={cov.passageSpec}
                secondarySpec={cov.ntFulfillmentSpec}
                titlePrefix={cov.name}
                expandedMap={expandedMap}
                onToggle={onToggle}
              />
            </article>
          ))}
        </div>
      </section>

      {/* Hebrews 11 Hall of Faith */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
              Hebrews 11 &ldquo;Hall of Faith&rdquo; Walkthrough
            </h2>
            <p className="text-xs text-[var(--vf-muted)] mt-0.5">
              Old Testament believers running by forward-looking trust before Jesus arrived
            </p>
          </div>
          <Link
            href="/read?book=hebrews&chapter=11&verse=1"
            className="text-xs font-medium text-[var(--vf-forest)] hover:underline"
          >
            Read Hebrews 11 →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {hall.map((h) => (
            <article
              key={h.order}
              className="rounded-2xl vf-card p-5 flex flex-col justify-between gap-3 border border-[var(--vf-border)]"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold text-[var(--vf-gold)]">
                      {h.hebrewsRef} · OT Story: {h.otRef}
                    </span>
                    <h3 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
                      {h.witness}
                    </h3>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-[var(--vf-text-soft)] leading-relaxed">
                  {h.faithAct}
                </p>
                <CharacterChipsRow characterIds={h.characterId ? [h.characterId] : []} />
              </div>

              <StudyPassageFooter
                openKey={`heb11:${h.order}`}
                spec={h.passageSpec}
                titlePrefix={`Faith of ${h.witness}`}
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

export function PropheciesPanel({ query, expandedMap, onToggle }) {
  const items = MESSIANIC_PROPHECIES.filter((p) =>
    matches(query, [p.title, p.otRefLabel, p.ntRefLabel, p.theme, p.summary])
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs sm:text-sm text-[var(--vf-muted)]">
          Compare Old Testament prophecies spoken centuries earlier side-by-side with their New Testament fulfillments.
        </p>
        <Link
          href="/reels?channel=prophecy"
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-3.5 py-1.5 text-xs font-medium hover:opacity-95"
        >
          <Play className="h-3.5 w-3.5" fill="currentColor" />
          <span>Watch Prophecy Reels</span>
        </Link>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((p) => (
          <article
            key={p.id}
            className="rounded-3xl vf-card p-5 sm:p-6 flex flex-col justify-between gap-4 border border-[var(--vf-border)]"
          >
            <div className="space-y-3">
              <div>
                <span className="inline-block rounded-full bg-[var(--vf-gold-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--vf-text)]">
                  {p.theme} · {p.otRefLabel} → {p.ntRefLabel}
                </span>
                <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)] mt-1">
                  {p.title}
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-[var(--vf-text-soft)] leading-relaxed">
                {p.summary}
              </p>
            </div>

            <StudyPassageFooter
              openKey={`prop:${p.id}`}
              spec={p.otSpec}
              secondarySpec={p.ntSpec}
              titlePrefix={p.title}
              expandedMap={expandedMap}
              onToggle={onToggle}
            />
          </article>
        ))}
      </div>
    </section>
  );
}

export function SevenChurchesPanel({ query, expandedMap, onToggle }) {
  const items = SEVEN_LETTERS_REVELATION.filter((s) =>
    matches(query, [s.city, s.title, s.christSelfTitle, s.commendation, s.correction, s.promise])
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <p className="text-xs sm:text-sm text-[var(--vf-muted)]">
          Jesus&apos; seven personal diagnostic letters in Revelation 2–3 to churches across Roman Asia Minor.
        </p>
        <Link
          href="/read?book=revelation&chapter=2&verse=1"
          className="text-xs font-medium text-[var(--vf-forest)] hover:underline"
        >
          Read Revelation 2 →
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((c) => (
          <article
            key={c.city}
            className="rounded-3xl vf-card p-5 sm:p-6 flex flex-col justify-between gap-4 border border-[var(--vf-border)]"
          >
            <div className="space-y-2.5">
              <div>
                <span className="inline-block rounded-full bg-[var(--vf-gold-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--vf-text)]">
                  Letter #{c.order} · {c.city}
                </span>
                <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)] mt-1">
                  {c.city} — {c.title}
                </h2>
                <p className="text-xs text-[var(--vf-muted)]">
                  Christ Speaks As: <strong>{c.christSelfTitle}</strong>
                </p>
              </div>

              <div className="space-y-1.5 text-xs">
                <p className="rounded-xl bg-[var(--vf-forest-soft)] px-3 py-2 text-[var(--vf-forest)]">
                  <strong>Commended:</strong> {c.commendation}
                </p>
                <p className="rounded-xl bg-[var(--vf-surface)]/75 px-3 py-2 text-[var(--vf-text-soft)]">
                  <strong>Call / Warning:</strong> {c.correction}
                </p>
                <p className="rounded-xl bg-[var(--vf-gold-soft)]/50 border-l-2 border-[var(--vf-gold)] px-3 py-2 text-[var(--vf-text)]">
                  <strong>Overcomer Promise:</strong> {c.promise}
                </p>
              </div>
            </div>

            <StudyPassageFooter
              openKey={`rev:${c.city}`}
              spec={c.passageSpec}
              titlePrefix={`Church in ${c.city}`}
              expandedMap={expandedMap}
              onToggle={onToggle}
            />
          </article>
        ))}
      </div>
    </section>
  );
}
