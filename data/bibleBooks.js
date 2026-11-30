/**
 * Complete 66-book Protestant canon metadata with canonical VerseFlow slugs
 * and verified USFM / Free Use Bible API identifiers (apiId).
 */

export const BIBLE_BOOKS = [
  // Old Testament (39)
  { id: "genesis", apiId: "GEN", order: 1, name: "Genesis", shortName: "Gen", testament: "old", category: "Law", chapters: 50 },
  { id: "exodus", apiId: "EXO", order: 2, name: "Exodus", shortName: "Exod", testament: "old", category: "Law", chapters: 40 },
  { id: "leviticus", apiId: "LEV", order: 3, name: "Leviticus", shortName: "Lev", testament: "old", category: "Law", chapters: 27 },
  { id: "numbers", apiId: "NUM", order: 4, name: "Numbers", shortName: "Num", testament: "old", category: "Law", chapters: 36 },
  { id: "deuteronomy", apiId: "DEU", order: 5, name: "Deuteronomy", shortName: "Deut", testament: "old", category: "Law", chapters: 34 },
  { id: "joshua", apiId: "JOS", order: 6, name: "Joshua", shortName: "Josh", testament: "old", category: "History", chapters: 24 },
  { id: "judges", apiId: "JDG", order: 7, name: "Judges", shortName: "Judg", testament: "old", category: "History", chapters: 21 },
  { id: "ruth", apiId: "RUT", order: 8, name: "Ruth", shortName: "Ruth", testament: "old", category: "History", chapters: 4 },
  { id: "1-samuel", apiId: "1SA", order: 9, name: "1 Samuel", shortName: "1 Sam", testament: "old", category: "History", chapters: 31 },
  { id: "2-samuel", apiId: "2SA", order: 10, name: "2 Samuel", shortName: "2 Sam", testament: "old", category: "History", chapters: 24 },
  { id: "1-kings", apiId: "1KI", order: 11, name: "1 Kings", shortName: "1 Kgs", testament: "old", category: "History", chapters: 22 },
  { id: "2-kings", apiId: "2KI", order: 12, name: "2 Kings", shortName: "2 Kgs", testament: "old", category: "History", chapters: 25 },
  { id: "1-chronicles", apiId: "1CH", order: 13, name: "1 Chronicles", shortName: "1 Chr", testament: "old", category: "History", chapters: 29 },
  { id: "2-chronicles", apiId: "2CH", order: 14, name: "2 Chronicles", shortName: "2 Chr", testament: "old", category: "History", chapters: 36 },
  { id: "ezra", apiId: "EZR", order: 15, name: "Ezra", shortName: "Ezra", testament: "old", category: "History", chapters: 10 },
  { id: "nehemiah", apiId: "NEH", order: 16, name: "Nehemiah", shortName: "Neh", testament: "old", category: "History", chapters: 13 },
  { id: "esther", apiId: "EST", order: 17, name: "Esther", shortName: "Esth", testament: "old", category: "History", chapters: 10 },
  { id: "job", apiId: "JOB", order: 18, name: "Job", shortName: "Job", testament: "old", category: "Wisdom & Poetry", chapters: 42 },
  { id: "psalms", apiId: "PSA", order: 19, name: "Psalms", shortName: "Ps", testament: "old", category: "Wisdom & Poetry", chapters: 150 },
  { id: "proverbs", apiId: "PRO", order: 20, name: "Proverbs", shortName: "Prov", testament: "old", category: "Wisdom & Poetry", chapters: 31 },
  { id: "ecclesiastes", apiId: "ECC", order: 21, name: "Ecclesiastes", shortName: "Eccl", testament: "old", category: "Wisdom & Poetry", chapters: 12 },
  { id: "song-of-solomon", apiId: "SNG", order: 22, name: "Song of Solomon", shortName: "Song", testament: "old", category: "Wisdom & Poetry", chapters: 8 },
  { id: "isaiah", apiId: "ISA", order: 23, name: "Isaiah", shortName: "Isa", testament: "old", category: "Major Prophets", chapters: 66 },
  { id: "jeremiah", apiId: "JER", order: 24, name: "Jeremiah", shortName: "Jer", testament: "old", category: "Major Prophets", chapters: 52 },
  { id: "lamentations", apiId: "LAM", order: 25, name: "Lamentations", shortName: "Lam", testament: "old", category: "Major Prophets", chapters: 5 },
  { id: "ezekiel", apiId: "EZK", order: 26, name: "Ezekiel", shortName: "Ezek", testament: "old", category: "Major Prophets", chapters: 48 },
  { id: "daniel", apiId: "DAN", order: 27, name: "Daniel", shortName: "Dan", testament: "old", category: "Major Prophets", chapters: 12 },
  { id: "hosea", apiId: "HOS", order: 28, name: "Hosea", shortName: "Hos", testament: "old", category: "Minor Prophets", chapters: 14 },
  { id: "joel", apiId: "JOL", order: 29, name: "Joel", shortName: "Joel", testament: "old", category: "Minor Prophets", chapters: 3 },
  { id: "amos", apiId: "AMO", order: 30, name: "Amos", shortName: "Amos", testament: "old", category: "Minor Prophets", chapters: 9 },
  { id: "obadiah", apiId: "OBA", order: 31, name: "Obadiah", shortName: "Obad", testament: "old", category: "Minor Prophets", chapters: 1 },
  { id: "jonah", apiId: "JON", order: 32, name: "Jonah", shortName: "Jonah", testament: "old", category: "Minor Prophets", chapters: 4 },
  { id: "micah", apiId: "MIC", order: 33, name: "Micah", shortName: "Mic", testament: "old", category: "Minor Prophets", chapters: 7 },
  { id: "nahum", apiId: "NAM", order: 34, name: "Nahum", shortName: "Nah", testament: "old", category: "Minor Prophets", chapters: 3 },
  { id: "habakkuk", apiId: "HAB", order: 35, name: "Habakkuk", shortName: "Hab", testament: "old", category: "Minor Prophets", chapters: 3 },
  { id: "zephaniah", apiId: "ZEP", order: 36, name: "Zephaniah", shortName: "Zeph", testament: "old", category: "Minor Prophets", chapters: 3 },
  { id: "haggai", apiId: "HAG", order: 37, name: "Haggai", shortName: "Hag", testament: "old", category: "Minor Prophets", chapters: 2 },
  { id: "zechariah", apiId: "ZEC", order: 38, name: "Zechariah", shortName: "Zech", testament: "old", category: "Minor Prophets", chapters: 14 },
  { id: "malachi", apiId: "MAL", order: 39, name: "Malachi", shortName: "Mal", testament: "old", category: "Minor Prophets", chapters: 4 },

  // New Testament (27)
  { id: "matthew", apiId: "MAT", order: 40, name: "Matthew", shortName: "Matt", testament: "new", category: "Gospels", chapters: 28 },
  { id: "mark", apiId: "MRK", order: 41, name: "Mark", shortName: "Mark", testament: "new", category: "Gospels", chapters: 16 },
  { id: "luke", apiId: "LUK", order: 42, name: "Luke", shortName: "Luke", testament: "new", category: "Gospels", chapters: 24 },
  { id: "john", apiId: "JHN", order: 43, name: "John", shortName: "John", testament: "new", category: "Gospels", chapters: 21 },
  { id: "acts", apiId: "ACT", order: 44, name: "Acts", shortName: "Acts", testament: "new", category: "Acts", chapters: 28 },
  { id: "romans", apiId: "ROM", order: 45, name: "Romans", shortName: "Rom", testament: "new", category: "Pauline Epistles", chapters: 16 },
  { id: "1-corinthians", apiId: "1CO", order: 46, name: "1 Corinthians", shortName: "1 Cor", testament: "new", category: "Pauline Epistles", chapters: 16 },
  { id: "2-corinthians", apiId: "2CO", order: 47, name: "2 Corinthians", shortName: "2 Cor", testament: "new", category: "Pauline Epistles", chapters: 13 },
  { id: "galatians", apiId: "GAL", order: 48, name: "Galatians", shortName: "Gal", testament: "new", category: "Pauline Epistles", chapters: 6 },
  { id: "ephesians", apiId: "EPH", order: 49, name: "Ephesians", shortName: "Eph", testament: "new", category: "Pauline Epistles", chapters: 6 },
  { id: "philippians", apiId: "PHP", order: 50, name: "Philippians", shortName: "Phil", testament: "new", category: "Pauline Epistles", chapters: 4 },
  { id: "colossians", apiId: "COL", order: 51, name: "Colossians", shortName: "Col", testament: "new", category: "Pauline Epistles", chapters: 4 },
  { id: "1-thessalonians", apiId: "1TH", order: 52, name: "1 Thessalonians", shortName: "1 Thess", testament: "new", category: "Pauline Epistles", chapters: 5 },
  { id: "2-thessalonians", apiId: "2TH", order: 53, name: "2 Thessalonians", shortName: "2 Thess", testament: "new", category: "Pauline Epistles", chapters: 3 },
  { id: "1-timothy", apiId: "1TI", order: 54, name: "1 Timothy", shortName: "1 Tim", testament: "new", category: "Pauline Epistles", chapters: 6 },
  { id: "2-timothy", apiId: "2TI", order: 55, name: "2 Timothy", shortName: "2 Tim", testament: "new", category: "Pauline Epistles", chapters: 4 },
  { id: "titus", apiId: "TIT", order: 56, name: "Titus", shortName: "Titus", testament: "new", category: "Pauline Epistles", chapters: 3 },
  { id: "philemon", apiId: "PHM", order: 57, name: "Philemon", shortName: "Phlm", testament: "new", category: "Pauline Epistles", chapters: 1 },
  { id: "hebrews", apiId: "HEB", order: 58, name: "Hebrews", shortName: "Heb", testament: "new", category: "General Epistles", chapters: 13 },
  { id: "james", apiId: "JAS", order: 59, name: "James", shortName: "Jas", testament: "new", category: "General Epistles", chapters: 5 },
  { id: "1-peter", apiId: "1PE", order: 60, name: "1 Peter", shortName: "1 Pet", testament: "new", category: "General Epistles", chapters: 5 },
  { id: "2-peter", apiId: "2PE", order: 61, name: "2 Peter", shortName: "2 Pet", testament: "new", category: "General Epistles", chapters: 3 },
  { id: "1-john", apiId: "1JN", order: 62, name: "1 John", shortName: "1 John", testament: "new", category: "General Epistles", chapters: 5 },
  { id: "2-john", apiId: "2JN", order: 63, name: "2 John", shortName: "2 John", testament: "new", category: "General Epistles", chapters: 1 },
  { id: "3-john", apiId: "3JN", order: 64, name: "3 John", shortName: "3 John", testament: "new", category: "General Epistles", chapters: 1 },
  { id: "jude", apiId: "JUD", order: 65, name: "Jude", shortName: "Jude", testament: "new", category: "General Epistles", chapters: 1 },
  { id: "revelation", apiId: "REV", order: 66, name: "Revelation", shortName: "Rev", testament: "new", category: "Prophecy", chapters: 22 },
];

