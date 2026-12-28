import { BIBLE_BOOKS } from "@/data/bibleBooks";
import { BIBLE_BOOK_GUIDE_MAP } from "@/data/bibleBooksGuide";
import { getHindiBookName } from "@/data/hindiBookNames";
import { NAMES_OF_GOD, TEN_COMMANDMENTS } from "@/data/discoverCollections";
import { PARABLES_OF_JESUS, MIRACLES_OF_SCRIPTURE } from "@/data/parablesAndMiracles";
import {
  ARMOR_OF_GOD,
  BEATITUDES_LIST,
  FRUIT_OF_THE_SPIRIT,
  JESUS_I_AM_AND_TITLES,
  LOVE_TRAITS_1COR13,
} from "@/data/bibleTheology";
import {
  BIBLICAL_COVENANTS,
  HEBREWS_HALL_OF_FAITH,
  MESSIANIC_PROPHECIES,
  SEVEN_LETTERS_REVELATION,
} from "@/data/bibleCovenantsAndProphecy";
import {
  JESUS_EXALTED_PASSAGES,
  JOHNS_SEVEN_SIGNS,
  RESURRECTION_APPEARANCES,
  SEVEN_WORDS_FROM_CROSS,
} from "@/data/jesusGloryData";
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
import {
  expandHinglishQuery,
  findMatchingBooksMultiLang,
} from "@/lib/bible/hinglishSearch";

function getSearchCandidates(rawQuery) {
  const q = String(rawQuery || "").trim().toLowerCase();
  if (!q) return [];
  const candidates = new Set([q]);
  const { isHinglishDetected, allHighlightTerms } = expandHinglishQuery(q);
  if (isHinglishDetected && Array.isArray(allHighlightTerms)) {
    for (const term of allHighlightTerms) {
      const clean = String(term || "").trim().toLowerCase();
      if (clean.length >= 2) candidates.add(clean);
    }
  }
  return Array.from(candidates);
}

/**
 * Matches plain English/Hindi text as well as Romanized Hinglish concepts (e.g., "shanti" -> "peace").
 */
export function matchesStudyQuery(query, fields) {
  const q = String(query || "").trim();
  if (!q) return true;
  const hay = (fields || []).filter(Boolean).join(" ").toLowerCase();
  if (!hay) return false;
  const candidates = getSearchCandidates(q);
  return candidates.some((c) => hay.includes(c));
}

export function filterStudyBooks(query, { testament = "all", category = "All Categories" } = {}) {
  const q = String(query || "").trim();
  const multiLangBookIds = q ? new Set(findMatchingBooksMultiLang(q, 66).map((b) => b.id)) : null;

  return BIBLE_BOOKS.map((book) => ({
    ...book,
    hindi: getHindiBookName(book.id),
    guide: BIBLE_BOOK_GUIDE_MAP[book.id],
  })).filter((entry) => {
    if (testament !== "all" && entry.testament !== testament) return false;
    if (category !== "All Categories" && entry.category !== category) return false;
    if (!q) return true;
    if (multiLangBookIds?.has(entry.id)) return true;

    const g = entry.guide;
    return matchesStudyQuery(q, [
      entry.name,
      entry.shortName,
      entry.hindi?.name,
      entry.hindi?.shortName,
      entry.category,
      `book ${entry.order}`,
      g?.author,
      g?.eraSetting,
      g?.oneLineTheme,
      g?.christConnection,
      ...(g?.threePartOutline || []),
    ]);
  });
}

