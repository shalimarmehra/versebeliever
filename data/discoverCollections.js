/**
 * Curated Discover topics, difficult-moment passages, and inspirational reading collections.
 * Every passage resolves verbatim from the Bible data provider.
 */

export const DISCOVER_TOPICS = [
  {
    id: "peace",
    title: "Peace",
    subtitle: "Quiet stillness when life feels hurried",
    description: "Scripture for steadying the mind and resting in God's presence.",
    verses: [
      { bookId: "john", chapter: 14, verse: 27 },
      { bookId: "philippians", chapter: 4, verse: 6, endVerse: 7 },
      { bookId: "psalms", chapter: 46, verse: 10 },
      { bookId: "colossians", chapter: 3, verse: 15 },
    ],
  },
  {
    id: "hope",
    title: "Hope",
    subtitle: "Light on the horizon during long seasons",
    description: "Promises that anchor expectation when answers feel distant.",
    verses: [
      { bookId: "jeremiah", chapter: 29, verse: 11 },
      { bookId: "romans", chapter: 8, verse: 28 },
      { bookId: "lamentations", chapter: 3, verse: 22, endVerse: 24 },
      { bookId: "revelation", chapter: 21, verse: 4 },
    ],
  },
  {
    id: "love",
    title: "Love",
    subtitle: "Steadfast grace and patient kindness",
    description: "Reflections on divine love and loving one another well.",
    verses: [
      { bookId: "1-corinthians", chapter: 13, verse: 4, endVerse: 7 },
      { bookId: "1-john", chapter: 4, verse: 7, endVerse: 8 },
      { bookId: "john", chapter: 3, verse: 16 },
      { bookId: "romans", chapter: 8, verse: 38, endVerse: 39 },
    ],
  },
  {
    id: "faith",
    title: "Faith",
    subtitle: "Trusting beyond what is visible",
    description: "Passages that deepen conviction and quiet confidence.",
    verses: [
      { bookId: "hebrews", chapter: 11, verse: 1 },
      { bookId: "proverbs", chapter: 3, verse: 5, endVerse: 6 },
      { bookId: "ephesians", chapter: 2, verse: 8 },
      { bookId: "hebrews", chapter: 12, verse: 1, endVerse: 2 },
    ],
  },
  {
    id: "wisdom",
    title: "Wisdom",
    subtitle: "Discernment for daily decisions",
    description: "Grounded guidance for speech, patience, and discernment.",
    verses: [
      { bookId: "james", chapter: 1, verse: 5 },
      { bookId: "proverbs", chapter: 3, verse: 13 },
      { bookId: "ecclesiastes", chapter: 3, verse: 1 },
      { bookId: "micah", chapter: 6, verse: 8 },
    ],
  },
  {
    id: "gratitude",
    title: "Gratitude",
    subtitle: "Noticing grace in ordinary days",
    description: "Psalms and letters centered on thankfulness and praise.",
    verses: [
      { bookId: "psalms", chapter: 100, verse: 4, endVerse: 5 },
      { bookId: "psalms", chapter: 103, verse: 1, endVerse: 2 },
      { bookId: "colossians", chapter: 3, verse: 17 },
      { bookId: "james", chapter: 1, verse: 17 },
    ],
  },
  {
    id: "prayer",
    title: "Prayer",
    subtitle: "Honest conversation in stillness",
    description: "Models of prayer, openness, and attentive listening.",
    verses: [
      { bookId: "matthew", chapter: 6, verse: 9, endVerse: 13 },
      { bookId: "philippians", chapter: 4, verse: 6 },
      { bookId: "psalms", chapter: 139, verse: 23, endVerse: 24 },
      { bookId: "matthew", chapter: 7, verse: 7 },
    ],
  },
  {
    id: "forgiveness",
    title: "Forgiveness",
    subtitle: "Mercy received and mercy extended",
    description: "Passages about grace, release, and reconciliation.",
    verses: [
      { bookId: "ephesians", chapter: 4, verse: 32, fallback: { bookId: "colossians", chapter: 3, verse: 13 } },
      { bookId: "psalms", chapter: 103, verse: 12 },
      { bookId: "matthew", chapter: 6, verse: 14 },
      { bookId: "romans", chapter: 8, verse: 1 },
    ].map((v) => v.fallback || v),
  },
  {
    id: "strength",
    title: "Strength",
    subtitle: "Endurance when energy runs low",
    description: "Encouragement when perseverance feels difficult.",
    verses: [
      { bookId: "isaiah", chapter: 40, verse: 31 },
      { bookId: "philippians", chapter: 4, verse: 13 },
      { bookId: "isaiah", chapter: 41, verse: 10 },
      { bookId: "psalms", chapter: 27, verse: 1 },
    ],
  },
  {
    id: "anxiety-peace",
    title: "Anxiety & Peace",
    subtitle: "Gentle grounding for restless thoughts",
    description: "Reassuring Scripture to breathe through worry and overwhelm.",
    verses: [
      { bookId: "matthew", chapter: 6, verse: 25, endVerse: 27 },
      { bookId: "matthew", chapter: 11, verse: 28, endVerse: 30 },
      { bookId: "psalms", chapter: 91, verse: 1, endVerse: 2 },
      { bookId: "psalms", chapter: 121, verse: 1, endVerse: 2 },
    ],
  },
];

