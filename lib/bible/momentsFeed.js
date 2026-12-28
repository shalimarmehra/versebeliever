import { BIBLE_BOOKS } from "@/data/bibleBooks";
import { getHindiBookName } from "@/data/hindiBookNames";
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
  {
    id: "featured",
    label: "Featured Mix",
    group: "featured",
    subtitle: "Curated promises & timeless anchors",
  },
  {
    id: "red-letter",
    label: "Jesus Spoke",
    group: "jesus",
    subtitle: "Red-letter words spoken by Christ",
  },
  {
    id: "promises",
    label: "Jesus' Words",
    group: "jesus",
    subtitle: "Beatitudes, Rock & Living Water",
  },
  {
    id: "grace",
    label: "Grace & Armor",
    group: "jesus",
    subtitle: "Cross, strength & spiritual armor",
  },
  {
    id: "names",
    label: "Names of God",
    group: "topics",
    subtitle: "Elohim, Yahweh Yireh, Rapha, Shalom…",
  },
  {
    id: "all",
    label: "All Verses",
    group: "scripture",
    subtitle: "Entire bundled Scripture stream",
  },
  {
    id: "creation",
    label: "Creation & World",
    group: "topics",
    subtitle: "Genesis, heavens & Creator's handiwork",
  },
  {
    id: "peace",
    label: "Peace & Calm",
    group: "topics",
    subtitle: "Comfort for anxious or weary hearts",
  },
  {
    id: "wisdom",
    label: "Wisdom & Life",
    group: "topics",
    subtitle: "Proverbs, Sermon & daily counsel",
  },
  {
    id: "faith",
    label: "Faith & Love",
    group: "topics",
    subtitle: "Trust, hope & sacrificial love",
  },
  {
    id: "psalms",
    label: "Psalms",
    group: "scripture",
    subtitle: "Songs of praise, refuge & prayer",
  },
  {
    id: "nt",
    label: "New Testament",
    group: "scripture",
    subtitle: "Gospels, Epistles & Revelation",
  },
  {
    id: "ot",
    label: "Old Testament",
    group: "scripture",
    subtitle: "Law, Prophets & Writings",
  },
];

const BIBLE_BOOKS_BY_ID = new Map(BIBLE_BOOKS.map((b) => [b.id, b]));
const STATIC_FILTER_IDS = new Set([...MOMENTS_FILTERS.map((f) => f.id), "saved", "liked"]);

export function isValidMomentsFilterId(filterId) {
  if (!filterId || typeof filterId !== "string") return false;
  if (STATIC_FILTER_IDS.has(filterId)) return true;
  if (filterId.startsWith("book:")) {
    const bookId = filterId.slice(5);
    return Boolean(SAMPLE_BIBLE_CHAPTERS[bookId] && BIBLE_BOOKS_BY_ID.has(bookId));
  }
  return false;
}

export function getMomentsFilterLabel(filterId) {
  if (!filterId) return "Featured Mix";
  if (filterId === "liked") return "Liked Moments";
  if (filterId === "saved") return "Saved Verses";
  if (filterId.startsWith("book:")) {
    const bookId = filterId.slice(5);
    const book = BIBLE_BOOKS_BY_ID.get(bookId);
    if (book) return book.name;
  }
  const found = MOMENTS_FILTERS.find((f) => f.id === filterId);
  return found ? found.label : "Featured Mix";
}

function collectTestamentOrBookPool(predicate, resolvedTx, labelResolver) {
  const list = [];
  for (const book of BIBLE_BOOKS) {
    if (!predicate(book)) continue;
    const chMap = SAMPLE_BIBLE_CHAPTERS[book.id];
    if (!chMap) continue;
    for (const chKey of Object.keys(chMap)) {
      const chData =
        getLocalChapter(book.id, Number(chKey), resolvedTx) ||
        getLocalChapter(book.id, Number(chKey));
      if (!chData) continue;
      for (const v of chData.verses) {
        list.push({
          ...v,
          categoryLabel: labelResolver(book, v),
        });
      }
    }
  }
  return list;
}