const STUDY_TAB_SEARCH_CATALOG = [
  {
    tabId: "books",
    pillarId: "narratives",
    label: "66 Books",
    countFn: (q) => filterStudyBooks(q).length,
  },
  {
    tabId: "parables",
    pillarId: "narratives",
    label: "Parables",
    countFn: (q) =>
      PARABLES_OF_JESUS.filter((p) =>
        matchesStudyQuery(q, [p.title, p.themeLabel, p.surfaceStory, p.surprisingTwist, p.coreLesson])
      ).length,
  },
  {
    tabId: "miracles",
    pillarId: "narratives",
    label: "Miracles",
    countFn: (q) =>
      MIRACLES_OF_SCRIPTURE.filter((m) =>
        matchesStudyQuery(q, [m.title, m.categoryLabel, m.whoExperienced, m.summary, m.spiritualMeaning])
      ).length,
  },
  {
    tabId: "i-am",
    pillarId: "christ-life",
    label: 'Jesus "I AM"',
    countFn: (q) =>
      JESUS_I_AM_AND_TITLES.filter((x) =>
        matchesStudyQuery(q, [x.title, x.referenceLabel, x.oldTestamentRoot, x.meaning, x.jesusDeclaration])
      ).length,
  },
  {
    tabId: "exalt-jesus",
    pillarId: "christ-life",
    label: "Exalted Jesus",
    countFn: (q) =>
      JESUS_EXALTED_PASSAGES.filter((x) =>
        matchesStudyQuery(q, [x.title, x.jesusTitle, x.category, x.meaning])
      ).length +
      SEVEN_WORDS_FROM_CROSS.filter((x) =>
        matchesStudyQuery(q, [x.word, x.theme, x.summary])
      ).length +
      RESURRECTION_APPEARANCES.filter((x) =>
        matchesStudyQuery(q, [x.title, x.summary])
      ).length,
  },
  {
    tabId: "seven-signs",
    pillarId: "christ-life",
    label: "John's 7 Signs",
    countFn: (q) =>
      JOHNS_SEVEN_SIGNS.filter((item) =>
        matchesStudyQuery(q, [
          item.signTitle,
          item.signRefLabel,
          item.iAmTitle,
          item.iAmRefLabel,
          item.worshipReflection,
        ])
      ).length,
  },
  {
    tabId: "beatitudes",
    pillarId: "christ-life",
    label: "Beatitudes & Love",
    countFn: (q) =>
      BEATITUDES_LIST.filter((b) =>
        matchesStudyQuery(q, [b.blessing, b.promise, b.plainMeaning, b.contrast])
      ).length +
      LOVE_TRAITS_1COR13.filter((l) => matchesStudyQuery(q, [l.trait, l.meaning])).length,
  },
  {
    tabId: "spirit-armor",
    pillarId: "christ-life",
    label: "Fruit & Armor",
    countFn: (q) =>
      FRUIT_OF_THE_SPIRIT.filter((f) =>
        matchesStudyQuery(q, [f.name, f.greek, f.meaning, f.biblicalExample])
      ).length +
      ARMOR_OF_GOD.filter((a) =>
        matchesStudyQuery(q, [a.piece, a.otEcho, a.soldierRole, a.spiritualPractice])
      ).length,
  },
  {
    tabId: "covenants",
    pillarId: "covenants-prophecy",
    label: "Covenants & Heb 11",
    countFn: (q) =>
      BIBLICAL_COVENANTS.filter((c) =>
        matchesStudyQuery(q, [c.name, c.mediator, c.sign, c.keyPromise, c.christFulfillment])
      ).length +
      HEBREWS_HALL_OF_FAITH.filter((h) =>
        matchesStudyQuery(q, [h.witness, h.hebrewsRef, h.otRef, h.faithAct])
      ).length,
  },
  {
    tabId: "prophecies",
    pillarId: "covenants-prophecy",
    label: "Prophecies",
    countFn: (q) =>
      MESSIANIC_PROPHECIES.filter((p) =>
        matchesStudyQuery(q, [p.title, p.otRefLabel, p.ntRefLabel, p.theme, p.summary])
      ).length,
  },
  {
    tabId: "churches",
    pillarId: "covenants-prophecy",
    label: "7 Churches",
    countFn: (q) =>
      SEVEN_LETTERS_REVELATION.filter((s) =>
        matchesStudyQuery(q, [s.city, s.title, s.christSelfTitle, s.commendation, s.correction, s.promise])
      ).length,
  },
  {
    tabId: "prayers",
    pillarId: "worship",
    label: "Prayers & Hymns",
    countFn: (q) =>
      LORDS_PRAYER_PHRASES.filter((p) => matchesStudyQuery(q, [p.phrase, p.focus, p.meaning])).length +
      GREAT_BIBLE_PRAYERS.filter((g) => matchesStudyQuery(q, [g.title, g.person, g.theme, g.highlight])).length +
      BIBLICAL_BENEDICTIONS_AND_HYMNS.filter((b) => matchesStudyQuery(q, [b.title, b.tag, b.summary])).length,
  },
  {
    tabId: "psalms",
    pillarId: "worship",
    label: "Psalms & Proverbs",
    countFn: (q) =>
      PSALMS_BY_SEASON.filter((s) =>
        matchesStudyQuery(q, [s.season, s.subtitle, ...s.examples.map((e) => e.label)])
      ).length +
      PROVERBS_DAILY_WISDOM.filter((p) => matchesStudyQuery(q, [p.topic, p.theme, p.summary])).length,
  },
  {
    tabId: "feasts",
    pillarId: "worship",
    label: "Feasts & Tabernacle",
    countFn: (q) =>
      ISRAEL_FEASTS.filter((f) =>
        matchesStudyQuery(q, [f.name, f.timing, f.otMeaning, f.christFulfillment])
      ).length +
      TABERNACLE_STATIONS.filter((st) =>
        matchesStudyQuery(q, [st.station, st.location, st.design, st.christConnection])
      ).length,
  },
  {
    tabId: "tribes-kings",
    pillarId: "context",
    label: "Tribes & Kings",
    countFn: (q) =>
      TWELVE_TRIBES_OF_ISRAEL.filter((t) =>
        matchesStudyQuery(q, [t.tribe, t.mother, t.meaning, t.note])
      ).length +
      KINGS_TIMELINE.filter((k) =>
        matchesStudyQuery(q, [k.monarch, k.realm, k.evaluation, k.prophet, k.summary])
      ).length,
  },
  {
    tabId: "places",
    pillarId: "context",
    label: "Places & Symbols",
    countFn: (q) =>
      SACRED_PLACES.filter((pl) => matchesStudyQuery(q, [pl.place, pl.region, pl.significance])).length +
      BIBLICAL_NUMBERS_AND_SYMBOLS.filter((s) => matchesStudyQuery(q, [s.symbol, s.category, s.meaning])).length +
      CREATION_SEVEN_DAYS.filter((d) => matchesStudyQuery(q, [`day ${d.day}`, d.pairing, d.work])).length,
  },
];

