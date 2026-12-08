import { BIBLE_CHARACTERS } from "@/data/bibleCharacters";
import { BIBLE_BOOK_GUIDES } from "@/data/bibleBooksGuide";
import { NAMES_OF_GOD, TEN_COMMANDMENTS } from "@/data/discoverCollections";

/**
 * Curated Verse Memorization Packs & Calm Recognition Quiz Generator.
 */

export const MEMORY_PACKS = [
  {
    id: "names-of-lord",
    title: "Names of the LORD",
    subtitle: "9 Foundational & Yahweh Covenant Promises",
    description: "Lock in Elohim, El Shaddai, Adonai, El Elyon, Yahweh Yireh, Rapha, Nissi, Shalom & Tsidkenu with their exact verses.",
    items: NAMES_OF_GOD.map((n) => ({
      id: `mem-${n.id}`,
      badge: `${n.name} (${n.meaning})`,
      hint: n.memoryCue,
      bookId: n.bookId,
      chapter: n.chapter,
      verse: n.verse,
    })),
  },
  {
    id: "gospel-anchors",
    title: "Core Gospel Promises",
    subtitle: "6 Essential Verses of Grace & Assurance",
    description: "Foundational promises on God's love, forgiveness, new creation, and eternal hope.",
    items: [
      { id: "mem-john316", badge: "God's Love (John 3:16)", hint: "Gave His one and only Son...", bookId: "john", chapter: 3, verse: 16 },
      { id: "mem-rom81", badge: "No Condemnation (Rom 8:1)", hint: "To those in Christ Jesus...", bookId: "romans", chapter: 8, verse: 1 },
      { id: "mem-eph28", badge: "Grace Through Faith (Eph 2:8)", hint: "Gift of God, not of works...", bookId: "ephesians", chapter: 2, verse: 8 },
      { id: "mem-2cor517", badge: "New Creation (2 Cor 5:17)", hint: "Old things passed away...", bookId: "2-corinthians", chapter: 5, verse: 17 },
      { id: "mem-gal220", badge: "Crucified With Christ (Gal 2:20)", hint: "Christ lives in me...", bookId: "galatians", chapter: 2, verse: 20 },
      { id: "mem-1jn19", badge: "Faithful to Forgive (1 John 1:9)", hint: "Confess our sins...", bookId: "1-john", chapter: 1, verse: 9 },
    ],
  },
  {
    id: "peace-strength",
    title: "Peace & Courage Under Pressure",
    subtitle: "6 Anchors for Anxious or Heavy Days",
    description: "Verses to carry in memory when worry rises or strength feels spent.",
    items: [
      { id: "mem-ps231", badge: "The Shepherd (Ps 23:1)", hint: "I shall lack nothing...", bookId: "psalms", chapter: 23, verse: 1 },
      { id: "mem-prov35", badge: "Trust & Paths Straight (Prov 3:5–6)", hint: "Lean not on own understanding...", bookId: "proverbs", chapter: 3, verse: 5, endVerse: 6 },
      { id: "mem-isa4110", badge: "Do Not Fear (Isa 41:10)", hint: "I will strengthen and uphold you...", bookId: "isaiah", chapter: 41, verse: 10 },
      { id: "mem-matt1128", badge: "Rest for the Weary (Matt 11:28)", hint: "Come to me, all who labor...", bookId: "matthew", chapter: 11, verse: 28 },
      { id: "mem-jn1427", badge: "Jesus' Peace (John 14:27)", hint: "Not as the world gives...", bookId: "john", chapter: 14, verse: 27 },
      { id: "mem-phil46", badge: "Guarded Hearts (Phil 4:6–7)", hint: "In nothing be anxious...", bookId: "philippians", chapter: 4, verse: 6, endVerse: 7 },
    ],
  },
  {
    id: "ten-commandments-pack",
    title: "The Ten Commandments",
    subtitle: "Exodus 20:3–17 Study Sequence",
    description: "Walk sequentially through Tablets I–X so every commandment stays crystal clear.",
    items: TEN_COMMANDMENTS.map((cmd) => ({
      id: `mem-cmd-${cmd.number}`,
      badge: `Commandment ${cmd.roman}: ${cmd.title}`,
      hint: cmd.tabletLabel,
      bookId: cmd.bookId,
      chapter: cmd.chapter,
      verse: cmd.verse,
      endVerse: cmd.endVerse,
    })),
  },
];

export const QUIZ_CATEGORIES = [
  { id: "mixed", label: "All Study Topics" },
  { id: "characters", label: "Bible Characters (96)" },
  { id: "names-of-god", label: "Names of the LORD" },
  { id: "commandments", label: "Ten Commandments" },
  { id: "books", label: "66 Books Overview" },
];

