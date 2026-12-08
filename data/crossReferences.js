/**
 * Scripture-Interprets-Scripture Cross-Reference Matrix.
 * Connects key verses across OT & NT (Prophecy <-> Fulfillment, Law <-> Grace, Comfort <-> Promise).
 */

export const CROSS_REFERENCE_WEBS = [
  {
    id: "first-gospel-seed",
    theme: "Promise of a Deliverer",
    nodes: [
      { label: "First Promise (Protoevangelium)", bookId: "genesis", chapter: 3, verse: 15 },
      { label: "Born in Fullness of Time", bookId: "galatians", chapter: 4, verse: 4 },
      { label: "Light in Darkness", bookId: "john", chapter: 1, verse: 14 },
    ],
  },
  {
    id: "abraham-faith",
    theme: "Righteousness by Faith",
    nodes: [
      { label: "Abraham Believed God", bookId: "genesis", chapter: 15, verse: 6 },
      { label: "Paul on Faith Credited", bookId: "romans", chapter: 4, verse: 3 },
      { label: "Justified & Abraham's Faith", bookId: "galatians", chapter: 3, verse: 6 },
      { label: "Faith Completed in Action", bookId: "james", chapter: 2, verse: 23 },
    ],
  },
  {
    id: "yahweh-yireh-moriah",
    theme: "God Provides the Lamb",
    nodes: [
      { label: "Yahweh Yireh (Mount Moriah)", bookId: "genesis", chapter: 22, verse: 14 },
      { label: "Behold the Lamb of God", bookId: "john", chapter: 1, verse: 29 },
      { label: "By Faith Abraham Offered", bookId: "hebrews", chapter: 11, verse: 17 },
    ],
  },
  {
    id: "exodus-law-love",
    theme: "Commandments & Love Fulfillment",
    nodes: [
      { label: "No Other Gods", bookId: "exodus", chapter: 20, verse: 3 },
      { label: "Love Neighbor as Yourself", bookId: "leviticus", chapter: 19, verse: 18 },
      { label: "Love Fulfills All Law", bookId: "matthew", chapter: 22, verse: 37, endVerse: 39 },
      { label: "Love Never Harms Neighbor", bookId: "romans", chapter: 13, verse: 10 },
    ],
  },
  {
    id: "priestly-blessing",
    theme: "Peace & Keeping Grace",
    nodes: [
      { label: "Aaronic Blessing", bookId: "numbers", chapter: 6, verse: 24, endVerse: 26 },
      { label: "Jesus' Peace Gift", bookId: "john", chapter: 14, verse: 27 },
      { label: "Peace Guarding Hearts", bookId: "philippians", chapter: 4, verse: 7 },
    ],
  },
  {
    id: "shepherd-provision",
    theme: "The Good Shepherd",
    nodes: [
      { label: "Yahweh Is My Shepherd", bookId: "psalms", chapter: 23, verse: 1 },
      { label: "I Will Seek My Sheep", bookId: "ezekiel", chapter: 34, verse: 11 },
      { label: "I Am the Good Shepherd", bookId: "john", chapter: 10, verse: 11 },
      { label: "Chief Shepherd Appears", bookId: "1-peter", chapter: 5, verse: 4 },
    ],
  },
  {
    id: "fear-not-presence",
    theme: "Courage & Unfailing Presence",
    nodes: [
      { label: "Be Strong & Courageous", bookId: "joshua", chapter: 1, verse: 9 },
      { label: "God Is Our Refuge", bookId: "psalms", chapter: 46, verse: 1 },
      { label: "I Will Uphold You", bookId: "isaiah", chapter: 41, verse: 10 },
      { label: "Take Courage in Jesus", bookId: "john", chapter: 16, verse: 33 },
    ],
  },
  {
    id: "nativity-fulfillment",
    theme: "Incarnation & Bethlehem",
    nodes: [
      { label: "Immanuel Sign", bookId: "isaiah", chapter: 7, verse: 14 },
      { label: "Wonderful Counselor, Prince of Peace", bookId: "isaiah", chapter: 9, verse: 6 },
      { label: "Out of Bethlehem", bookId: "micah", chapter: 5, verse: 2 },
      { label: "Good News of Great Joy", bookId: "luke", chapter: 2, verse: 10, endVerse: 11 },
    ],
  },
  {
    id: "suffering-servant-cross",
    theme: "The Pierced Savior",
    nodes: [
      { label: "Wounded for Transgressions", bookId: "isaiah", chapter: 53, verse: 5 },
      { label: "Forsaken Cry Psalm", bookId: "psalms", chapter: 22, verse: 1 },
      { label: "Ethiopian Eunuch Reading Isaiah 53", bookId: "acts", chapter: 8, verse: 35 },
      { label: "Bore Our Sins on Tree", bookId: "1-peter", chapter: 2, verse: 24 },
    ],
  },
  {
    id: "love-gospel-core",
    theme: "Sacrificial Divine Love",
    nodes: [
      { label: "For God So Loved", bookId: "john", chapter: 3, verse: 16 },
      { label: "Christ Died While Sinners", bookId: "romans", chapter: 5, verse: 8 },
      { label: "Inseparable Love", bookId: "romans", chapter: 8, verse: 38, endVerse: 39 },
      { label: "He First Loved Us", bookId: "1-john", chapter: 4, verse: 9, endVerse: 10 },
    ],
  },
  {
    id: "new-covenant-heart",
    theme: "New Covenant & Spirit Renewal",
    nodes: [
      { label: "Create in Me a Clean Heart", bookId: "psalms", chapter: 51, verse: 10 },
      { label: "Law Written on Hearts", bookId: "jeremiah", chapter: 31, verse: 33 },
      { label: "Heart of Flesh Given", bookId: "ezekiel", chapter: 36, verse: 26 },
      { label: "New Creation in Christ", bookId: "2-corinthians", chapter: 5, verse: 17 },
    ],
  },
  {
    id: "faith-over-works-grace",
    theme: "Saved by Grace Through Faith",
    nodes: [
      { label: "Righteous Live by Faith", bookId: "habakkuk", chapter: 2, verse: 4 },
      { label: "Faith Not Ashamed of Gospel", bookId: "romans", chapter: 1, verse: 17 },
      { label: "Grace Through Faith Gift", bookId: "ephesians", chapter: 2, verse: 8, endVerse: 9 },
      { label: "Trust With All Your Heart", bookId: "proverbs", chapter: 3, verse: 5, endVerse: 6 },
    ],
  },
  {
    id: "rest-for-weary",
    theme: "Burden-Lifting Rest",
    nodes: [
      { label: "Come to Me, Heavy Laden", bookId: "matthew", chapter: 11, verse: 28 },
      { label: "Cast Anxiety on Him", bookId: "1-peter", chapter: 5, verse: 7 },
      { label: "Do Not Be Anxious", bookId: "philippians", chapter: 4, verse: 6 },
      { label: "Wait on LORD Renews Wings", bookId: "isaiah", chapter: 40, verse: 31 },
    ],
  },
];

function nodeMatches(node, bookId, chapter, verse) {
  if (node.bookId !== bookId || Number(node.chapter) !== Number(chapter)) return false;
  const start = Number(node.verse);
  const end = Number(node.endVerse || start);
  const v = Number(verse);
  return v >= start && v <= end;
}

/**
 * Returns connected Scripture passages (excluding the verse itself) across OT & NT.
 */
export function getCrossReferencesForVerse(bookId, chapter, verse) {
  if (!bookId || !chapter || !verse) return [];
  const matches = [];
  const seen = new Set();

  for (const web of CROSS_REFERENCE_WEBS) {
    const hits = web.nodes.some((n) => nodeMatches(n, bookId, chapter, verse));
    if (!hits) continue;

    for (const node of web.nodes) {
      if (nodeMatches(node, bookId, chapter, verse)) continue;
      const key = `${node.bookId}:${node.chapter}:${node.verse}`;
      if (seen.has(key)) continue;
      seen.add(key);
      matches.push({
        theme: web.theme,
        label: node.label,
        bookId: node.bookId,
        chapter: node.chapter,
        verse: node.verse,
        endVerse: node.endVerse,
      });
    }
  }

  return matches;
}
