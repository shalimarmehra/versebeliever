/**
 * Christ-Centered Scripture Collections to Glorify the Name of Jesus:
 * - Exalted Name & Christ-Hymn Passages (bundled locally for offline + bilingual access)
 * - The 7 Last Words of Jesus on the Cross
 * - Post-Resurrection Appearances & Ascension Commission
 * - Jesus Prayer Anchor Titles & Chapter Closing Doxologies
 */

export const JESUS_EXALTED_PASSAGES = [
  {
    id: "name-above-all",
    title: "The Name Above Every Name",
    jesusTitle: "Lord of All Glory",
    category: "exaltation",
    bookId: "philippians",
    chapter: 2,
    verse: 9,
    endVerse: 11,
    meaning:
      "After humbling Himself unto the cross, the Father exalted Jesus so every knee bows and every tongue confesses He is Lord.",
  },
  {
    id: "yeshua-saves",
    title: "Jesus — He Saves His People",
    jesusTitle: "Yeshua (Savior)",
    category: "salvation",
    bookId: "matthew",
    chapter: 1,
    verse: 21,
    meaning:
      "His very name declares His mission: not merely offering good advice, but rescuing His people from their sins.",
  },
  {
    id: "word-made-flesh",
    title: "Full of Grace and Truth",
    jesusTitle: "The Eternal Word",
    category: "deity",
    bookId: "john",
    chapter: 1,
    verse: 14,
    meaning:
      "The eternal Word who spoke galaxies into existence pitched His tent among humanity so we could behold His glory firsthand.",
  },
  {
    id: "way-truth-life",
    title: "The Way, The Truth, The Life",
    jesusTitle: "Mediator to the Father",
    category: "salvation",
    bookId: "john",
    chapter: 14,
    verse: 6,
    meaning:
      "Jesus does not merely show a distant trail—He personally IS our reconciliation to God the Father.",
  },
  {
    id: "prince-of-peace",
    title: "Wonderful Counselor, Mighty God",
    jesusTitle: "Prince of Peace",
    category: "exaltation",
    bookId: "isaiah",
    chapter: 9,
    verse: 6,
    meaning:
      "Foretold 700 years before Bethlehem—the Child born is everlasting Father, mighty God, and never-ending King of peace.",
  },
  {
    id: "pierced-for-us",
    title: "By His Wounds We Are Healed",
    jesusTitle: "Suffering Servant",
    category: "cross",
    bookId: "isaiah",
    chapter: 53,
    verse: 5,
    meaning:
      "Every stripe and piercing carried the penalty rightly ours so peace and spiritual wholeness flow freely to believers.",
  },
  {
    id: "author-perfecter",
    title: "Looking Unto Jesus",
    jesusTitle: "Founder & Perfecter of Faith",
    category: "exaltation",
    bookId: "hebrews",
    chapter: 12,
    verse: 2,
    meaning:
      "He endured the cross despising its shame for the joy ahead, now seated beside the throne of God cheering our race home.",
  },
  {
    id: "alpha-omega",
    title: "The First and The Last",
    jesusTitle: "Alpha & Omega",
    category: "deity",
    bookId: "revelation",
    chapter: 22,
    verse: 13,
    meaning:
      "Before creation began and after tears are wiped away forever, Jesus Christ reigns eternally unchanged.",
  },
];

export const SEVEN_WORDS_FROM_CROSS = [
  {
    id: "cross-word-1",
    order: 1,
    word: "Father, Forgive Them",
    theme: "Mercy for Enemies",
    summary:
      "While soldiers hammered nails, Jesus' first spoken act on Calvary was interceding for forgiveness over ignorant mockers.",
    passageSpec: { bookId: "luke", chapter: 23, verse: 34 },
  },
  {
    id: "cross-word-2",
    order: 2,
    word: "Today With Me in Paradise",
    theme: "Instant Grace for the Penitent",
    summary:
      "A dying criminal with empty hands receives eternal assurance based solely on trusting Jesus as King.",
    passageSpec: { bookId: "luke", chapter: 23, verse: 43 },
  },
  {
    id: "cross-word-3",
    order: 3,
    word: "Woman, Behold Your Son",
    theme: "Tender Shepherd Care",
    summary:
      "Even while bearing the sin of the world, Jesus thoughtfully arranges loving care for His grieving mother Mary through John.",
    passageSpec: { bookId: "john", chapter: 19, verse: 26, endVerse: 27 },
  },
  {
    id: "cross-word-4",
    order: 4,
    word: "My God, Why Have You Forsaken Me?",
    theme: "Bearing Sin's Isolation (Psalm 22)",
    summary:
      "Jesus prays Psalm 22:1 aloud in darkness, drinking the bitter cup of separation so believers will never be forsaken.",
    passageSpec: { bookId: "matthew", chapter: 27, verse: 46 },
  },
  {
    id: "cross-word-5",
    order: 5,
    word: "I Thirst",
    theme: "True Humanity & Living Water",
    summary:
      "The Maker of rivers endures genuine physical agony to fulfill Psalm 69:21 and quench our spiritual thirst forever.",
    passageSpec: { bookId: "john", chapter: 19, verse: 28 },
  },
  {
    id: "cross-word-6",
    order: 6,
    word: "It Is Finished (Tetelestai)",
    theme: "Paid in Full",
    summary:
      "Not a sigh of defeat—the ancient merchant stamp 'Paid in Full!' announcing salvation's debt completely settled.",
    passageSpec: { bookId: "john", chapter: 19, verse: 30 },
  },
  {
    id: "cross-word-7",
    order: 7,
    word: "Into Your Hands I Commit My Spirit",
    theme: "Peaceful Surrender to the Father",
    summary:
      "Praying Psalm 31:5, Jesus willingly yields His breath in unbroken trust right before the temple veil tears top to bottom.",
    passageSpec: { bookId: "luke", chapter: 23, verse: 46 },
  },
];

