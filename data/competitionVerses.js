import { BIBLE_BOOK_MAP } from "@/data/bibleBooks";
import { SAMPLE_BIBLE_CHAPTERS } from "@/data/sampleBibleData";
import { SAMPLE_HINDI_CHAPTERS } from "@/data/sampleHindiData";
import { formatHindiVerseReference, getHindiBookName } from "@/data/hindiBookNames";
import { DEFAULT_TRANSLATION_ID } from "@/lib/bible/bibleTranslations";
import { formatVerseReference } from "@/lib/utils/verseKey";

export const COMPETITION_BUCKETS = [
  {
    id: "jesus",
    label: "Jesus's Words",
    hindiLabel: "यीशु के वचन",
    description: "Direct red-letter sayings spoken by Jesus across the Gospels",
  },
  {
    id: "john",
    label: "John & 1 John",
    hindiLabel: "यूहन्ना",
    description: "Identity in Christ, love, light, and eternal promises",
  },
  {
    id: "matthew",
    label: "Matthew",
    hindiLabel: "मत्ती",
    description: "Beatitudes, prayer, seeking the Kingdom, and rest",
  },
  {
    id: "luke",
    label: "Luke",
    hindiLabel: "लूका",
    description: "Good news of great joy, humility, and heaven's rejoicing",
  },
  {
    id: "psalms",
    label: "David & Psalms",
    hindiLabel: "भजन संहिता",
    description: "Refuge, shepherd comfort, creation awe, and thanksgiving",
  },
  {
    id: "proverbs",
    label: "Proverbs & Wisdom",
    hindiLabel: "नीतिवचन",
    description: "Short, sharp wisdom hooks ideal for fast under-3s launch",
  },
  {
    id: "paul",
    label: "Paul's Letters",
    hindiLabel: "पौलुस की पत्रियाँ",
    description: "Romans, 1 Corinthians, Ephesians, Philippians, Colossians",
  },
  {
    id: "prophets-faith",
    label: "Promises & Faith",
    hindiLabel: "भविष्यद्वक्ता व विश्वास",
    description: "Genesis, Isaiah, Jeremiah, Micah, Hebrews, James & Revelation",
  },
];

export const COMPETITION_BUCKET_MAP = Object.fromEntries(
  COMPETITION_BUCKETS.map((b) => [b.id, b])
);

export const COMPETITION_RULES = [
  { label: "Format", value: "6 Players · Round-Robin Turn Order (1 → 6)" },
  { label: "Pause Limit", value: "> 3.0 seconds pause or fumble = 1 Strike" },
  { label: "Lives", value: "3 Strikes max — 3rd mistake eliminates player" },
  { label: "No Repeats", value: "Spoken verses become off-limits for all 6 players" },
  { label: "Verification", value: "Submit written notebook/printout to volunteer judge" },
];

/**
 * 64-verse tournament starter bank organized by Speaker/Character & Book Buckets.
 * Every verse coordinates against bundled WEB & HINIRV chapters for zero-latency offline + bilingual practice.
 * "iconic" = well-known verses likely picked early by competitors.
 * "safe"   = high-impact, clean-opening reserves competitors rarely pick early.
 */
