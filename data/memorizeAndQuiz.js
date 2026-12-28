import { BIBLE_CHARACTERS } from "@/data/bibleCharacters";
import { BIBLE_BOOK_GUIDES } from "@/data/bibleBooksGuide";
import { NAMES_OF_GOD, TEN_COMMANDMENTS } from "@/data/discoverCollections";
import { JESUS_I_AM_AND_TITLES, ARMOR_OF_GOD } from "@/data/bibleTheology";
import { BIBLICAL_COVENANTS, SEVEN_LETTERS_REVELATION } from "@/data/bibleCovenantsAndProphecy";
import { ISRAEL_FEASTS } from "@/data/bibleWorshipAndHistory";

/**
 * Curated Verse Memorization Packs & On-the-Point Recognition Quiz Generator.
 */

export const MEMORY_PACKS = [
  {
    id: "names-of-lord",
    title: "Names of the LORD",
    subtitle: "9 Covenant Titles",
    description: "Elohim, El Shaddai, Adonai, El Elyon, and Yahweh's five covenant promises.",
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
    title: "Gospel Promises",
    subtitle: "6 Essential Verses",
    description: "God's love, grace through faith, forgiveness, and new life in Christ.",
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
    title: "Peace & Courage",
    subtitle: "6 Daily Anchors",
    description: "Verses to carry in memory when worry rises or strength feels spent.",
    items: [
      { id: "mem-ps231", badge: "The Shepherd (Ps 23:1)", hint: "I shall lack nothing...", bookId: "psalms", chapter: 23, verse: 1 },
      { id: "mem-prov35", badge: "Trust & Guidance (Prov 3:5–6)", hint: "Lean not on own understanding...", bookId: "proverbs", chapter: 3, verse: 5, endVerse: 6 },
      { id: "mem-isa4110", badge: "Do Not Fear (Isa 41:10)", hint: "I will strengthen and uphold you...", bookId: "isaiah", chapter: 41, verse: 10 },
      { id: "mem-matt1128", badge: "Rest for Weary (Matt 11:28)", hint: "Come to me, all who labor...", bookId: "matthew", chapter: 11, verse: 28 },
      { id: "mem-jn1427", badge: "Jesus' Peace (John 14:27)", hint: "Not as the world gives...", bookId: "john", chapter: 14, verse: 27 },
      { id: "mem-phil46", badge: "Guarded Hearts (Phil 4:6–7)", hint: "In nothing be anxious...", bookId: "philippians", chapter: 4, verse: 6, endVerse: 7 },
    ],
  },
  {
    id: "ten-commandments-pack",
    title: "Ten Commandments",
    subtitle: "Exodus 20:3–17",
    description: "Walk sequentially through Tablets I–X so every commandment stays clear.",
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
  {
    id: "jesus-iam-armor",
    title: 'Jesus "I AM" & Armor',
    subtitle: "6 NT Pillars",
    description: "Christ's 'I AM' promises, Sermon on the Mount, Fruit of the Spirit & Armor.",
    items: [
      { id: "mem-iam-bread", badge: "Bread of Life (John 6:35)", hint: "Whoever comes will never hunger...", bookId: "john", chapter: 6, verse: 35 },
      { id: "mem-iam-way", badge: "Way, Truth & Life (John 14:6)", hint: "No one comes to the Father...", bookId: "john", chapter: 14, verse: 6 },
      { id: "mem-beat-3", badge: "Poor in Spirit (Matt 5:3)", hint: "Theirs is the Kingdom of Heaven...", bookId: "matthew", chapter: 5, verse: 3 },
      { id: "mem-gal522", badge: "Fruit of Spirit (Gal 5:22–23)", hint: "Love, joy, peace, patience...", bookId: "galatians", chapter: 5, verse: 22, endVerse: 23 },
      { id: "mem-eph610", badge: "Armor of God (Eph 6:10–11)", hint: "Put on the whole armor of God...", bookId: "ephesians", chapter: 6, verse: 10, endVerse: 11 },
      { id: "mem-heb416", badge: "Throne of Grace (Heb 4:16)", hint: "Draw near with boldness...", bookId: "hebrews", chapter: 4, verse: 16 },
    ],
  },
];

const VERSE_REFERENCE_QUIZ_BANK = [
  {
    id: "vr-jn316",
    ref: "John 3:16",
    clue: "God so loved the world that He gave His one and only Son.",
    explanation: "Nicodemus night dialogue: salvation rests on trusting God's gift of His Son.",
    spec: { bookId: "john", chapter: 3, verse: 16 },
  },
  {
    id: "vr-rom81",
    ref: "Romans 8:1",
    clue: "There is now no condemnation for those who are in Christ Jesus.",
    explanation: "Paul's triumph over sin's guilt—freedom by the Spirit of life in Christ.",
    spec: { bookId: "romans", chapter: 8, verse: 1 },
  },
  {
    id: "vr-eph28",
    ref: "Ephesians 2:8",
    clue: "By grace you have been saved through faith, and that not of yourselves; it is the gift of God.",
    explanation: "Salvation is God's unearned gift rather than human boasting.",
    spec: { bookId: "ephesians", chapter: 2, verse: 8 },
  },
  {
    id: "vr-2cor517",
    ref: "2 Corinthians 5:17",
    clue: "If anyone is in Christ, he is a new creation; the old things have passed away.",
    explanation: "Union with Christ makes every believer spiritually brand new.",
    spec: { bookId: "2-corinthians", chapter: 5, verse: 17 },
  },
  {
    id: "vr-1jn19",
    ref: "1 John 1:9",
    clue: "If we confess our sins, He is faithful and righteous to forgive and cleanse us.",
    explanation: "Honest confession meets God's steady faithfulness, not rejection.",
    spec: { bookId: "1-john", chapter: 1, verse: 9 },
  },
  {
    id: "vr-ps231",
    ref: "Psalm 23:1",
    clue: "The LORD is my shepherd; I shall lack nothing.",
    explanation: "David's shepherd psalm celebrating quiet provision and presence.",
    spec: { bookId: "psalms", chapter: 23, verse: 1 },
  },
  {
    id: "vr-prov35",
    ref: "Proverbs 3:5–6",
    clue: "Trust in the LORD with all your heart, and do not lean on your own understanding.",
    explanation: "Solomon's wisdom anchor: surrender every path to God's direction.",
    spec: { bookId: "proverbs", chapter: 3, verse: 5, endVerse: 6 },
  },
  {
    id: "vr-isa4110",
    ref: "Isaiah 41:10",
    clue: "Do not fear, for I am with you; I will strengthen and uphold you with My righteous right hand.",
    explanation: "God's personal courage promise to an overwhelmed people.",
    spec: { bookId: "isaiah", chapter: 41, verse: 10 },
  },
  {
    id: "vr-matt1128",
    ref: "Matthew 11:28",
    clue: "Come to me, all you who labor and are heavily burdened, and I will give you rest.",
    explanation: "Jesus invites tired hearts out of religious strain into gentle rest.",
    spec: { bookId: "matthew", chapter: 11, verse: 28 },
  },
  {
    id: "vr-jn1427",
    ref: "John 14:27",
    clue: "Peace I leave with you. My peace I give to you; not as the world gives.",
    explanation: "Jesus' farewell room gift right before going to the cross.",
    spec: { bookId: "john", chapter: 14, verse: 27 },
  },
  {
    id: "vr-phil46",
    ref: "Philippians 4:6–7",
    clue: "In nothing be anxious, but in everything by prayer and thanksgiving let your requests be made known.",
    explanation: "Turning anxiety into thankful prayer lets God's peace guard your heart.",
    spec: { bookId: "philippians", chapter: 4, verse: 6, endVerse: 7 },
  },
  {
    id: "vr-heb416",
    ref: "Hebrews 4:16",
    clue: "Let us therefore draw near with boldness to the throne of grace to receive mercy.",
    explanation: "Because Jesus is our compassionate High Priest, we pray with confidence.",
    spec: { bookId: "hebrews", chapter: 4, verse: 16 },
  },
];

export const QUIZ_CATEGORIES = [
  { id: "mixed", label: "All Topics" },
  { id: "verse-refs", label: "Verse Match" },
  { id: "characters", label: "Characters" },
  { id: "names-of-god", label: "Names of LORD" },
  { id: "christ-armor", label: '"I AM" & Armor' },
  { id: "covenants-feasts", label: "Covenants & Feasts" },
  { id: "commandments", label: "10 Commandments" },
  { id: "books", label: "66 Books" },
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
 * Builds an on-the-point recognition quiz cleanly from verified Scripture & study catalogs.
 */
export function buildRecognitionQuiz(category = "mixed", count = 5, roundNonce = 1) {
  const questions = [];

  if (category === "verse-refs" || category === "mixed") {
    const pickedRefs = deterministicPick(
      VERSE_REFERENCE_QUIZ_BANK,
      category === "verse-refs" ? 12 : 4,
      roundNonce + 5
    );
    for (let i = 0; i < pickedRefs.length; i++) {
      const item = pickedRefs[i];
      const distractors = buildDistractors(
        VERSE_REFERENCE_QUIZ_BANK,
        item.ref,
        (x) => x.ref,
        3,
        roundNonce + i * 2
      );
      const options = deterministicPick([item.ref, ...distractors], 4, roundNonce + i * 4);
      questions.push({
        id: `q-vr-${item.id}`,
        topic: "Verse Match",
        prompt: `Which reference is this promise from? "${item.clue}"`,
        answer: item.ref,
        options,
        explanation: `${item.ref}: ${item.explanation}`,
        passageSpec: item.spec,
      });
    }
  }

  if (category === "names-of-god" || category === "mixed") {
    for (let i = 0; i < NAMES_OF_GOD.length; i++) {
      const item = NAMES_OF_GOD[i];
      const distractors = buildDistractors(NAMES_OF_GOD, item.meaning, (x) => x.meaning, 3, roundNonce + i);
      const options = deterministicPick([item.meaning, ...distractors], 4, roundNonce + i * 3);
      questions.push({
        id: `q-god-${item.id}`,
        topic: "Names of LORD",
        prompt: `What does "${item.name}" (${item.hebrew}) mean?`,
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
    const chosen = deterministicPick(pool, category === "characters" ? 12 : 4, roundNonce + 11);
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
        prompt: `Who is described here? "${char.quickRecall}"`,
        answer: char.name,
        options,
        explanation: `${char.name} (${char.nameMeaning}): ${char.signatureLesson}`,
        passageSpec: char.passageSpec,
      });
    }
  }

  if (category === "commandments" || category === "mixed") {
    const chosen = deterministicPick(TEN_COMMANDMENTS, category === "commandments" ? 10 : 4, roundNonce + 23);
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
        topic: "10 Commandments",
        prompt: `In Exodus 20, what is Commandment ${cmd.roman}?`,
        answer: cmd.title,
        options,
        explanation: `Commandment ${cmd.roman} (${cmd.tablet === "god" ? "I–IV: Devotion to God" : "V–X: Love for Neighbor"}).`,
        passageSpec: { bookId: cmd.bookId, chapter: cmd.chapter, verse: cmd.verse, endVerse: cmd.endVerse },
      });
    }
  }

  if (category === "books" || category === "mixed") {
    const chosen = deterministicPick(BIBLE_BOOK_GUIDES, category === "books" ? 12 : 3, roundNonce + 31);
    for (let i = 0; i < chosen.length; i++) {
      const guide = chosen[i];
      const prettyAnswer = guide.bookId
        .replace(/-/g, " ")
        .replace(/\b\w/g, (m) => m.toUpperCase());
      const distractors = buildDistractors(
        BIBLE_BOOK_GUIDES,
        prettyAnswer,
        (x) => x.bookId.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase()),
        3,
        roundNonce + i * 13
      );
      const options = deterministicPick([prettyAnswer, ...distractors], 4, roundNonce + i * 15);
      questions.push({
        id: `q-book-${guide.bookId}`,
        topic: "66 Books",
        prompt: `Which book carries this theme? "${guide.oneLineTheme}"`,
        answer: prettyAnswer,
        options,
        explanation: `${prettyAnswer} — ${guide.christConnection}`,
        passageSpec: guide.goldenVerse,
      });
    }
  }

  if (category === "christ-armor" || category === "mixed") {
    const iAmOnly = JESUS_I_AM_AND_TITLES.filter((x) => x.kind === "i-am");
    const iAmLimit = category === "christ-armor" ? iAmOnly.length : Math.min(4, iAmOnly.length);
    for (let i = 0; i < iAmLimit; i++) {
      const item = iAmOnly[(i + roundNonce) % iAmOnly.length];
      const distractors = buildDistractors(iAmOnly, item.title, (x) => x.title, 3, roundNonce + i);
      const options = deterministicPick([item.title, ...distractors], 4, roundNonce + i * 17);
      questions.push({
        id: `q-iam-${item.id}`,
        topic: 'Jesus "I AM"',
        prompt: `Which "I AM" saying echoes: "${item.oldTestamentRoot}"?`,
        answer: item.title,
        options,
        explanation: `${item.title} (${item.referenceLabel}): ${item.meaning}`,
        passageSpec: item.passageSpec,
      });
    }
    const armorLimit = category === "christ-armor" ? ARMOR_OF_GOD.length : Math.min(3, ARMOR_OF_GOD.length);
    for (let i = 0; i < armorLimit; i++) {
      const piece = ARMOR_OF_GOD[(i + roundNonce) % ARMOR_OF_GOD.length];
      const distractors = buildDistractors(ARMOR_OF_GOD, piece.piece, (x) => x.piece, 3, roundNonce + i);
      const options = deterministicPick([piece.piece, ...distractors], 4, roundNonce + i * 19);
      questions.push({
        id: `q-armor-${piece.id}`,
        topic: "Armor of God",
        prompt: `Which piece of spiritual armor fills this role? "${piece.soldierRole}"`,
        answer: piece.piece,
        options,
        explanation: `${piece.piece} (${piece.reference}): ${piece.spiritualPractice}`,
        passageSpec: piece.passageSpec,
      });
    }
  }

  if (category === "covenants-feasts" || category === "mixed") {
    for (let i = 0; i < Math.min(4, BIBLICAL_COVENANTS.length); i++) {
      const cov = BIBLICAL_COVENANTS[(i + roundNonce) % BIBLICAL_COVENANTS.length];
      const distractors = buildDistractors(BIBLICAL_COVENANTS, cov.name, (x) => x.name, 3, roundNonce + i);
      const options = deterministicPick([cov.name, ...distractors], 4, roundNonce + i * 21);
      questions.push({
        id: `q-cov-${cov.id}`,
        topic: "Covenants",
        prompt: `Which covenant carries the sign "${cov.sign}"?`,
        answer: cov.name,
        options,
        explanation: `${cov.name}: ${cov.christFulfillment}`,
        passageSpec: cov.passageSpec,
      });
    }
    for (let i = 0; i < Math.min(4, ISRAEL_FEASTS.length); i++) {
      const feast = ISRAEL_FEASTS[(i + roundNonce) % ISRAEL_FEASTS.length];
      const distractors = buildDistractors(ISRAEL_FEASTS, feast.name, (x) => x.name, 3, roundNonce + i);
      const options = deterministicPick([feast.name, ...distractors], 4, roundNonce + i * 23);
      questions.push({
        id: `q-feast-${feast.order}`,
        topic: "7 Feasts",
        prompt: `Which feast points directly to: "${feast.christFulfillment}"?`,
        answer: feast.name,
        options,
        explanation: `${feast.name} (${feast.timing}): ${feast.otMeaning}`,
        passageSpec: feast.passageSpec,
      });
    }
    for (let i = 0; i < Math.min(4, SEVEN_LETTERS_REVELATION.length); i++) {
      const letter = SEVEN_LETTERS_REVELATION[(i + roundNonce) % SEVEN_LETTERS_REVELATION.length];
      const distractors = buildDistractors(SEVEN_LETTERS_REVELATION, letter.city, (x) => x.city, 3, roundNonce + i);
      const options = deterministicPick([letter.city, ...distractors], 4, roundNonce + i * 29);
      questions.push({
        id: `q-rev-${letter.city}`,
        topic: "7 Churches",
        prompt: `Which church in Revelation 2–3 received: "${letter.title}"?`,
        answer: letter.city,
        options,
        explanation: `${letter.city}: Overcomer promise — ${letter.promise}`,
        passageSpec: letter.passageSpec,
      });
    }
  }

  return deterministicPick(questions, count, roundNonce);
}