export const RESURRECTION_APPEARANCES = [
  {
    id: "risen-mary",
    order: 1,
    title: "Called by Name in the Garden",
    summary:
      "Through tears, Mary Magdalene recognizes her risen Teacher the instant Jesus speaks her name—'Mary!'",
    passageSpec: { bookId: "john", chapter: 20, verse: 16, endVerse: 18 },
  },
  {
    id: "risen-emmaus",
    order: 2,
    title: "Hearts Burning on the Emmaus Road",
    summary:
      "Beginning from Moses and all the Prophets, the risen Christ unveils how every Scripture points to His suffering and glory.",
    passageSpec: { bookId: "luke", chapter: 24, verse: 27 },
  },
  {
    id: "risen-peace",
    order: 3,
    title: "Peace Be to You & Scars Shown",
    summary:
      "Behind locked doors of fear, Jesus breathes peace and turns frightened disciples into joyful Spirit-sent witnesses.",
    passageSpec: { bookId: "john", chapter: 20, verse: 19, endVerse: 21 },
  },
  {
    id: "risen-thomas",
    order: 4,
    title: "My Lord and My God!",
    summary:
      "Jesus gently meets Thomas' honest doubt and blesses every future generation who believes without seeing.",
    passageSpec: { bookId: "john", chapter: 20, verse: 28, endVerse: 29 },
  },
  {
    id: "risen-commission",
    order: 5,
    title: "All Authority — Always With You",
    summary:
      "Risen with all authority in heaven and on earth, Jesus sends His church across nations promising His daily presence.",
    passageSpec: { bookId: "matthew", chapter: 28, verse: 18, endVerse: 20 },
  },
];

export const JESUS_PRAYER_TITLES = [
  {
    id: "jesus-shepherd",
    name: "Jesus, Good Shepherd",
    meaning: "Lays down His life & leads gently (Psalm 23 / John 10)",
    anchorRef: "John 10:11",
  },
  {
    id: "jesus-high-priest",
    name: "Jesus, Great High Priest",
    meaning: "Sympathizes with weakness at the throne of grace",
    anchorRef: "Hebrews 4:15-16",
  },
  {
    id: "jesus-prince-peace",
    name: "Jesus, Prince of Peace",
    meaning: "Calms anxious hearts with His own peace",
    anchorRef: "John 14:27",
  },
  {
    id: "jesus-healer",
    name: "Jesus, Healer & Rest-Giver",
    meaning: "Gives rest to the weary and heavy-laden",
    anchorRef: "Matthew 11:28",
  },
  {
    id: "jesus-advocate",
    name: "Jesus, Righteous Advocate",
    meaning: "Speaks to the Father in our defense with mercy",
    anchorRef: "1 John 2:1",
  },
  {
    id: "jesus-light",
    name: "Jesus, Light of the World",
    meaning: "Guides out of darkness into life",
    anchorRef: "John 8:12",
  },
];

export const CHAPTER_DOXOLOGIES = [
  {
    id: "dox-ephesians",
    bookId: "ephesians",
    chapter: 3,
    verse: 20,
    endVerse: 21,
    reference: "Ephesians 3:20–21",
    praiseLine: "To Him be glory in the church and in Christ Jesus throughout all generations forever!",
  },
  {
    id: "dox-romans",
    bookId: "romans",
    chapter: 11,
    verse: 36,
    reference: "Romans 11:36",
    praiseLine: "For of Him, and through Him, and to Him, are all things. To Him be the glory forever! Amen.",
  },
  {
    id: "dox-jude",
    bookId: "jude",
    chapter: 1,
    verse: 24,
    endVerse: 25,
    reference: "Jude 1:24–25",
    praiseLine: "To God our Savior, through Jesus Christ our Lord, be glory and majesty forevermore!",
  },
  {
    id: "dox-psalm100",
    bookId: "psalms",
    chapter: 100,
    verse: 5,
    reference: "Psalm 100:5",
    praiseLine: "For Yahweh is good; His loving kindness endures forever, His faithfulness to all generations.",
  },
];
