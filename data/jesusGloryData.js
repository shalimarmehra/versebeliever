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

export const DAILY_NAMES_OF_JESUS = [
  {
    id: "jesus-name-yeshua",
    name: "Yeshua (Savior)",
    hebrewOrGreek: "יֵשׁוּעַ · Matthew 1:21",
    meaning: "The Lord is salvation—He rescues His people from their sins.",
    devotionLine: "Begin today remembering Jesus saves completely by grace, not by our striving.",
    channelId: "all-glory",
    bookId: "matthew",
    chapter: 1,
    verse: 21,
  },
  {
    id: "jesus-name-immanuel",
    name: "Immanuel (God With Us)",
    hebrewOrGreek: "עִמָּנוּאֵל · Isaiah 7:14 / Matthew 1:23",
    meaning: "Almighty God stepped personally into our dust, grief, and daily footsteps.",
    devotionLine: "You never walk into a single conversation or trial alone today—Jesus is with you.",
    channelId: "prophecy",
    bookId: "matthew",
    chapter: 1,
    verse: 23,
  },
  {
    id: "jesus-name-eternal-word",
    name: "The Living Word (Logos)",
    hebrewOrGreek: "ὁ Λόγος · John 1:14",
    meaning: "The eternal Creator Word took on human flesh full of steadfast grace and truth.",
    devotionLine: "When voices around you feel loud or confusing, anchor your heart in Christ the Word.",
    channelId: "i-am",
    bookId: "john",
    chapter: 1,
    verse: 14,
  },
  {
    id: "jesus-name-lamb",
    name: "Lamb of God",
    hebrewOrGreek: "Ἀμνὸς τοῦ Θεοῦ · John 1:29",
    meaning: "God's spotless Passover Lamb who carries away the sin of the whole world.",
    devotionLine: "Rest cleanly in what His cross already finished—guilt has no claim over those in Christ.",
    channelId: "cross-risen",
    bookId: "john",
    chapter: 1,
    verse: 29,
  },
  {
    id: "jesus-name-good-shepherd",
    name: "Good Shepherd",
    hebrewOrGreek: "Ὁ Ποιμὴν ὁ Καλός · John 10:11",
    meaning: "He calls each sheep by name, walks ahead of them, and lays down His own life.",
    devotionLine: "Listen for His gentle voice today; the Good Shepherd knows every steep path ahead of you.",
    channelId: "i-am",
    bookId: "john",
    chapter: 10,
    verse: 11,
  },
  {
    id: "jesus-name-way-truth-life",
    name: "The Way, Truth & Life",
    hebrewOrGreek: "Ἡ Ὁδὸς καὶ ἡ Ἀλήθεια · John 14:6",
    meaning: "Not merely a teacher pointing afar—Jesus Himself is our open bridge to the Father.",
    devotionLine: "Come boldly to God through Jesus; He is the living Door welcoming you home.",
    channelId: "jesus-spoke",
    bookId: "john",
    chapter: 14,
    verse: 6,
  },
  {
    id: "jesus-name-true-vine",
    name: "The True Vine",
    hebrewOrGreek: "Ἡ Ἄμπελος ἡ Ἀληθινή · John 15:5",
    meaning: "Every lasting fruit of love, peace, and endurance flows out of abiding closely in Him.",
    devotionLine: "Pause and abide—branches don't strain to bear fruit; they stay joined to the Vine.",
    channelId: "jesus-spoke",
    bookId: "john",
    chapter: 15,
    verse: 5,
  },
  {
    id: "jesus-name-prince-of-peace",
    name: "Prince of Peace",
    hebrewOrGreek: "שַׂר־שָׁלוֹם · Isaiah 9:6",
    meaning: "He reigns over anxious storms with wholeness that the world cannot give or steal.",
    devotionLine: "Hand every restless burden to Christ—His peace guards both mind and heart today.",
    channelId: "prophecy",
    bookId: "isaiah",
    chapter: 9,
    verse: 6,
  },
  {
    id: "jesus-name-chief-cornerstone",
    name: "Chief Cornerstone",
    hebrewOrGreek: "Ἀκρογωνιαῖος · Ephesians 2:20",
    meaning: "Rejected by human pride yet chosen by God as the unshakeable foundation of His church.",
    devotionLine: "Build every decision today upon Christ's faithful word—storms cannot move His foundation.",
    channelId: "all-glory",
    bookId: "ephesians",
    chapter: 2,
    verse: 20,
  },
  {
    id: "jesus-name-lord-above-all",
    name: "Lord Above Every Name",
    hebrewOrGreek: "Κύριος · Philippians 2:9–11",
    meaning: "Because He humbled Himself to Calvary, every knee in heaven and earth bows at Jesus' name.",
    devotionLine: "Speak the name of Jesus with reverence and praise today—He rules above every power.",
    channelId: "all-glory",
    bookId: "philippians",
    chapter: 2,
    verse: 9,
    endVerse: 11,
  },
  {
    id: "jesus-name-perfecter",
    name: "Author & Perfecter of Faith",
    hebrewOrGreek: "Ἀρχηγός · Hebrews 12:2",
    meaning: "He started your faith and faithfully carries it all the way across the finish line.",
    devotionLine: "Fix your eyes off past stumbles and look upward to Jesus, who joyfully leads you forward.",
    channelId: "cross-risen",
    bookId: "hebrews",
    chapter: 12,
    verse: 2,
  },
  {
    id: "jesus-name-suffering-servant",
    name: "Our Healer & Sin-Bearer",
    hebrewOrGreek: "עֶבֶד יְהוָה · Isaiah 53:5",
    meaning: "Wounded for our rebellion, crushed for our iniquities—by His stripes we are made whole.",
    devotionLine: "Thank Jesus specifically today for every scar He willingly accepted for your healing.",
    channelId: "prophecy",
    bookId: "isaiah",
    chapter: 53,
    verse: 5,
  },
  {
    id: "jesus-name-eternal-shepherd-king",
    name: "Ruler from Eternity",
    hebrewOrGreek: "מֹשֵׁל בְּיִשְׂרָאֵל · Micah 5:2",
    meaning: "Born humbly in Bethlehem yet His goings forth are from everlasting days of eternity.",
    devotionLine: "Nothing you face surprises the Eternal King whose timeline spans eternity past to future.",
    channelId: "prophecy",
    bookId: "micah",
    chapter: 5,
    verse: 2,
  },
  {
    id: "jesus-name-morning-star",
    name: "Bright Morning Star",
    hebrewOrGreek: "Ἀστὴρ ὁ Λαμπρὸς · Revelation 22:16",
    meaning: "The shining dawn announcing God's eternal morning where night and weeping are no more.",
    devotionLine: "Even before dawn breaks over hard seasons, Christ the Morning Star guarantees coming day.",
    channelId: "i-am",
    bookId: "revelation",
    chapter: 22,
    verse: 16,
  },
];