export const POPULAR_VERSES = [
  { bookId: "john", chapter: 3, verse: 16, tag: "Gospel" },
  { bookId: "psalms", chapter: 23, verse: 1, endVerse: 4, tag: "Shepherd Psalm" },
  { bookId: "philippians", chapter: 4, verse: 13, tag: "Strength" },
  { bookId: "romans", chapter: 8, verse: 28, tag: "Promise" },
  { bookId: "proverbs", chapter: 3, verse: 5, endVerse: 6, tag: "Guidance" },
  { bookId: "isaiah", chapter: 40, verse: 31, tag: "Renewal" },
  { bookId: "jeremiah", chapter: 29, verse: 11, tag: "Hope" },
  { bookId: "1-corinthians", chapter: 13, verse: 13, tag: "Love" },
];

export const DIFFICULT_MOMENTS = [
  {
    id: "weary",
    moment: "When you feel exhausted",
    description: "Gentle words for days when carrying everything feels too heavy.",
    passage: { bookId: "matthew", chapter: 11, verse: 28, endVerse: 30 },
    chapterLink: { bookId: "matthew", chapter: 11 },
  },
  {
    id: "afraid",
    moment: "When uncertainty feels overwhelming",
    description: "Grounded reassurance when tomorrow looks unclear.",
    passage: { bookId: "psalms", chapter: 46, verse: 1, endVerse: 3 },
    chapterLink: { bookId: "psalms", chapter: 46 },
  },
  {
    id: "lonely",
    moment: "When you feel unseen or alone",
    description: "A reminder of intimate presence and care.",
    passage: { bookId: "psalms", chapter: 139, verse: 7, endVerse: 10 },
    chapterLink: { bookId: "psalms", chapter: 139 },
  },
  {
    id: "grief",
    moment: "When sorrow lingers",
    description: "Space for lament alongside quiet hope.",
    passage: { bookId: "lamentations", chapter: 3, verse: 21, endVerse: 26 },
    chapterLink: { bookId: "lamentations", chapter: 3 },
  },
];

export const INSPIRATIONAL_COLLECTIONS = [
  {
    id: "sermon-mount",
    title: "The Sermon on the Mount",
    subtitle: "Matthew 5–7 • Continuous 3-Chapter Read",
    description: "Read Jesus' foundational teaching on blessing, prayer, and trust without interruption.",
    bookId: "matthew",
    chapter: 5,
    verse: 1,
    chaptersCount: 3,
  },
  {
    id: "philippians-journey",
    title: "The Epistle of Joy",
    subtitle: "Philippians 1–4 • Complete Book",
    description: "Scroll smoothly through the entire letter to the Philippians from opening greeting to benediction.",
    bookId: "philippians",
    chapter: 1,
    verse: 1,
    chaptersCount: 4,
  },
  {
    id: "farewell-discourse",
    title: "Words of Comfort & Abiding",
    subtitle: "John 14–17 • Continuous 4-Chapter Read",
    description: "Peace, the Vine and Branches, and Jesus' prayer in one unbroken reading flow.",
    bookId: "john",
    chapter: 14,
    verse: 1,
    chaptersCount: 4,
  },
  {
    id: "creation-dawn",
    title: "In the Beginning",
    subtitle: "Genesis 1–3 • Continuous 3-Chapter Read",
    description: "Return to the opening poetry of creation, rhythm, and human story.",
    bookId: "genesis",
    chapter: 1,
    verse: 1,
    chaptersCount: 3,
  },
];
