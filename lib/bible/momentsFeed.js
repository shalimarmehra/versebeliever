import { BIBLE_BOOKS } from "@/data/bibleBooks";
import { SAMPLE_BIBLE_CHAPTERS } from "@/data/sampleBibleData";
import { getLocalChapter } from "@/lib/bible/bibleProvider";
import { DEFAULT_TRANSLATION_ID, resolveTranslationId } from "@/lib/bible/bibleTranslations";

/**
 * Curated standalone, contextually complete verses verified against the
 * bundled Public Domain World English Bible (WEB) dataset.
 * Tagged by theme for Scripture Moments discovery without fabricating quotations.
 */
export const MOMENTS_CURATED_INDEX = [
  // Creation & World
  { bookId: "genesis", chapter: 1, verse: 1, category: "creation", label: "Creation & World" },
  { bookId: "genesis", chapter: 1, verse: 3, category: "creation", label: "Creation & World" },
  { bookId: "genesis", chapter: 1, verse: 27, category: "creation", label: "Creation & World" },
  { bookId: "genesis", chapter: 1, verse: 31, category: "creation", label: "Creation & World" },
  { bookId: "psalms", chapter: 19, verse: 1, category: "creation", label: "Creation & World" },
  { bookId: "psalms", chapter: 19, verse: 2, category: "creation", label: "Creation & World" },
  { bookId: "psalms", chapter: 24, verse: 1, category: "creation", label: "Creation & World" },
  { bookId: "psalms", chapter: 100, verse: 3, category: "creation", label: "Creation & World" },
  { bookId: "psalms", chapter: 121, verse: 1, category: "creation", label: "Creation & World" },
  { bookId: "psalms", chapter: 121, verse: 2, category: "creation", label: "Creation & World" },
  { bookId: "psalms", chapter: 139, verse: 14, category: "creation", label: "Creation & World" },
  { bookId: "ecclesiastes", chapter: 3, verse: 1, category: "creation", label: "Creation & World" },
  { bookId: "ecclesiastes", chapter: 3, verse: 11, category: "creation", label: "Creation & World" },
  { bookId: "isaiah", chapter: 40, verse: 28, category: "creation", label: "Creation & World" },
  { bookId: "john", chapter: 1, verse: 1, category: "creation", label: "Creation & World" },
  { bookId: "john", chapter: 1, verse: 3, category: "creation", label: "Creation & World" },
  { bookId: "john", chapter: 1, verse: 5, category: "creation", label: "Creation & World" },
  { bookId: "revelation", chapter: 21, verse: 5, category: "creation", label: "Creation & World" },

  // Peace & Calm
  { bookId: "psalms", chapter: 23, verse: 1, category: "peace", label: "Peace & Calm" },
  { bookId: "psalms", chapter: 23, verse: 2, category: "peace", label: "Peace & Calm" },
  { bookId: "psalms", chapter: 23, verse: 3, category: "peace", label: "Peace & Calm" },
  { bookId: "psalms", chapter: 23, verse: 4, category: "peace", label: "Peace & Calm" },
  { bookId: "psalms", chapter: 27, verse: 1, category: "peace", label: "Peace & Calm" },
  { bookId: "psalms", chapter: 46, verse: 1, category: "peace", label: "Peace & Calm" },
  { bookId: "psalms", chapter: 46, verse: 10, category: "peace", label: "Peace & Calm" },
  { bookId: "psalms", chapter: 91, verse: 1, category: "peace", label: "Peace & Calm" },
  { bookId: "psalms", chapter: 91, verse: 2, category: "peace", label: "Peace & Calm" },
  { bookId: "psalms", chapter: 103, verse: 8, category: "peace", label: "Peace & Calm" },
  { bookId: "psalms", chapter: 103, verse: 12, category: "peace", label: "Peace & Calm" },
  { bookId: "isaiah", chapter: 41, verse: 10, category: "peace", label: "Peace & Calm" },
  { bookId: "isaiah", chapter: 41, verse: 13, category: "peace", label: "Peace & Calm" },
  { bookId: "lamentations", chapter: 3, verse: 22, category: "peace", label: "Peace & Calm" },
  { bookId: "lamentations", chapter: 3, verse: 23, category: "peace", label: "Peace & Calm" },
  { bookId: "matthew", chapter: 6, verse: 26, category: "peace", label: "Peace & Calm" },
  { bookId: "matthew", chapter: 6, verse: 34, category: "peace", label: "Peace & Calm" },
  { bookId: "matthew", chapter: 11, verse: 28, category: "peace", label: "Peace & Calm" },
  { bookId: "matthew", chapter: 11, verse: 29, category: "peace", label: "Peace & Calm" },
  { bookId: "john", chapter: 14, verse: 27, category: "peace", label: "Peace & Calm" },
  { bookId: "john", chapter: 16, verse: 33, category: "peace", label: "Peace & Calm" },
  { bookId: "romans", chapter: 5, verse: 1, category: "peace", label: "Peace & Calm" },
  { bookId: "philippians", chapter: 4, verse: 6, category: "peace", label: "Peace & Calm" },
  { bookId: "philippians", chapter: 4, verse: 7, category: "peace", label: "Peace & Calm" },
  { bookId: "colossians", chapter: 3, verse: 15, category: "peace", label: "Peace & Calm" },

  // Wisdom & Life
  { bookId: "psalms", chapter: 1, verse: 1, category: "wisdom", label: "Wisdom & Life" },
  { bookId: "psalms", chapter: 1, verse: 2, category: "wisdom", label: "Wisdom & Life" },
  { bookId: "psalms", chapter: 19, verse: 14, category: "wisdom", label: "Wisdom & Life" },
  { bookId: "psalms", chapter: 139, verse: 23, category: "wisdom", label: "Wisdom & Life" },
  { bookId: "proverbs", chapter: 3, verse: 3, category: "wisdom", label: "Wisdom & Life" },
  { bookId: "proverbs", chapter: 3, verse: 5, category: "wisdom", label: "Wisdom & Life" },
  { bookId: "proverbs", chapter: 3, verse: 6, category: "wisdom", label: "Wisdom & Life" },
  { bookId: "proverbs", chapter: 3, verse: 13, category: "wisdom", label: "Wisdom & Life" },
  { bookId: "micah", chapter: 6, verse: 8, category: "wisdom", label: "Wisdom & Life" },
  { bookId: "matthew", chapter: 5, verse: 8, category: "wisdom", label: "Wisdom & Life" },
  { bookId: "matthew", chapter: 5, verse: 9, category: "wisdom", label: "Wisdom & Life" },
  { bookId: "matthew", chapter: 5, verse: 14, category: "wisdom", label: "Wisdom & Life" },
  { bookId: "matthew", chapter: 5, verse: 16, category: "wisdom", label: "Wisdom & Life" },
  { bookId: "matthew", chapter: 6, verse: 21, category: "wisdom", label: "Wisdom & Life" },
  { bookId: "matthew", chapter: 6, verse: 33, category: "wisdom", label: "Wisdom & Life" },
  { bookId: "matthew", chapter: 7, verse: 7, category: "wisdom", label: "Wisdom & Life" },
  { bookId: "matthew", chapter: 7, verse: 12, category: "wisdom", label: "Wisdom & Life" },
  { bookId: "romans", chapter: 12, verse: 2, category: "wisdom", label: "Wisdom & Life" },
  { bookId: "romans", chapter: 12, verse: 12, category: "wisdom", label: "Wisdom & Life" },
  { bookId: "romans", chapter: 12, verse: 21, category: "wisdom", label: "Wisdom & Life" },
  { bookId: "philippians", chapter: 4, verse: 8, category: "wisdom", label: "Wisdom & Life" },
  { bookId: "colossians", chapter: 3, verse: 17, category: "wisdom", label: "Wisdom & Life" },
  { bookId: "colossians", chapter: 3, verse: 23, category: "wisdom", label: "Wisdom & Life" },
  { bookId: "james", chapter: 1, verse: 5, category: "wisdom", label: "Wisdom & Life" },
  { bookId: "james", chapter: 1, verse: 17, category: "wisdom", label: "Wisdom & Life" },
  { bookId: "james", chapter: 1, verse: 19, category: "wisdom", label: "Wisdom & Life" },

  // Faith, Love & Hope
  { bookId: "isaiah", chapter: 40, verse: 31, category: "faith", label: "Faith & Love" },
  { bookId: "isaiah", chapter: 55, verse: 1, category: "faith", label: "Faith & Love" },
  { bookId: "jeremiah", chapter: 29, verse: 11, category: "faith", label: "Faith & Love" },
  { bookId: "jeremiah", chapter: 29, verse: 13, category: "faith", label: "Faith & Love" },
  { bookId: "john", chapter: 1, verse: 9, category: "faith", label: "Faith & Love" },
  { bookId: "john", chapter: 3, verse: 16, category: "faith", label: "Faith & Love" },
  { bookId: "john", chapter: 3, verse: 17, category: "faith", label: "Faith & Love" },
  { bookId: "john", chapter: 10, verse: 10, category: "faith", label: "Faith & Love" },
  { bookId: "john", chapter: 10, verse: 11, category: "faith", label: "Faith & Love" },
  { bookId: "john", chapter: 14, verse: 6, category: "faith", label: "Faith & Love" },
  { bookId: "john", chapter: 15, verse: 5, category: "faith", label: "Faith & Love" },
  { bookId: "john", chapter: 15, verse: 12, category: "faith", label: "Faith & Love" },
  { bookId: "romans", chapter: 8, verse: 1, category: "faith", label: "Faith & Love" },
  { bookId: "romans", chapter: 8, verse: 28, category: "faith", label: "Faith & Love" },
  { bookId: "romans", chapter: 8, verse: 31, category: "faith", label: "Faith & Love" },
  { bookId: "romans", chapter: 8, verse: 38, category: "faith", label: "Faith & Love" },
  { bookId: "romans", chapter: 8, verse: 39, category: "faith", label: "Faith & Love" },
  { bookId: "1-corinthians", chapter: 13, verse: 4, category: "faith", label: "Faith & Love" },
  { bookId: "1-corinthians", chapter: 13, verse: 7, category: "faith", label: "Faith & Love" },
  { bookId: "1-corinthians", chapter: 13, verse: 13, category: "faith", label: "Faith & Love" },
  { bookId: "ephesians", chapter: 2, verse: 8, category: "faith", label: "Faith & Love" },
  { bookId: "ephesians", chapter: 3, verse: 20, category: "faith", label: "Faith & Love" },
  { bookId: "philippians", chapter: 1, verse: 6, category: "faith", label: "Faith & Love" },
  { bookId: "philippians", chapter: 2, verse: 3, category: "faith", label: "Faith & Love" },
  { bookId: "philippians", chapter: 4, verse: 4, category: "faith", label: "Faith & Love" },
  { bookId: "philippians", chapter: 4, verse: 13, category: "faith", label: "Faith & Love" },
  { bookId: "hebrews", chapter: 11, verse: 1, category: "faith", label: "Faith & Love" },
  { bookId: "hebrews", chapter: 12, verse: 1, category: "faith", label: "Faith & Love" },
  { bookId: "1-john", chapter: 4, verse: 7, category: "faith", label: "Faith & Love" },
  { bookId: "1-john", chapter: 4, verse: 8, category: "faith", label: "Faith & Love" },
  { bookId: "1-john", chapter: 4, verse: 18, category: "faith", label: "Faith & Love" },
  { bookId: "1-john", chapter: 4, verse: 19, category: "faith", label: "Faith & Love" },
  { bookId: "revelation", chapter: 21, verse: 4, category: "faith", label: "Faith & Love" },

  // Advent & Christmas
  { bookId: "isaiah", chapter: 7, verse: 14, category: "advent", label: "Advent & Christmas" },
  { bookId: "isaiah", chapter: 9, verse: 2, category: "advent", label: "Advent & Christmas" },
  { bookId: "isaiah", chapter: 9, verse: 6, category: "advent", label: "Advent & Christmas" },
  { bookId: "isaiah", chapter: 11, verse: 1, category: "advent", label: "Advent & Christmas" },
  { bookId: "micah", chapter: 5, verse: 2, category: "advent", label: "Advent & Christmas" },
  { bookId: "matthew", chapter: 1, verse: 21, category: "advent", label: "Advent & Christmas" },
  { bookId: "matthew", chapter: 1, verse: 23, category: "advent", label: "Advent & Christmas" },
  { bookId: "matthew", chapter: 2, verse: 10, category: "advent", label: "Advent & Christmas" },
  { bookId: "matthew", chapter: 2, verse: 11, category: "advent", label: "Advent & Christmas" },
  { bookId: "luke", chapter: 1, verse: 31, category: "advent", label: "Advent & Christmas" },
  { bookId: "luke", chapter: 1, verse: 46, category: "advent", label: "Advent & Christmas" },
  { bookId: "luke", chapter: 1, verse: 78, category: "advent", label: "Advent & Christmas" },
  { bookId: "luke", chapter: 2, verse: 10, category: "advent", label: "Advent & Christmas" },
  { bookId: "luke", chapter: 2, verse: 11, category: "advent", label: "Advent & Christmas" },
  { bookId: "luke", chapter: 2, verse: 14, category: "advent", label: "Advent & Christmas" },
  { bookId: "john", chapter: 1, verse: 5, category: "advent", label: "Advent & Christmas" },
  { bookId: "john", chapter: 1, verse: 14, category: "advent", label: "Advent & Christmas" },
  { bookId: "galatians", chapter: 4, verse: 4, category: "advent", label: "Advent & Christmas" },
  { bookId: "galatians", chapter: 4, verse: 5, category: "advent", label: "Advent & Christmas" },

  // Names of God
  { bookId: "genesis", chapter: 1, verse: 1, category: "names", label: "Elohim · Creator God" },
  { bookId: "genesis", chapter: 17, verse: 1, category: "names", label: "El Shaddai · God Almighty" },
  { bookId: "psalms", chapter: 8, verse: 1, category: "names", label: "Adonai · Sovereign Lord" },
  { bookId: "genesis", chapter: 14, verse: 19, category: "names", label: "El Elyon · God Most High" },
  { bookId: "genesis", chapter: 22, verse: 14, category: "names", label: "Yahweh Yireh · Provider" },
  { bookId: "exodus", chapter: 15, verse: 26, category: "names", label: "Yahweh Rapha · Healer" },
  { bookId: "exodus", chapter: 17, verse: 15, category: "names", label: "Yahweh Nissi · Banner" },
  { bookId: "judges", chapter: 6, verse: 24, category: "names", label: "Yahweh Shalom · Peace" },
  { bookId: "jeremiah", chapter: 23, verse: 6, category: "names", label: "Yahweh Tsidkenu · Righteousness" },

  // Jesus' Words & Beatitudes
  { bookId: "matthew", chapter: 5, verse: 3, category: "promises", label: "Beatitudes · Kingdom" },
  { bookId: "matthew", chapter: 5, verse: 4, category: "promises", label: "Beatitudes · Comfort" },
  { bookId: "matthew", chapter: 5, verse: 5, category: "promises", label: "Beatitudes · Meekness" },
  { bookId: "matthew", chapter: 5, verse: 6, category: "promises", label: "Beatitudes · Righteousness" },
  { bookId: "matthew", chapter: 5, verse: 7, category: "promises", label: "Beatitudes · Mercy" },
  { bookId: "matthew", chapter: 7, verse: 24, category: "promises", label: "House on the Rock" },
  { bookId: "luke", chapter: 15, verse: 7, category: "promises", label: "Joy Over One Found" },
  { bookId: "john", chapter: 4, verse: 14, category: "promises", label: "Living Water" },
  { bookId: "john", chapter: 14, verse: 1, category: "promises", label: "Heart Not Troubled" },
  { bookId: "john", chapter: 15, verse: 9, category: "promises", label: "Abide in Love" },
  { bookId: "john", chapter: 16, verse: 24, category: "promises", label: "Full Joy in Prayer" },
  { bookId: "john", chapter: 17, verse: 17, category: "promises", label: "Sanctified in Truth" },

  // Grace, Strength & Armor
  { bookId: "isaiah", chapter: 53, verse: 5, category: "grace", label: "Suffering Servant" },
  { bookId: "romans", chapter: 5, verse: 8, category: "grace", label: "Christ's Love Shown" },
  { bookId: "romans", chapter: 12, verse: 1, category: "grace", label: "Living Sacrifice" },
  { bookId: "ephesians", chapter: 2, verse: 10, category: "grace", label: "God's Workmanship" },
  { bookId: "ephesians", chapter: 6, verse: 10, category: "grace", label: "Strong in the Lord" },
  { bookId: "ephesians", chapter: 6, verse: 16, category: "grace", label: "Shield of Faith" },
  { bookId: "philippians", chapter: 2, verse: 5, category: "grace", label: "Mind of Christ" },
  { bookId: "philippians", chapter: 3, verse: 14, category: "grace", label: "Press Toward Goal" },
  { bookId: "colossians", chapter: 3, verse: 12, category: "grace", label: "Put on Compassion" },
  { bookId: "hebrews", chapter: 12, verse: 2, category: "grace", label: "Looking to Jesus" },
  { bookId: "revelation", chapter: 22, verse: 13, category: "grace", label: "Alpha & Omega" },
];