function deterministicPick(pool, count, seedOffset = 0) {
  if (!pool.length) return [];
  const copy = pool.slice();
  let s = (copy.length * 131 + seedOffset * 977 + 17) >>> 0;
  for (let i = copy.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

function buildDistractors(pool, correctVal, getLabel, count = 3, seed = 1) {
  const candidates = pool
    .map(getLabel)
    .filter((label) => label && label !== correctVal);
  const unique = Array.from(new Set(candidates));
  return deterministicPick(unique, count, seed);
}

/**
 * Builds a calm 5-question multiple-choice recognition quiz cleanly from verified catalogs.
 */
export function buildRecognitionQuiz(category = "mixed", count = 5, roundNonce = 1) {
  const questions = [];

  if (category === "names-of-god" || category === "mixed") {
    for (let i = 0; i < NAMES_OF_GOD.length; i++) {
      const item = NAMES_OF_GOD[i];
      const distractors = buildDistractors(NAMES_OF_GOD, item.meaning, (x) => x.meaning, 3, roundNonce + i);
      const options = deterministicPick([item.meaning, ...distractors], 4, roundNonce + i * 3);
      questions.push({
        id: `q-god-${item.id}`,
        topic: "Names of the LORD",
        prompt: `What is the meaning of "${item.name}" (${item.hebrew})?`,
        answer: item.meaning,
        options,
        explanation: `${item.name}: ${item.memoryCue}`,
        passageSpec: { bookId: item.bookId, chapter: item.chapter, verse: item.verse },
      });
    }
  }

  if (category === "characters" || category === "mixed") {
    const featured = BIBLE_CHARACTERS.filter((c) => c.featured);
    const pool = category === "characters" ? BIBLE_CHARACTERS : featured;
    const chosen = deterministicPick(pool, category === "characters" ? 10 : 4, roundNonce + 11);
    for (let i = 0; i < chosen.length; i++) {
      const char = chosen[i];
      const distractors = buildDistractors(
        BIBLE_CHARACTERS,
        char.name,
        (x) => x.name,
        3,
        roundNonce + i * 5
      );
      const options = deterministicPick([char.name, ...distractors], 4, roundNonce + i * 7);
      questions.push({
        id: `q-char-${char.id}`,
        topic: "Bible Characters",
        prompt: `Which Bible figure fits this summary: "${char.quickRecall}"`,
        answer: char.name,
        options,
        explanation: `${char.name} (${char.nameMeaning}): ${char.signatureLesson}`,
        passageSpec: char.passageSpec,
      });
    }
  }

  if (category === "commandments" || category === "mixed") {
    const chosen = deterministicPick(TEN_COMMANDMENTS, 4, roundNonce + 23);
    for (let i = 0; i < chosen.length; i++) {
      const cmd = chosen[i];
      const distractors = buildDistractors(
        TEN_COMMANDMENTS,
        cmd.title,
        (x) => x.title,
        3,
        roundNonce + i * 9
      );
      const options = deterministicPick([cmd.title, ...distractors], 4, roundNonce + i * 11);
      questions.push({
        id: `q-cmd-${cmd.number}`,
        topic: "Ten Commandments",
        prompt: `Which is Commandment ${cmd.roman} in Exodus 20?`,
        answer: cmd.title,
        options,
        explanation: `Commandment ${cmd.roman} belongs to Tablet ${cmd.tablet === "god" ? "I–IV (Devotion to God)" : "V–X (Love for Neighbor)"}.`,
        passageSpec: { bookId: cmd.bookId, chapter: cmd.chapter, verse: cmd.verse, endVerse: cmd.endVerse },
      });
    }
  }

  if (category === "books" || category === "mixed") {
    const chosen = deterministicPick(BIBLE_BOOK_GUIDES, category === "books" ? 8 : 3, roundNonce + 31);
    for (let i = 0; i < chosen.length; i++) {
      const guide = chosen[i];
      const distractors = buildDistractors(
        BIBLE_BOOK_GUIDES,
        guide.bookId,
        (x) => x.bookId.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase()),
        3,
        roundNonce + i * 13
      );
      const prettyAnswer = guide.bookId
        .replace(/-/g, " ")
        .replace(/\b\w/g, (m) => m.toUpperCase());
      const cleanDistractors = distractors.filter((d) => d !== prettyAnswer).slice(0, 3);
      const options = deterministicPick([prettyAnswer, ...cleanDistractors], 4, roundNonce + i * 15);
      questions.push({
        id: `q-book-${guide.bookId}`,
        topic: "Bible Book Overview",
        prompt: `Which book carries this theme: "${guide.oneLineTheme}"`,
        answer: prettyAnswer,
        options,
        explanation: `${prettyAnswer} — ${guide.christConnection}`,
        passageSpec: guide.goldenVerse,
      });
    }
  }

  return deterministicPick(questions, count, roundNonce);
}