/**
 * Counts matching study items across every Study Library guide so users can jump between tabs seamlessly.
 */
export function findStudyGuideMatches(query) {
  const clean = String(query || "").trim();
  if (clean.length < 2) return [];

  return STUDY_TAB_SEARCH_CATALOG.map((entry) => ({
    tabId: entry.tabId,
    pillarId: entry.pillarId,
    label: entry.label,
    count: entry.countFn(clean),
  })).filter((item) => item.count > 0);
}

/**
 * Searches individual entries across Names of the LORD, Ten Commandments, and all Study Library
 * collections so global Cmd/Ctrl+K search can jump straight to study cards and their anchor verses.
 */
export function searchStudyEntries(query, limit = 8) {
  const clean = String(query || "").trim();
  if (clean.length < 2) return [];
  const lowerClean = clean.toLowerCase();
  const queryWords = lowerClean.split(/\s+/).filter((w) => w.length >= 2);

  const candidates = [];
  const pushIfMatch = (fields, buildResult) => {
    if (!matchesStudyQuery(clean, fields)) return;
    const item = buildResult();
    const titleLower = String(item.title || "").toLowerCase();
    const hay = (fields || []).filter(Boolean).join(" ").toLowerCase();
    let score = 10;
    if (titleLower.includes(lowerClean)) score += 100;
    if (hay.includes(lowerClean)) score += 60;
    if (queryWords.length > 1 && queryWords.every((w) => hay.includes(w))) {
      score += 40;
    }
    candidates.push({ item, score, idx: candidates.length });
  };

  for (const item of NAMES_OF_GOD) {
    pushIfMatch(
      [item.name, item.meaning, item.shortCue, item.memoryCue, item.groupLabel, "names of god", "lord"],
      () => ({
        id: `god:${item.id}`,
        title: `${item.name} — ${item.meaning}`,
        category: "Names of the LORD",
        subtitle: item.memoryCue,
        href: "/discover#names-of-god",
        readSpec: { bookId: item.bookId, chapter: item.chapter, verse: item.verse },
      })
    );
  }

  for (const cmd of TEN_COMMANDMENTS) {
    pushIfMatch(
      [cmd.title, cmd.roman, cmd.tabletLabel, "ten commandments", "exodus 20", "commandment"],
      () => ({
        id: `cmd:${cmd.number}`,
        title: `${cmd.roman}. ${cmd.title}`,
        category: "Ten Commandments",
        subtitle: `${cmd.tabletLabel} · Exodus 20:${cmd.verse}${cmd.endVerse ? `–${cmd.endVerse}` : ""}`,
        href: "/discover#ten-commandments",
        readSpec: {
          bookId: cmd.bookId,
          chapter: cmd.chapter,
          verse: cmd.verse,
          endVerse: cmd.endVerse,
        },
      })
    );
  }

  for (const item of JESUS_I_AM_AND_TITLES) {
    pushIfMatch(
      [item.title, item.referenceLabel, item.oldTestamentRoot, item.meaning, item.jesusDeclaration],
      () => ({
        id: `iam:${item.id}`,
        title: item.title,
        category: 'Jesus "I AM" & Titles',
        subtitle: `${item.referenceLabel} — ${item.meaning}`,
        href: `/study?tab=i-am&q=${encodeURIComponent(item.title)}`,
        readSpec: item.passageSpec,
      })
    );
  }

  for (const item of PARABLES_OF_JESUS) {
    pushIfMatch(
      [item.title, item.themeLabel, item.surfaceStory, item.surprisingTwist, item.coreLesson, "parable"],
      () => ({
        id: `parable:${item.id}`,
        title: item.title,
        category: `Parables · ${item.themeLabel}`,
        subtitle: item.coreLesson,
        href: `/study?tab=parables&q=${encodeURIComponent(item.title)}`,
        readSpec: item.passages?.[0],
      })
    );
  }

  for (const item of MIRACLES_OF_SCRIPTURE) {
    pushIfMatch(
      [item.title, item.categoryLabel, item.whoExperienced, item.summary, item.spiritualMeaning, "miracle"],
      () => ({
        id: `miracle:${item.id}`,
        title: item.title,
        category: `Miracles · ${item.categoryLabel}`,
        subtitle: item.spiritualMeaning,
        href: `/study?tab=miracles&q=${encodeURIComponent(item.title)}`,
        readSpec: item.passageSpec,
      })
    );
  }

  for (const item of JESUS_EXALTED_PASSAGES) {
    pushIfMatch(
      [item.title, item.jesusTitle, item.meaning],
      () => ({
        id: `exalt:${item.id}`,
        title: `${item.title} (${item.jesusTitle})`,
        category: "Exalted Jesus",
        subtitle: item.meaning,
        href: `/study?tab=exalt-jesus&q=${encodeURIComponent(item.title)}`,
        readSpec: {
          bookId: item.bookId,
          chapter: item.chapter,
          verse: item.verse,
          endVerse: item.endVerse,
        },
      })
    );
  }

  for (const item of SEVEN_WORDS_FROM_CROSS) {
    pushIfMatch(
      [item.word, item.theme, item.summary, "cross", "calvary", "last words"],
      () => ({
        id: `cross:${item.id}`,
        title: `"${item.word}"`,
        category: "7 Last Words · Cross",
        subtitle: `${item.theme} — ${item.summary}`,
        href: `/study?tab=exalt-jesus&q=${encodeURIComponent(item.word)}`,
        readSpec: item.passageSpec,
      })
    );
  }

  for (const item of BEATITUDES_LIST) {
    pushIfMatch(
      [item.blessing, item.promise, item.plainMeaning, "beatitudes", "sermon on the mount"],
      () => ({
        id: `beat:${item.order}`,
        title: `Blessed Are ${item.blessing}`,
        category: "Beatitudes",
        subtitle: `${item.promise} — ${item.plainMeaning}`,
        href: `/study?tab=beatitudes&q=${encodeURIComponent(item.blessing)}`,
        readSpec: item.passageSpec,
      })
    );
  }

  for (const item of FRUIT_OF_THE_SPIRIT) {
    pushIfMatch(
      [item.name, item.greek, item.meaning, item.biblicalExample, "fruit of the spirit"],
      () => ({
        id: `fruit:${item.id}`,
        title: `${item.name} (${item.greek})`,
        category: "Fruit of the Spirit",
        subtitle: item.meaning,
        href: `/study?tab=spirit-armor&q=${encodeURIComponent(item.name)}`,
        readSpec: item.passageSpec,
      })
    );
  }

  for (const item of ARMOR_OF_GOD) {
    pushIfMatch(
      [item.piece, item.reference, item.otEcho, item.spiritualPractice, "armor of god"],
      () => ({
        id: `armor:${item.id}`,
        title: item.piece,
        category: "Armor of God",
        subtitle: `${item.reference} — ${item.spiritualPractice}`,
        href: `/study?tab=spirit-armor&q=${encodeURIComponent(item.piece)}`,
        readSpec: item.passageSpec,
      })
    );
  }

  for (const item of BIBLICAL_COVENANTS) {
    pushIfMatch(
      [item.name, item.mediator, item.sign, item.keyPromise, item.christFulfillment, "covenant"],
      () => ({
        id: `cov:${item.id}`,
        title: item.name,
        category: "Biblical Covenants",
        subtitle: item.keyPromise,
        href: `/study?tab=covenants&q=${encodeURIComponent(item.name)}`,
        readSpec: item.passageSpec,
      })
    );
  }

  for (const item of MESSIANIC_PROPHECIES) {
    pushIfMatch(
      [item.title, item.otRefLabel, item.ntRefLabel, item.theme, item.summary, "prophecy"],
      () => ({
        id: `prop:${item.id}`,
        title: item.title,
        category: `Prophecies · ${item.theme}`,
        subtitle: `${item.otRefLabel} → ${item.ntRefLabel} — ${item.summary}`,
        href: `/study?tab=prophecies&q=${encodeURIComponent(item.title)}`,
        readSpec: item.otSpec,
      })
    );
  }

  for (const item of SEVEN_LETTERS_REVELATION) {
    pushIfMatch(
      [item.city, item.title, item.christSelfTitle, item.promise, "seven churches", "revelation"],
      () => ({
        id: `church:${item.order}`,
        title: `${item.city} — ${item.title}`,
        category: "7 Churches of Revelation",
        subtitle: item.promise,
        href: `/study?tab=churches&q=${encodeURIComponent(item.city)}`,
        readSpec: item.passageSpec,
      })
    );
  }

  for (const item of GREAT_BIBLE_PRAYERS) {
    pushIfMatch(
      [item.title, item.person, item.theme, item.highlight, "prayer"],
      () => ({
        id: `gp:${item.id}`,
        title: item.title,
        category: `Great Prayers · ${item.person}`,
        subtitle: item.highlight,
        href: `/study?tab=prayers&q=${encodeURIComponent(item.person)}`,
        readSpec: item.passageSpec,
      })
    );
  }

  for (const item of ISRAEL_FEASTS) {
    pushIfMatch(
      [item.name, item.timing, item.otMeaning, item.christFulfillment, "feast"],
      () => ({
        id: `feast:${item.order}`,
        title: item.name,
        category: "7 Feasts of Israel",
        subtitle: item.christFulfillment,
        href: `/study?tab=feasts&q=${encodeURIComponent(item.name)}`,
        readSpec: item.passageSpec,
      })
    );
  }

  for (const item of SACRED_PLACES) {
    pushIfMatch(
      [item.place, item.region, item.significance, "places"],
      () => ({
        id: `place:${item.id}`,
        title: item.place,
        category: `Sacred Places · ${item.region}`,
        subtitle: item.significance,
        href: `/study?tab=places&q=${encodeURIComponent(item.place)}`,
        readSpec: item.passageSpec,
      })
    );
  }

  candidates.sort((a, b) => b.score - a.score || a.idx - b.idx);
  return candidates.slice(0, limit).map((entry) => entry.item);
}