export const COMPETITION_STARTER_INDEX = [
  // 1. Jesus's Words (8)
  { bookId: "matthew", chapter: 5, verse: 14, bucket: "jesus", tier: "safe", watchOut: "Opening phrase: \"You are the light of the world.\" Pair closely with v.16." },
  { bookId: "matthew", chapter: 5, verse: 16, bucket: "jesus", tier: "safe" },
  { bookId: "matthew", chapter: 6, verse: 33, bucket: "jesus", tier: "iconic", watchOut: "Look-alike check: Matthew 6:33 vs Luke 12:31 phrasing — stick to your written text." },
  { bookId: "matthew", chapter: 11, verse: 28, bucket: "jesus", tier: "iconic" },
  { bookId: "john", chapter: 10, verse: 10, bucket: "jesus", tier: "safe" },
  { bookId: "john", chapter: 14, verse: 1, bucket: "jesus", tier: "safe", watchOut: "Do not mix up John 14:1 opening with John 14:27 ending." },
  { bookId: "john", chapter: 14, verse: 6, bucket: "jesus", tier: "iconic" },
  { bookId: "john", chapter: 15, verse: 5, bucket: "jesus", tier: "safe" },

  // 2. John & 1 John (8)
  { bookId: "john", chapter: 1, verse: 1, bucket: "john", tier: "iconic" },
  { bookId: "john", chapter: 1, verse: 5, bucket: "john", tier: "safe" },
  { bookId: "john", chapter: 1, verse: 9, bucket: "john", tier: "safe" },
  { bookId: "john", chapter: 3, verse: 16, bucket: "john", tier: "iconic", watchOut: "Very common pick #1 — keep 3 backups if another player speaks it first!" },
  { bookId: "john", chapter: 3, verse: 17, bucket: "john", tier: "safe" },
  { bookId: "john", chapter: 14, verse: 27, bucket: "john", tier: "safe", watchOut: "Distinguish carefully from John 14:1." },
  { bookId: "1-john", chapter: 4, verse: 8, bucket: "john", tier: "safe", watchOut: "Short high-speed safety verse when pausing >2s." },
  { bookId: "1-john", chapter: 4, verse: 19, bucket: "john", tier: "safe" },

  // 3. Matthew (8)
  { bookId: "matthew", chapter: 1, verse: 21, bucket: "matthew", tier: "safe", watchOut: "Distinguish Gabriel's message in Matthew 1:21 from Luke 1:31." },
  { bookId: "matthew", chapter: 1, verse: 23, bucket: "matthew", tier: "safe", watchOut: "Compare exact wording with Isaiah 7:14." },
  { bookId: "matthew", chapter: 5, verse: 3, bucket: "matthew", tier: "safe", watchOut: "Beatitudes trap: check \"Blessed are the poor in spirit\" vs v.4 / v.6 / v.8." },
  { bookId: "matthew", chapter: 5, verse: 4, bucket: "matthew", tier: "safe" },
  { bookId: "matthew", chapter: 5, verse: 8, bucket: "matthew", tier: "safe" },
  { bookId: "matthew", chapter: 5, verse: 9, bucket: "matthew", tier: "safe" },
  { bookId: "matthew", chapter: 6, verse: 21, bucket: "matthew", tier: "safe" },
  { bookId: "matthew", chapter: 7, verse: 7, bucket: "matthew", tier: "iconic", watchOut: "Matches Luke 11:9 closely — verify reference written on volunteer sheet." },

  // 4. Luke (6)
  { bookId: "luke", chapter: 1, verse: 31, bucket: "luke", tier: "safe", watchOut: "Match Luke 1:31 wording cleanly rather than Matthew 1:21." },
  { bookId: "luke", chapter: 1, verse: 46, bucket: "luke", tier: "safe" },
  { bookId: "luke", chapter: 2, verse: 10, bucket: "luke", tier: "safe" },
  { bookId: "luke", chapter: 2, verse: 11, bucket: "luke", tier: "iconic" },
  { bookId: "luke", chapter: 2, verse: 14, bucket: "luke", tier: "safe" },
  { bookId: "luke", chapter: 15, verse: 7, bucket: "luke", tier: "safe" },

  // 5. David & Psalms (10)
  { bookId: "psalms", chapter: 1, verse: 1, bucket: "psalms", tier: "safe", watchOut: "Starts \"Blessed is the man...\" — don't confuse with Beatitudes." },
  { bookId: "psalms", chapter: 8, verse: 1, bucket: "psalms", tier: "safe" },
  { bookId: "psalms", chapter: 19, verse: 1, bucket: "psalms", tier: "safe" },
  { bookId: "psalms", chapter: 19, verse: 14, bucket: "psalms", tier: "safe" },
  { bookId: "psalms", chapter: 23, verse: 1, bucket: "psalms", tier: "iconic", watchOut: "Fast 1-line iconic opener — often taken in Round 1." },
  { bookId: "psalms", chapter: 27, verse: 1, bucket: "psalms", tier: "safe", watchOut: "Starts \"Yahweh / The LORD is my light...\" — keep distinct from Psalm 23:1." },
  { bookId: "psalms", chapter: 46, verse: 1, bucket: "psalms", tier: "iconic" },
  { bookId: "psalms", chapter: 46, verse: 10, bucket: "psalms", tier: "safe" },
  { bookId: "psalms", chapter: 121, verse: 1, bucket: "psalms", tier: "safe", watchOut: "Pair or separate Psalm 121:1 and v.2 clearly." },
  { bookId: "psalms", chapter: 139, verse: 23, bucket: "psalms", tier: "safe" },

  // 6. Proverbs & Wisdom (6)
  { bookId: "proverbs", chapter: 3, verse: 3, bucket: "proverbs", tier: "safe" },
  { bookId: "proverbs", chapter: 3, verse: 5, bucket: "proverbs", tier: "iconic", watchOut: "Many players stop after v.5 or combine v.5-6 — speak ONLY what is written on your sheet!" },
  { bookId: "proverbs", chapter: 3, verse: 6, bucket: "proverbs", tier: "safe" },
  { bookId: "proverbs", chapter: 3, verse: 13, bucket: "proverbs", tier: "safe" },
  { bookId: "ecclesiastes", chapter: 3, verse: 1, bucket: "proverbs", tier: "safe" },
  { bookId: "ecclesiastes", chapter: 3, verse: 11, bucket: "proverbs", tier: "safe" },

  // 7. Paul's Letters (10)
  { bookId: "romans", chapter: 5, verse: 1, bucket: "paul", tier: "safe" },
  { bookId: "romans", chapter: 5, verse: 8, bucket: "paul", tier: "safe" },
  { bookId: "romans", chapter: 8, verse: 1, bucket: "paul", tier: "safe" },
  { bookId: "romans", chapter: 8, verse: 28, bucket: "paul", tier: "iconic" },
  { bookId: "romans", chapter: 12, verse: 2, bucket: "paul", tier: "safe" },
  { bookId: "1-corinthians", chapter: 13, verse: 13, bucket: "paul", tier: "safe" },
  { bookId: "ephesians", chapter: 2, verse: 8, bucket: "paul", tier: "iconic" },
  { bookId: "philippians", chapter: 4, verse: 4, bucket: "paul", tier: "safe" },
  { bookId: "philippians", chapter: 4, verse: 13, bucket: "paul", tier: "iconic" },
  { bookId: "colossians", chapter: 3, verse: 23, bucket: "paul", tier: "safe" },

  // 8. Prophets, Hebrews & Promises (8)
  { bookId: "genesis", chapter: 1, verse: 1, bucket: "prophets-faith", tier: "iconic" },
  { bookId: "isaiah", chapter: 9, verse: 6, bucket: "prophets-faith", tier: "safe" },
  { bookId: "isaiah", chapter: 40, verse: 31, bucket: "prophets-faith", tier: "iconic" },
  { bookId: "isaiah", chapter: 41, verse: 10, bucket: "prophets-faith", tier: "safe", watchOut: "Do not cross clauses with Isaiah 41:13." },
  { bookId: "jeremiah", chapter: 29, verse: 11, bucket: "prophets-faith", tier: "iconic" },
  { bookId: "micah", chapter: 6, verse: 8, bucket: "prophets-faith", tier: "safe" },
  { bookId: "hebrews", chapter: 11, verse: 1, bucket: "prophets-faith", tier: "iconic" },
  { bookId: "james", chapter: 1, verse: 5, bucket: "prophets-faith", tier: "safe" },
];