export function getDailyJesusName(date = new Date(), { utc = false } = {}) {
  const year = utc ? date.getUTCFullYear() : date.getFullYear();
  const month = utc ? date.getUTCMonth() : date.getMonth();
  const day = utc ? date.getUTCDate() : date.getDate();
  const dayNumber = Math.floor(Date.UTC(year, month, day) / 86400000);
  const idx =
    ((dayNumber % DAILY_NAMES_OF_JESUS.length) + DAILY_NAMES_OF_JESUS.length) %
    DAILY_NAMES_OF_JESUS.length;
  return DAILY_NAMES_OF_JESUS[idx] || DAILY_NAMES_OF_JESUS[0];
}

export const JOHNS_SEVEN_SIGNS = [
  {
    id: "sign-1-cana",
    signNumber: 1,
    signTitle: "Water Turned to Vintage Wine",
    signSpec: { bookId: "john", chapter: 2, verse: 11 },
    signRefLabel: "John 2:11",
    iAmTitle: "Manifested Glory & New Covenant Joy",
    iAmSpec: { bookId: "john", chapter: 1, verse: 14 },
    iAmRefLabel: "John 1:14",
    worshipReflection:
      "Empty ritual stone jars become overflowing celebration wine—Jesus brings living joy where religion ran dry.",
    prayerPrompt:
      "Lord Jesus, turn every dry, ordinary corner of my life today into fresh praise that reveals Your glory.",
  },
  {
    id: "sign-2-official-son",
    signNumber: 2,
    signTitle: "Healing the Royal Official's Son at a Distance",
    signSpec: { bookId: "john", chapter: 4, verse: 50, endVerse: 53 },
    signRefLabel: "John 4:50–53",
    iAmTitle: "His Spoken Word Restores Life Instantly",
    iAmSpec: { bookId: "john", chapter: 4, verse: 14 },
    iAmRefLabel: "John 4:14",
    worshipReflection:
      "Distance cannot limit Jesus' mercy—the exact hour He speaks 'Your son lives,' fever obeys from miles away.",
    prayerPrompt:
      "Jesus, I trust Your spoken word over loved ones near and far today; speak peace and healing.",
  },
  {
    id: "sign-3-bethesda",
    signNumber: 3,
    signTitle: "Healing at Bethesda After 38 Years",
    signSpec: { bookId: "john", chapter: 5, verse: 8, endVerse: 9 },
    signRefLabel: "John 5:8–9",
    iAmTitle: "One With the Father Who Always Works Mercy",
    iAmSpec: { bookId: "john", chapter: 5, verse: 24 },
    iAmRefLabel: "John 5:24",
    worshipReflection:
      "Where crowds stepped past a helpless invalid for decades, Jesus stepped right toward him with rising power.",
    prayerPrompt:
      "Lord Jesus, lift every long-standing weakness and help me hear Your call to rise and walk faithfully.",
  },
  {
    id: "sign-4-bread",
    signNumber: 4,
    signTitle: "Feeding 5,000 From Five Barley Loaves",
    signSpec: { bookId: "john", chapter: 6, verse: 11, endVerse: 13 },
    signRefLabel: "John 6:11–13",
    iAmTitle: 'I AM the Bread of Life ("Whoever comes shall never hunger")',
    iAmSpec: { bookId: "john", chapter: 6, verse: 35 },
    iAmRefLabel: "John 6:35",
    worshipReflection:
      "First filling hungry bodies on a hillside, Jesus points deeper to Himself—true heavenly bread for hungry souls.",
    prayerPrompt:
      "Jesus, Bread of Life, satisfy my deepest hunger with Your presence instead of passing distractions.",
  },
  {
    id: "sign-5-sea",
    signNumber: 5,
    signTitle: "Walking Across Stormy Waves at Night",
    signSpec: { bookId: "john", chapter: 6, verse: 19, endVerse: 21 },
    signRefLabel: "John 6:19–21",
    iAmTitle: 'I AM ("Egō Eimi — Do Not Be Afraid!")',
    iAmSpec: { bookId: "john", chapter: 14, verse: 27 },
    iAmRefLabel: "John 14:27",
    worshipReflection:
      "Walking atop roaring waves at 3am, Jesus speaks God's covenant 'I AM' name and brings their boat safely ashore.",
    prayerPrompt:
      "Lord Jesus, ruler of wind and waves, step into every turbulent storm around me and quiet fear.",
  },
  {
    id: "sign-6-blind-man",
    signNumber: 6,
    signTitle: "Sight Given to Man Born Blind",
    signSpec: { bookId: "john", chapter: 9, verse: 5, endVerse: 7 },
    signRefLabel: "John 9:5–7",
    iAmTitle: "I AM the Light of the World",
    iAmSpec: { bookId: "john", chapter: 1, verse: 5 },
    iAmRefLabel: "John 1:5",
    worshipReflection:
      "Light shines where darkness existed from birth—opening eyes first physically and then in worship at Jesus' feet.",
    prayerPrompt:
      "Jesus, Light of the World, open my eyes wider today to see Your truth clearly and worship joyfully.",
  },
  {
    id: "sign-7-lazarus",
    signNumber: 7,
    signTitle: "Calling Lazarus Out After Four Days",
    signSpec: { bookId: "john", chapter: 11, verse: 43, endVerse: 44 },
    signRefLabel: "John 11:43–44",
    iAmTitle: "I AM the Resurrection and the Life",
    iAmSpec: { bookId: "john", chapter: 11, verse: 25, endVerse: 26 },
    iAmRefLabel: "John 11:25–26",
    worshipReflection:
      "Jesus wept honestly beside a grave—then commanded death itself to let go, foreshadowing His own empty tomb.",
    prayerPrompt:
      "Risen Lord Jesus, Resurrection and the Life, thank You for conquering sin and death forever. Amen!",
  },
];