export const BIBLE_BOOK_MAP = Object.fromEntries(
  BIBLE_BOOKS.map((book) => [book.id, book])
);

export const BIBLE_BOOK_API_MAP = Object.fromEntries(
  BIBLE_BOOKS.map((book) => [book.apiId, book])
);

export const BIBLE_TRANSLATIONS = [
  {
    id: "ENGWEBP",
    shortName: "WEB",
    abbreviation: "WEB",
    name: "World English Bible",
    language: "eng",
    languageName: "English",
    license: "Public Domain",
    description: "Modern English public-domain translation based on the ASV and Hebrew/Greek texts.",
  },
];

export function getBookById(bookId) {
  if (!bookId) return null;
  const raw = String(bookId).trim();
  const upper = raw.toUpperCase();
  if (BIBLE_BOOK_API_MAP[upper]) return BIBLE_BOOK_API_MAP[upper];
  const normalized = raw.toLowerCase();
  if (BIBLE_BOOK_MAP[normalized]) return BIBLE_BOOK_MAP[normalized];
  return (
    BIBLE_BOOKS.find(
      (b) =>
        b.name.toLowerCase() === normalized ||
        b.shortName.toLowerCase() === normalized ||
        b.id === normalized.replace(/\s+/g, "-")
    ) || null
  );
}