export function filterVersesBySearchQuery(verses, searchQuery = "") {
  const clean = String(searchQuery || "").trim().toLowerCase();
  if (!clean || !Array.isArray(verses)) return verses || [];

  const tokens = clean.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return verses;

  return verses.filter((v) => {
    const hindiBook = v.bookId ? getHindiBookName(v.bookId).name : "";
    const haystack = `${v.text || ""} ${v.reference || ""} ${v.bookName || ""} ${hindiBook} ${
      v.categoryLabel || ""
    }`.toLowerCase();
    return tokens.every((tok) => haystack.includes(tok));
  });
}

let cachedBookOptions = null;

export function getMomentsBookOptions() {
  if (cachedBookOptions) return cachedBookOptions;
  const list = [];
  for (const book of BIBLE_BOOKS) {
    const chMap = SAMPLE_BIBLE_CHAPTERS[book.id];
    if (!chMap) continue;
    let verseCount = 0;
    for (const chKey of Object.keys(chMap)) {
      const chData = getLocalChapter(book.id, Number(chKey));
      if (chData?.verses?.length) {
        verseCount += chData.verses.length;
      }
    }
    if (verseCount > 0) {
      const hindi = getHindiBookName(book.id);
      list.push({
        id: book.id,
        name: book.name,
        shortName: book.shortName || book.name,
        hindiName: hindi?.name || "",
        testament: book.testament,
        verseCount,
      });
    }
  }
  cachedBookOptions = list;
  return list;
}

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
  translationId = DEFAULT_TRANSLATION_ID,
  searchQuery = ""
) {
  const resolvedTx = resolveTranslationId(translationId, { fallbackToDefault: true });
  let basePool = [];

  if (typeof filterId === "string" && filterId.startsWith("book:")) {
    const targetBookId = filterId.slice(5);
    basePool = collectTestamentOrBookPool(
      (book) => book.id === targetBookId,
      resolvedTx,
      (book) => book.name
    );
    return filterVersesBySearchQuery(basePool, searchQuery);
  }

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
    return filterVersesBySearchQuery(redLetterList, searchQuery);
  }

  if (filterId === "all") {
    basePool = collectTestamentOrBookPool(
      () => true,
      resolvedTx,
      (book) => book.category
    );
    return filterVersesBySearchQuery(basePool, searchQuery);
  }

  if (filterId === "ot") {
    basePool = collectTestamentOrBookPool(
      (book) => book.testament === "old",
      resolvedTx,
      (book) => book.name
    );
    return filterVersesBySearchQuery(basePool, searchQuery);
  }

  if (filterId === "nt") {
    basePool = collectTestamentOrBookPool(
      (book) => book.testament === "new",
      resolvedTx,
      (book) => book.name
    );
    return filterVersesBySearchQuery(basePool, searchQuery);
  }

  if (filterId === "psalms") {
    basePool = collectTestamentOrBookPool(
      (book) => book.id === "psalms",
      resolvedTx,
      () => "Psalms"
    );
    return filterVersesBySearchQuery(basePool, searchQuery);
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
  return filterVersesBySearchQuery(resolved, searchQuery);
}

export function getMomentsFilterCounts(translationId = DEFAULT_TRANSLATION_ID) {
  const counts = {};
  for (const f of MOMENTS_FILTERS) {
    counts[f.id] = getMomentsVersePool(f.id, translationId).length;
  }
  return counts;
}

export function generateShuffledMomentsBatch(
  filterId = "featured",
  batchSize = 24,
  previousLastKey = null,
  translationId = DEFAULT_TRANSLATION_ID,
  searchQuery = ""
) {
  const pool = getMomentsVersePool(filterId, translationId, searchQuery);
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