export function makeFirstLetterCue(text) {
  if (!text || typeof text !== "string") return "";
  return text
    .trim()
    .split(/\s+/)
    .map((word) => {
      const match = word.match(/^([^A-Za-z0-9\u0900-\u097F]*)([A-Za-z0-9\u0900-\u097F])(.*)$/);
      if (!match) return word;
      const [, prefix, firstChar, rest] = match;
      const punct = rest.replace(/[A-Za-z0-9\u0900-\u097F]/g, "");
      return `${prefix}${firstChar}${punct}`;
    })
    .join(" ");
}

export function getLaunchpadWords(text, count = 4) {
  if (!text || typeof text !== "string") return "";
  const words = text.trim().split(/\s+/);
  if (words.length <= count) return words.join(" ");
  return `${words.slice(0, count).join(" ")}…`;
}

/**
 * Word-for-word recitation accuracy helper (case- and punctuation-forgiving, order-aware).
 * Works across both Latin scripts and Devanagari Hindi text.
 */
export function compareVerseRecall(attemptText, expectedText) {
  const cleanTokens = (str) =>
    String(str || "")
      .trim()
      .split(/\s+/)
      .map((raw) => ({
        raw,
        norm: raw
          .toLowerCase()
          .replace(/^[^A-Za-z0-9\u0900-\u097F]+|[^A-Za-z0-9\u0900-\u097F]+$/g, ""),
      }))
      .filter((t) => t.raw);

  const expected = cleanTokens(expectedText);
  const attempt = cleanTokens(attemptText);
  if (expected.length === 0) {
    return { scorePct: 0, matchedCount: 0, totalExpected: 0, tokens: [] };
  }

  let matched = 0;
  let cursor = 0;
  const tokens = expected.map((expWord) => {
    let foundIdx = -1;
    // Allow slight look-ahead window of 3 words so one skipped word doesn't mark all remaining words wrong
    for (let k = cursor; k < Math.min(attempt.length, cursor + 4); k += 1) {
      if (attempt[k].norm && attempt[k].norm === expWord.norm) {
        foundIdx = k;
        break;
      }
    }
    if (foundIdx !== -1) {
      matched += 1;
      cursor = foundIdx + 1;
      return { word: expWord.raw, ok: true };
    }
    return { word: expWord.raw, ok: false };
  });

  const scorePct = Math.round((matched / expected.length) * 100);
  return {
    scorePct,
    matchedCount: matched,
    totalExpected: expected.length,
    tokens,
  };
}

