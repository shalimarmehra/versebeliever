"use client";

import Link from "next/link";
import { BookOpen } from "lucide-react";
import {
  BIBLICAL_BENEDICTIONS_AND_HYMNS,
  BIBLICAL_NUMBERS_AND_SYMBOLS,
  CREATION_SEVEN_DAYS,
  GREAT_BIBLE_PRAYERS,
  ISRAEL_FEASTS,
  KINGS_TIMELINE,
  LORDS_PRAYER_PHRASES,
  PROVERBS_DAILY_WISDOM,
  PSALMS_BY_SEASON,
  SACRED_PLACES,
  TABERNACLE_STATIONS,
  TWELVE_TRIBES_OF_ISRAEL,
} from "@/data/bibleWorshipAndHistory";
import { CharacterChipsRow, StudyEmptyState, StudyPassageFooter } from "@/components/study/StudyCardPrimitives";
import { matchesStudyQuery } from "@/lib/bible/studySearch";

export function GreatPrayersPanel({ query, expandedMap, onToggle, onReset }) {
  const lpItems = LORDS_PRAYER_PHRASES.filter((p) =>
    matchesStudyQuery(query, [p.phrase, p.focus, p.meaning])
  );
  const prayers = GREAT_BIBLE_PRAYERS.filter((g) =>
    matchesStudyQuery(query, [g.title, g.person, g.theme, g.highlight])
  );
  const hymns = BIBLICAL_BENEDICTIONS_AND_HYMNS.filter((b) =>
    matchesStudyQuery(query, [b.title, b.tag, b.summary])
  );

  if (lpItems.length === 0 && prayers.length === 0 && hymns.length === 0) {
    return <StudyEmptyState query={query} label="prayers or hymns" onReset={onReset} />;
  }

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
              The Lord&apos;s Prayer Breakdown (Matthew 6:9–13)
            </h2>
            <p className="text-xs text-[var(--vf-muted)] mt-0.5">
              Jesus&apos; pattern prayer moving from Fatherhood &amp; holiness down to daily bread and forgiveness
            </p>
          </div>
          <Link
            href="/prayers"
            className="text-xs font-medium text-[var(--vf-forest)] hover:underline"
          >
            Open Personal Prayer Journal →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {lpItems.map((lp) => (
            <div
              key={lp.order}
              className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/55 p-4 space-y-1.5"
            >
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--vf-gold)]">
                Phrase {lp.order} · {lp.focus}
              </span>
              <blockquote className="font-scripture-newsreader text-base font-medium text-[var(--vf-text)]">
                &ldquo;{lp.phrase}&rdquo;
              </blockquote>
              <p className="text-xs text-[var(--vf-text-soft)] leading-relaxed">{lp.meaning}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
          Great Prayers Across Scripture
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {prayers.map((gp) => (
            <article
              key={gp.id}
              className="rounded-2xl vf-card p-5 flex flex-col justify-between gap-3 border border-[var(--vf-border)]"
            >
              <div className="space-y-2.5">
                <div>
                  <span className="inline-block rounded-full bg-[var(--vf-gold-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--vf-text)]">
                    {gp.theme} · {gp.person}
                  </span>
                  <h3 className="font-serif-display text-xl font-medium text-[var(--vf-text)] mt-1">
                    {gp.title}
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-[var(--vf-text-soft)] leading-relaxed">
                  {gp.highlight}
                </p>
                <CharacterChipsRow characterIds={gp.characterId ? [gp.characterId] : []} />
              </div>

              <StudyPassageFooter
                openKey={`prayer:${gp.id}`}
                spec={gp.passageSpec}
                titlePrefix={gp.title}
                expandedMap={expandedMap}
                onToggle={onToggle}
              />
            </article>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
            Biblical Benedictions, Doxologies &amp; Early Church Hymns
          </h2>
          <p className="text-xs text-[var(--vf-muted)] mt-0.5">
            Ancient blessings and Christ-centered praise songs preserved verbatim in Scripture
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {hymns.map((b) => (
            <article
              key={b.id}
              className="rounded-2xl vf-card p-5 flex flex-col justify-between gap-3 border border-[var(--vf-border)]"
            >
              <div className="space-y-2">
                <span className="inline-block rounded-full bg-[var(--vf-gold-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--vf-text)]">
                  {b.tag}
                </span>
                <h3 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
                  {b.title}
                </h3>
                <p className="text-xs sm:text-sm text-[var(--vf-text-soft)] leading-relaxed">
                  {b.summary}
                </p>
              </div>
              <StudyPassageFooter
                openKey={`ben:${b.id}`}
                spec={b.passageSpec}
                titlePrefix={b.title}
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

export function PsalmsBySeasonPanel({ query, expandedMap, onToggle, onReset }) {
  const seasons = PSALMS_BY_SEASON.filter((s) =>
    matchesStudyQuery(query, [s.season, s.subtitle, ...s.examples.map((e) => e.label)])
  );
  const proverbs = PROVERBS_DAILY_WISDOM.filter((p) =>
    matchesStudyQuery(query, [p.topic, p.theme, p.summary])
  );

  if (seasons.length === 0 && proverbs.length === 0) {
    return <StudyEmptyState query={query} label="psalms or proverbs" onReset={onReset} />;
  }

  return (
    <section className="space-y-4">
      <p className="text-xs sm:text-sm text-[var(--vf-muted)]">
        Find the right Psalm for every season of heart—praise, grief, shelter, confession, and Scripture wisdom.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {seasons.map((s) => (
          <article
            key={s.id}
            className="rounded-3xl vf-card p-5 sm:p-6 flex flex-col justify-between gap-4 border border-[var(--vf-border)]"
          >
            <div className="space-y-3">
              <div>
                <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
                  {s.season}
                </h2>
                <p className="text-xs text-[var(--vf-muted)] mt-0.5">{s.subtitle}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {s.examples.map((ex) => (
                  <Link
                    key={ex.label}
                    href={`/read?book=psalms&chapter=${ex.chapter}&verse=${ex.verse}`}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)]/80 px-3 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                  >
                    <BookOpen className="h-3 w-3 text-[var(--vf-forest)]" />
                    <span>{ex.label}</span>
                  </Link>
                ))}
              </div>
            </div>

            {s.examples[0] && (
              <StudyPassageFooter
                openKey={`psalm:${s.id}`}
                spec={s.examples[0]}
                titlePrefix={s.season}
                expandedMap={expandedMap}
                onToggle={onToggle}
              />
            )}
          </article>
        ))}
      </div>

      {/* Everyday Wisdom in Proverbs */}
      <div className="pt-6 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
              Wisdom Themes in Proverbs
            </h2>
            <p className="text-xs text-[var(--vf-muted)] mt-0.5">
              Crisp everyday anchors on speech, friendship, generosity, and guarding the heart
            </p>
          </div>
          <Link
            href="/read?book=proverbs&chapter=1&verse=1"
            className="text-xs font-medium text-[var(--vf-forest)] hover:underline"
          >
            Read Proverbs →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {proverbs.map((p) => (
            <article
              key={p.id}
              className="rounded-2xl vf-card p-5 flex flex-col justify-between gap-3 border border-[var(--vf-border)]"
            >
              <div className="space-y-2">
                <span className="inline-block rounded-full bg-[var(--vf-gold-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--vf-text)]">
                  {p.theme}
                </span>
                <h3 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
                  {p.topic}
                </h3>
                <p className="text-xs sm:text-sm text-[var(--vf-text-soft)] leading-relaxed">
                  {p.summary}
                </p>
              </div>
              <StudyPassageFooter
                openKey={`prov:${p.id}`}
                spec={p.passageSpec}
                titlePrefix={p.topic}
                expandedMap={expandedMap}
                onToggle={onToggle}
              />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FeastsAndTabernaclePanel({ query, expandedMap, onToggle, onReset }) {
  const feasts = ISRAEL_FEASTS.filter((f) =>
    matchesStudyQuery(query, [f.name, f.timing, f.otMeaning, f.christFulfillment])
  );
  const stations = TABERNACLE_STATIONS.filter((st) =>
    matchesStudyQuery(query, [st.station, st.location, st.design, st.christConnection])
  );

  if (feasts.length === 0 && stations.length === 0) {
    return <StudyEmptyState query={query} label="feasts or tabernacle stations" onReset={onReset} />;
  }

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <div>
          <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
            The 7 Appointed Feasts of Israel (Leviticus 23)
          </h2>
          <p className="text-xs text-[var(--vf-muted)] mt-0.5">
            Israel&apos;s sacred calendar rehearsals fulfilled across Jesus&apos; death, resurrection, Spirit outpouring &amp; return
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {feasts.map((f) => (
            <article
              key={f.order}
              className="rounded-2xl vf-card p-5 flex flex-col justify-between gap-3 border border-[var(--vf-border)]"
            >
              <div className="space-y-2.5">
                <div>
                  <span className="inline-block rounded-full bg-[var(--vf-gold-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--vf-text)]">
                    Feast {f.order} · {f.timing}
                  </span>
                  <h3 className="font-serif-display text-xl font-medium text-[var(--vf-text)] mt-1">
                    {f.name}
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-[var(--vf-text-soft)] leading-relaxed">
                  <strong>OT Meaning:</strong> {f.otMeaning}
                </p>
                <p className="text-xs rounded-xl bg-[var(--vf-forest-soft)] px-3 py-2 text-[var(--vf-forest)] leading-relaxed">
                  <strong>Christ Fulfillment:</strong> {f.christFulfillment}
                </p>
              </div>

              <StudyPassageFooter
                openKey={`feast:${f.order}`}
                spec={f.passageSpec}
                secondarySpec={f.ntSpec}
                titlePrefix={f.name}
                expandedMap={expandedMap}
                onToggle={onToggle}
              />
            </article>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
              Tabernacle Walkthrough: Gate to Mercy Seat (Exodus 25–40)
            </h2>
            <p className="text-xs text-[var(--vf-muted)] mt-0.5">
              Walking inward from outer Bronze Altar to the torn veil in Christ
            </p>
          </div>
          <Link
            href="/read?book=hebrews&chapter=9&verse=1"
            className="text-xs font-medium text-[var(--vf-forest)] hover:underline"
          >
            Read Hebrews 9 Explanation →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {stations.map((st) => (
            <article
              key={st.order}
              className="rounded-2xl vf-card p-5 flex flex-col justify-between gap-3 border border-[var(--vf-border)]"
            >
              <div className="space-y-2.5">
                <div>
                  <span className="text-[11px] font-semibold text-[var(--vf-gold)]">
                    Stop {st.order} · {st.location}
                  </span>
                  <h3 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
                    {st.station}
                  </h3>
                </div>
                <p className="text-xs text-[var(--vf-muted)]">{st.design}</p>
                <p className="text-xs sm:text-sm rounded-xl bg-[var(--vf-forest-soft)] px-3 py-2 text-[var(--vf-forest)] leading-relaxed">
                  <strong>Christ Connection:</strong> {st.christConnection}
                </p>
              </div>

              <StudyPassageFooter
                openKey={`tab:${st.order}`}
                spec={st.passageSpec}
                titlePrefix={st.station}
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

export function TribesAndKingsPanel({ query, expandedMap, onToggle, onReset }) {
  const tribes = TWELVE_TRIBES_OF_ISRAEL.filter((t) =>
    matchesStudyQuery(query, [t.tribe, t.mother, t.meaning, t.note])
  );
  const kings = KINGS_TIMELINE.filter((k) =>
    matchesStudyQuery(query, [k.monarch, k.realm, k.evaluation, k.prophet, k.summary])
  );

  if (tribes.length === 0 && kings.length === 0) {
    return <StudyEmptyState query={query} label="tribes or kings" onReset={onReset} />;
  }

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <div>
          <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
            The 12 Tribes of Israel (Genesis 49 &amp; Deuteronomy 33)
          </h2>
          <p className="text-xs text-[var(--vf-muted)] mt-0.5">
            Origin, literal Hebrew name meaning, and notable biblical figures emerging from each tribe
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tribes.map((t) => (
            <article
              key={t.order}
              className="rounded-2xl vf-card p-5 flex flex-col justify-between gap-3 border border-[var(--vf-border)]"
            >
              <div className="space-y-2.5">
                <div>
                  <span className="text-[11px] font-semibold text-[var(--vf-gold)]">
                    Tribe #{t.order} · Mother: {t.mother}
                  </span>
                  <h3 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
                    {t.tribe}
                  </h3>
                  <span className="inline-block rounded-full bg-[var(--vf-gold-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--vf-text)] mt-0.5">
                    Meaning: &ldquo;{t.meaning}&rdquo;
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[var(--vf-text-soft)] leading-relaxed">
                  {t.note}
                </p>
                <CharacterChipsRow characterIds={t.characterIds} />
              </div>

              <StudyPassageFooter
                openKey={`tribe:${t.order}`}
                spec={t.passageSpec}
                titlePrefix={`Tribe of ${t.tribe}`}
                expandedMap={expandedMap}
                onToggle={onToggle}
              />
            </article>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
            Monarchy &amp; Prophets Timeline (Saul → Josiah)
          </h2>
          <p className="text-xs text-[var(--vf-muted)] mt-0.5">
            Track United Israel alongside Divided Northern Israel &amp; Southern Judah kings and contemporary prophets
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {kings.map((k) => (
            <article
              key={k.id}
              className="rounded-2xl vf-card p-5 flex flex-col justify-between gap-3 border border-[var(--vf-border)]"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-[var(--vf-gold-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--vf-text)]">
                    {k.realm} · {k.evaluation}
                  </span>
                  <span className="text-xs font-medium text-[var(--vf-forest)]">
                    Prophets: {k.prophet}
                  </span>
                </div>
                <h3 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
                  {k.monarch}
                </h3>
                <p className="text-xs sm:text-sm text-[var(--vf-text-soft)] leading-relaxed">
                  {k.summary}
                </p>
                <CharacterChipsRow characterIds={k.characterId ? [k.characterId] : []} />
              </div>

              <StudyPassageFooter
                openKey={`king:${k.id}`}
                spec={k.passageSpec}
                titlePrefix={`King ${k.monarch}`}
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

export function PlacesSymbolsCreationPanel({ query, expandedMap, onToggle, onReset }) {
  const places = SACRED_PLACES.filter((pl) =>
    matchesStudyQuery(query, [pl.place, pl.region, pl.significance])
  );
  const symbols = BIBLICAL_NUMBERS_AND_SYMBOLS.filter((s) =>
    matchesStudyQuery(query, [s.symbol, s.category, s.meaning])
  );
  const days = CREATION_SEVEN_DAYS.filter((d) =>
    matchesStudyQuery(query, [`day ${d.day}`, d.pairing, d.work])
  );

  if (places.length === 0 && symbols.length === 0 && days.length === 0) {
    return <StudyEmptyState query={query} label="places, symbols, or creation days" onReset={onReset} />;
  }

  return (
    <div className="space-y-10">
      {/* Sacred Geography */}
      <section className="space-y-4">
        <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
          Sacred Places of the Bible
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {places.map((pl) => (
            <article
              key={pl.id}
              className="rounded-2xl vf-card p-5 flex flex-col justify-between gap-3 border border-[var(--vf-border)]"
            >
              <div className="space-y-2">
                <span className="text-[11px] font-semibold text-[var(--vf-gold)]">{pl.region}</span>
                <h3 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
                  {pl.place}
                </h3>
                <p className="text-xs sm:text-sm text-[var(--vf-text-soft)] leading-relaxed">
                  {pl.significance}
                </p>
              </div>
              <StudyPassageFooter
                openKey={`place:${pl.id}`}
                spec={pl.passageSpec}
                titlePrefix={pl.place}
                expandedMap={expandedMap}
                onToggle={onToggle}
              />
            </article>
          ))}
        </div>
      </section>

      {/* Biblical Numbers & Symbols */}
      <section className="space-y-4">
        <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
          Biblical Numbers &amp; Core Symbols
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {symbols.map((sym) => (
            <article
              key={sym.id}
              className="rounded-2xl vf-card p-5 flex flex-col justify-between gap-3 border border-[var(--vf-border)]"
            >
              <div className="space-y-2">
                <span className="inline-block rounded-full bg-[var(--vf-gold-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--vf-text)]">
                  {sym.category}
                </span>
                <h3 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
                  {sym.symbol}
                </h3>
                <p className="text-xs sm:text-sm text-[var(--vf-text-soft)] leading-relaxed">
                  {sym.meaning}
                </p>
              </div>
              <StudyPassageFooter
                openKey={`sym:${sym.id}`}
                spec={sym.passageSpec}
                titlePrefix={sym.symbol}
                expandedMap={expandedMap}
                onToggle={onToggle}
              />
            </article>
          ))}
        </div>
      </section>

      {/* 7 Days of Creation Architecture */}
      <section className="space-y-4">
        <div>
          <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
            Creation 7 Days Architecture (Genesis 1:1–2:3)
          </h2>
          <p className="text-xs text-[var(--vf-muted)] mt-0.5">
            Days 1–3 form realms; Days 4–6 fill each realm symmetrically; Day 7 crowns creation in Sabbath rest
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {days.map((d) => (
            <article
              key={d.day}
              className="rounded-2xl vf-card p-4 flex flex-col justify-between gap-3 border border-[var(--vf-border)]"
            >
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--vf-gold)]">
                  Day {d.day}
                </span>
                <h3 className="font-serif-display text-lg font-medium text-[var(--vf-text)]">
                  {d.pairing}
                </h3>
                <p className="text-xs text-[var(--vf-text-soft)] leading-relaxed">{d.work}</p>
              </div>
              <StudyPassageFooter
                openKey={`day:${d.day}`}
                spec={d.passageSpec}
                titlePrefix={`Creation Day ${d.day}`}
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