export const JESUS_REEL_CHANNELS = [
  {
    id: "all-glory",
    label: "All Glory",
    subtitle: "Christ-Hymns, Exaltation & Kingdom Glory",
  },
  {
    id: "jesus-spoke",
    label: "Jesus Spoke",
    subtitle: "Direct Red-Letter Words of Jesus (EN + हिन्दी)",
  },
  {
    id: "i-am",
    label: '"I AM" & Names',
    subtitle: "Divine Titles & Self-Revelations of Christ",
  },
  {
    id: "cross-risen",
    label: "Cross & Risen",
    subtitle: "7 Words on Calvary & Empty Tomb Victory",
  },
  {
    id: "prophecy",
    label: "Prophecy",
    subtitle: "Old Testament Promises Fulfilled in Jesus",
  },
];

export function buildPrayBackToJesusTemplate({
  reference = "",
  text = "",
  jesusTitle = "Lord Jesus Christ",
  prayerPrompt = "",
} = {}) {
  const cleanTitle = String(jesusTitle || "Lord Jesus Christ").trim();
  const cleanRef = String(reference || "").trim();
  const cleanPrompt = String(prayerPrompt || "").trim();
  const snippet = text
    ? `Reflecting on Your word in ${cleanRef || "Scripture"}: "${String(text).slice(0, 180)}${
        String(text).length > 180 ? "…" : ""
      }"`
    : `Lifting up Your name ${cleanTitle} from ${cleanRef || "Scripture"}.`;

  return {
    title: cleanRef
      ? `Glory to ${cleanTitle} (${cleanRef})`
      : `Praise to ${cleanTitle}`,
    details: cleanPrompt
      ? `${cleanPrompt}\n\n${snippet}\n\nAll glory, honor, and thanks belong to You, Jesus. Amen.`
      : `${snippet}\n\nLord Jesus Christ, thank You for revealing Your heart here. Glorify Your name in my life today. Amen.`,
    category: "praise",
    anchorRef: cleanRef,
  };
}
