import { BIBLE_BOOKS } from "@/data/bibleBooks";
import { BIBLE_BOOK_GUIDE_MAP } from "@/data/bibleBooksGuide";
import { getHindiBookName } from "@/data/hindiBookNames";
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