export const MOMENTS_FILTERS = [
  { id: "featured", label: "Featured Mix" },
  { id: "red-letter", label: "Jesus Spoke" },
  { id: "promises", label: "Jesus' Words" },
  { id: "grace", label: "Grace & Armor" },
  { id: "names", label: "Names of God" },
  { id: "advent", label: "Advent & Christmas" },
  { id: "all", label: "All Verses" },
  { id: "creation", label: "Creation & World" },
  { id: "peace", label: "Peace & Calm" },
  { id: "wisdom", label: "Wisdom & Life" },
  { id: "faith", label: "Faith & Love" },
  { id: "psalms", label: "Psalms" },
];

function fisherYatesShuffle(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getMomentsVersePool(
  filterId = "featured",
  translationId = DEFAULT_TRANSLATION_ID
) {
  const resolvedTx = resolveTranslationId(translationId, { fallbackToDefault: true });

  if (filterId === "red-letter") {
    const redLetterList = [];
    for (const book of BIBLE_BOOKS) {
      const chMap = SAMPLE_BIBLE_CHAPTERS[book.id];
      if (!chMap) continue;
      for (const chKey of Object.keys(chMap)) {
        const chData =
          getLocalChapter(book.id, Number(chKey), resolvedTx) ||
          getLocalChapter(book.id, Number(chKey));
        if (!chData) continue;
        for (const v of chData.verses) {
          if (v.wordsOfJesus) {
            redLetterList.push({
              ...v,
              categoryLabel: "Words of Jesus",
            });
          }
        }
      }
    }
    return redLetterList;
  }

  if (filterId === "all") {
    const all = [];
    for (const book of BIBLE_BOOKS) {
      const chMap = SAMPLE_BIBLE_CHAPTERS[book.id];
      if (!chMap) continue;
      for (const chKey of Object.keys(chMap)) {
        const chData =
          getLocalChapter(book.id, Number(chKey), resolvedTx) ||
          getLocalChapter(book.id, Number(chKey));
        if (!chData) continue;
        for (const v of chData.verses) {
          all.push({
            ...v,
            categoryLabel: book.category,
          });
        }
      }
    }
    return all;
  }

  if (filterId === "psalms") {
    const psalmsList = [];
    const chMap = SAMPLE_BIBLE_CHAPTERS.psalms || {};
    for (const chKey of Object.keys(chMap)) {
      const chData =
        getLocalChapter("psalms", Number(chKey), resolvedTx) ||
        getLocalChapter("psalms", Number(chKey));
      if (!chData) continue;
      for (const v of chData.verses) {
        psalmsList.push({
          ...v,
          categoryLabel: "Psalms",
        });
      }
    }
    return psalmsList;
  }

  const indexItems =
    filterId === "featured"
      ? MOMENTS_CURATED_INDEX
      : MOMENTS_CURATED_INDEX.filter((item) => item.category === filterId);

  const resolved = [];
  for (const item of indexItems) {
    const chData =
      getLocalChapter(item.bookId, item.chapter, resolvedTx) ||
      getLocalChapter(item.bookId, item.chapter);
    if (!chData) continue;
    const found = chData.verses.find((v) => v.verse === item.verse);
    if (!found) continue;
    resolved.push({
      ...found,
      categoryLabel: item.label,
    });
  }
  return resolved;
}

export function generateShuffledMomentsBatch(
  filterId = "featured",
  batchSize = 24,
  previousLastKey = null,
  translationId = DEFAULT_TRANSLATION_ID
) {
  const pool = getMomentsVersePool(filterId, translationId);
  if (pool.length === 0) return [];

  const shuffled = fisherYatesShuffle(pool);
  if (previousLastKey && shuffled.length > 1 && shuffled[0].key === previousLastKey) {
    const swapIdx = 1 + Math.floor(Math.random() * (shuffled.length - 1));
    [shuffled[0], shuffled[swapIdx]] = [shuffled[swapIdx], shuffled[0]];
  }

  const slice = shuffled.slice(0, Math.min(batchSize, shuffled.length));
  const nonce = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  return slice.map((verse, idx) => ({
    ...verse,
    slideId: `moment:${verse.key}:${nonce}:${idx}`,
  }));
}