export function getCompetitionDailyPlan({
  daysLeft = 30,
  masteredCount = 0,
  sheetCount = 0,
  todayDrills = 0,
}) {
  const remaining = Math.max(0, sheetCount - masteredCount);
  const safeDays = Math.max(1, Number(daysLeft) || 1);
  const dailyNewQuota =
    remaining === 0 ? 0 : Math.max(1, Math.min(remaining, Math.ceil(remaining / safeDays)));
  const dailyDrillTarget = Math.max(5, Math.min(12, dailyNewQuota * 2 + 2));

  let paceLabel = "Steady Daily Routine";
  if (sheetCount > 0 && remaining === 0) {
    paceLabel = "All Sheet Verses Lock-Solid";
  } else if (daysLeft <= 7) {
    paceLabel = "Final Week Simulation Mode";
  } else if (dailyNewQuota >= 4) {
    paceLabel = "Catch-Up Sprint";
  }

  return {
    remaining,
    dailyNewQuota,
    dailyDrillTarget,
    todayDrills,
    todayProgressPct: Math.min(100, Math.round((todayDrills / dailyDrillTarget) * 100)),
    paceLabel,
  };
}

/**
 * Compute the next upcoming Last Sunday of January dynamically from a reference date.
 */
export function getNextLastSundayOfJanuary(now = new Date()) {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const getLastSundayForYear = (year) => {
    const jan31 = new Date(year, 0, 31);
    const offset = jan31.getDay(); // 0 = Sunday
    return new Date(year, 0, 31 - offset);
  };

  let target = getLastSundayForYear(now.getFullYear());
  if (startOfToday > target) {
    target = getLastSundayForYear(now.getFullYear() + 1);
  }

  const diffMs = target.getTime() - startOfToday.getTime();
  const daysLeft = Math.max(0, Math.round(diffMs / 86400000));
  const weeksLeft = Math.ceil(daysLeft / 7);

  const formattedDate = target.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return {
    targetDate: target,
    formattedDate,
    daysLeft,
    weeksLeft,
    isCompetitionDay: daysLeft === 0,
  };
}

export function getCompetitionStarterVerses() {
  return COMPETITION_STARTER_INDEX.map((item) => {
    const book = BIBLE_BOOK_MAP[item.bookId];
    const enList = SAMPLE_BIBLE_CHAPTERS?.[item.bookId]?.[item.chapter] || [];
    const hiList = SAMPLE_HINDI_CHAPTERS?.[item.bookId]?.[item.chapter] || [];
    const enMatch = enList.find((v) => Number(v.verse) === item.verse);
    const hiMatch = hiList.find((v) => Number(v.verse) === item.verse);

    const bookName = book?.name || item.bookId;
    const hindiBook = getHindiBookName(item.bookId);
    const reference = formatVerseReference({
      bookId: item.bookId,
      bookName,
      chapter: item.chapter,
      verse: item.verse,
    });
    const hindiReference = formatHindiVerseReference(
      item.bookId,
      item.chapter,
      item.verse
    );
    const text = enMatch?.text || "";
    const hindiText = hiMatch?.text || "";

    return {
      id: `comp:${item.bookId}:${item.chapter}:${item.verse}`,
      canonicalId: `${item.bookId}:${item.chapter}:${item.verse}`,
      bookId: item.bookId,
      bookName,
      hindiBookName: hindiBook.name,
      chapter: item.chapter,
      verse: item.verse,
      reference,
      hindiReference,
      bucket: item.bucket,
      tier: item.tier,
      watchOut: item.watchOut || "",
      translation: "WEB",
      translationId: DEFAULT_TRANSLATION_ID,
      text,
      hindiText,
      wordsOfJesus: Boolean(enMatch?.wordsOfJesus),
      launchpad: getLaunchpadWords(text, 4),
      firstLetterCue: makeFirstLetterCue(text),
      hindiLaunchpad: getLaunchpadWords(hindiText, 4),
      hindiFirstLetterCue: makeFirstLetterCue(hindiText),
      isCustom: false,
    };
  }).filter((v) => v.text);
}
