/**
 * Scripture-Interprets-Scripture Cross-Reference Matrix.
 * Connects key verses across OT & NT (Prophecy <-> Fulfillment, Law <-> Grace, Comfort <-> Promise).
 */

export const CROSS_REFERENCE_WEBS = [
  {
    id: "creation-eternal-word",
    theme: "Creation & The Eternal Word",
    nodes: [
      { label: "In the Beginning God Created", bookId: "genesis", chapter: 1, verse: 1 },
      { label: "In the Beginning Was the Word", bookId: "john", chapter: 1, verse: 1, endVerse: 3 },
      { label: "All Things Created Through Christ", bookId: "colossians", chapter: 1, verse: 16, endVerse: 17 },
      { label: "Worlds Framed by God's Word", bookId: "hebrews", chapter: 11, verse: 3 },
    ],
  },
  {
    id: "first-gospel-seed",
    theme: "Promise of a Deliverer",
    nodes: [
      { label: "First Promise (Protoevangelium)", bookId: "genesis", chapter: 3, verse: 15 },
      { label: "Born in Fullness of Time", bookId: "galatians", chapter: 4, verse: 4 },
      { label: "The Word Became Flesh", bookId: "john", chapter: 1, verse: 14 },
      { label: "Destroy Works of the Devil", bookId: "1-john", chapter: 3, verse: 8 },
    ],
  },
  {
    id: "i-am-exodus-christ",
    theme: "The Great I AM",
    nodes: [
      { label: "I AM WHO I AM (Burning Bush)", bookId: "exodus", chapter: 3, verse: 14 },
      { label: "The First and the Last", bookId: "isaiah", chapter: 44, verse: 6 },
      { label: "Before Abraham Was, I AM", bookId: "john", chapter: 8, verse: 58 },
      { label: "Alpha and Omega, Who Is", bookId: "revelation", chapter: 1, verse: 8 },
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
      { label: "Precious Blood Without Blemish", bookId: "1-peter", chapter: 1, verse: 19 },
    ],
  },
  {
    id: "passover-redemption",
    theme: "Passover Lamb & Redemption",
    nodes: [
      { label: "Blood Shall Be a Sign", bookId: "exodus", chapter: 12, verse: 13 },
      { label: "Christ Our Passover Sacrificed", bookId: "1-corinthians", chapter: 5, verse: 7 },
      { label: "Purchased for God by Blood", bookId: "revelation", chapter: 5, verse: 9 },
    ],
  },
  {
    id: "bread-of-life-manna",
    theme: "True Bread From Heaven",
    nodes: [
      { label: "Bread From Heaven (Manna)", bookId: "exodus", chapter: 16, verse: 4 },
      { label: "Live by Every Word of God", bookId: "deuteronomy", chapter: 8, verse: 3 },
      { label: "Jesus Answers Temptation With Word", bookId: "matthew", chapter: 4, verse: 4 },
      { label: "I AM the Bread of Life", bookId: "john", chapter: 6, verse: 35 },
    ],
  },
  {
    id: "living-water-rock",
    theme: "Living Water & Spiritual Rock",
    nodes: [
      { label: "Water From the Struck Rock", bookId: "exodus", chapter: 17, verse: 6 },
      { label: "Come to the Waters Without Money", bookId: "isaiah", chapter: 55, verse: 1 },
      { label: "Spring of Eternal Water", bookId: "john", chapter: 4, verse: 14 },
      { label: "Rivers of Living Water", bookId: "john", chapter: 7, verse: 37, endVerse: 38 },
      { label: "The Rock Was Christ", bookId: "1-corinthians", chapter: 10, verse: 4 },
    ],
  },
  {
    id: "shema-greatest-command",
    theme: "Love God With All Your Heart",
    nodes: [
      { label: "Hear O Israel (The Shema)", bookId: "deuteronomy", chapter: 6, verse: 4, endVerse: 5 },
      { label: "Greatest Commandment in Law", bookId: "matthew", chapter: 22, verse: 37, endVerse: 38 },
      { label: "He First Loved Us", bookId: "1-john", chapter: 4, verse: 19 },
    ],
  },
  {
    id: "exodus-law-love",
    theme: "Commandments & Love Fulfillment",
    nodes: [
      { label: "No Other Gods", bookId: "exodus", chapter: 20, verse: 3 },
      { label: "Love Neighbor as Yourself", bookId: "leviticus", chapter: 19, verse: 18 },
      { label: "Love Fulfills All Law", bookId: "matthew", chapter: 22, verse: 39, endVerse: 40 },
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
    id: "tabernacle-dwelling-presence",
    theme: "God Dwelling With Humanity",
    nodes: [
      { label: "Make a Sanctuary to Dwell", bookId: "exodus", chapter: 25, verse: 8 },
      { label: "Dwelt (Tabernacled) Among Us", bookId: "john", chapter: 1, verse: 14 },
      { label: "You Are God's Temple", bookId: "1-corinthians", chapter: 3, verse: 16 },
      { label: "God's Dwelling Place With People", bookId: "revelation", chapter: 21, verse: 3 },
    ],
  },
  {
    id: "davidic-throne-kingdom",
    theme: "Eternal Throne of David",
    nodes: [
      { label: "Throne Established Forever", bookId: "2-samuel", chapter: 7, verse: 16 },
      { label: "Shoot From Jesse's Stump", bookId: "isaiah", chapter: 11, verse: 1 },
      { label: "Throne of His Father David", bookId: "luke", chapter: 1, verse: 32, endVerse: 33 },
      { label: "Reign Forever and Ever", bookId: "revelation", chapter: 11, verse: 15 },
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
      { label: "He Will Not Leave Nor Forsake", bookId: "deuteronomy", chapter: 31, verse: 6 },
      { label: "Be Strong & Courageous", bookId: "joshua", chapter: 1, verse: 9 },
      { label: "God Is Our Refuge", bookId: "psalms", chapter: 46, verse: 1 },
      { label: "I Will Uphold You", bookId: "isaiah", chapter: 41, verse: 10 },
      { label: "Take Courage in Jesus", bookId: "john", chapter: 16, verse: 33 },
      { label: "Never Leave You Nor Forsake", bookId: "hebrews", chapter: 13, verse: 5 },
    ],
  },
  {
    id: "psalm2-sonship",
    theme: "My Beloved Son & King",
    nodes: [
      { label: "You Are My Son, Today Begotten", bookId: "psalms", chapter: 2, verse: 7 },
      { label: "My Beloved Son, Well Pleased", bookId: "matthew", chapter: 3, verse: 17 },
      { label: "Raised Up Jesus (Psalm 2:7)", bookId: "acts", chapter: 13, verse: 33 },
      { label: "To Which Angel Said He Son?", bookId: "hebrews", chapter: 1, verse: 5 },
    ],
  },
  {
    id: "psalm110-priest-king",
    theme: "Seated King & Melchizedek Priest",
    nodes: [
      { label: "Sit at My Right Hand", bookId: "psalms", chapter: 110, verse: 1 },
      { label: "Priest Forever Like Melchizedek", bookId: "psalms", chapter: 110, verse: 4 },
      { label: "Jesus Quotes Psalm 110", bookId: "matthew", chapter: 22, verse: 44 },
      { label: "Priest Forever (Hebrews 7)", bookId: "hebrews", chapter: 7, verse: 17 },
    ],
  },
  {
    id: "rejected-cornerstone",
    theme: "Stone the Builders Rejected",
    nodes: [
      { label: "Rejected Stone Becomes Cornerstone", bookId: "psalms", chapter: 118, verse: 22, endVerse: 23 },
      { label: "Jesus Applies Psalm 118", bookId: "matthew", chapter: 21, verse: 42 },
      { label: "Peter Declares Christ Cornerstone", bookId: "acts", chapter: 4, verse: 11 },
      { label: "Living Stone Chosen and Precious", bookId: "1-peter", chapter: 2, verse: 6, endVerse: 7 },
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
      { label: "Divided My Garments (Psalm 22:18)", bookId: "psalms", chapter: 22, verse: 18 },
      { label: "Garments Divided at Calvary", bookId: "john", chapter: 19, verse: 23, endVerse: 24 },
      { label: "Ethiopian Eunuch Reading Isaiah 53", bookId: "acts", chapter: 8, verse: 35 },
      { label: "Bore Our Sins on Tree", bookId: "1-peter", chapter: 2, verse: 24 },
    ],
  },
  {
    id: "resurrection-morning-psalm",
    theme: "Risen Over Death Forever",
    nodes: [
      { label: "Not Abandon Soul to Sheol", bookId: "psalms", chapter: 16, verse: 10 },
      { label: "Swallow Up Death Forever", bookId: "isaiah", chapter: 25, verse: 8 },
      { label: "Ransom From Power of Death", bookId: "hosea", chapter: 13, verse: 14 },
      { label: "Peter Preaches Psalm 16 Risen", bookId: "acts", chapter: 2, verse: 27 },
      { label: "I AM Resurrection and Life", bookId: "john", chapter: 11, verse: 25, endVerse: 26 },
      { label: "Death Swallowed Up in Victory", bookId: "1-corinthians", chapter: 15, verse: 54, endVerse: 55 },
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
    id: "holy-spirit-pentecost-fruit",
    theme: "Spirit Outpouring & Fruit",
    nodes: [
      { label: "Pour Out My Spirit on All Flesh", bookId: "joel", chapter: 2, verse: 28, endVerse: 29 },
      { label: "Helper Holy Spirit Promised", bookId: "john", chapter: 14, verse: 26 },
      { label: "Filled With Holy Spirit at Pentecost", bookId: "acts", chapter: 2, verse: 4 },
      { label: "Fruit of the Spirit", bookId: "galatians", chapter: 5, verse: 22, endVerse: 23 },
    ],
  },
  {
    id: "faith-over-works-grace",
    theme: "Saved by Grace Through Faith",
    nodes: [
      { label: "Righteous Live by Faith", bookId: "habakkuk", chapter: 2, verse: 4 },
      { label: "Gospel Power for Everyone Believing", bookId: "romans", chapter: 1, verse: 17 },
      { label: "All Sinned, Freely Justified", bookId: "romans", chapter: 3, verse: 23, endVerse: 24 },
      { label: "Gift of God Is Eternal Life", bookId: "romans", chapter: 6, verse: 23 },
      { label: "Grace Through Faith Gift", bookId: "ephesians", chapter: 2, verse: 8, endVerse: 9 },
      { label: "Saved According to His Mercy", bookId: "titus", chapter: 3, verse: 5 },
    ],
  },
  {
    id: "wisdom-light-path",
    theme: "Trust, Wisdom & Lamp for Steps",
    nodes: [
      { label: "Trust With All Your Heart", bookId: "proverbs", chapter: 3, verse: 5, endVerse: 6 },
      { label: "Commit Your Way to the LORD", bookId: "psalms", chapter: 37, verse: 5 },
      { label: "Word Is a Lamp to My Feet", bookId: "psalms", chapter: 119, verse: 105 },
      { label: "Ask God Who Gives Wisdom Generously", bookId: "james", chapter: 1, verse: 5 },
    ],
  },
  {
    id: "rest-for-weary",
    theme: "Burden-Lifting Rest",
    nodes: [
      { label: "Come to Me, Heavy Laden", bookId: "matthew", chapter: 11, verse: 28, endVerse: 29 },
      { label: "Cast Anxiety on Him", bookId: "1-peter", chapter: 5, verse: 7 },
      { label: "Do Not Be Anxious", bookId: "philippians", chapter: 4, verse: 6 },
      { label: "Wait on LORD Renews Wings", bookId: "isaiah", chapter: 40, verse: 31 },
    ],
  },
  {
    id: "sermon-meek-pure",
    theme: "Sermon on the Mount & Psalms",
    nodes: [
      { label: "Meek Shall Inherit the Land", bookId: "psalms", chapter: 37, verse: 11 },
      { label: "Blessed Are the Gentle", bookId: "matthew", chapter: 5, verse: 5 },
      { label: "Clean Hands and Pure Heart", bookId: "psalms", chapter: 24, verse: 3, endVerse: 4 },
      { label: "Pure in Heart Shall See God", bookId: "matthew", chapter: 5, verse: 8 },
    ],
  },
  {
    id: "light-of-world-mission",
    theme: "Light of the World & Nations",
    nodes: [
      { label: "Light for the Nations", bookId: "isaiah", chapter: 49, verse: 6 },
      { label: "You Are the Light of the World", bookId: "matthew", chapter: 5, verse: 14 },
      { label: "I AM Light of the World", bookId: "john", chapter: 8, verse: 12 },
      { label: "Children of Light", bookId: "ephesians", chapter: 5, verse: 8 },
    ],
  },
  {
    id: "seek-first-provision",
    theme: "Seek First God's Kingdom",
    nodes: [
      { label: "Righteous Never Forsaken", bookId: "psalms", chapter: 37, verse: 25 },
      { label: "Seek First His Kingdom", bookId: "matthew", chapter: 6, verse: 33 },
      { label: "God Supplies Every Need", bookId: "philippians", chapter: 4, verse: 19 },
    ],
  },
  {
    id: "prayer-ask-knock",
    theme: "Bold Persistent Prayer",
    nodes: [
      { label: "Call to Me and I Will Answer", bookId: "jeremiah", chapter: 33, verse: 3 },
      { label: "LORD Near to All Who Call", bookId: "psalms", chapter: 145, verse: 18 },
      { label: "Ask, Seek, Knock", bookId: "matthew", chapter: 7, verse: 7 },
      { label: "Pray Without Ceasing", bookId: "1-thessalonians", chapter: 5, verse: 16, endVerse: 18 },
      { label: "Prayer of Righteous Avails Much", bookId: "james", chapter: 5, verse: 16 },
    ],
  },
  {
    id: "great-commission-nations",
    theme: "Blessing for Every Nation",
    nodes: [
      { label: "In You All Families Blessed", bookId: "genesis", chapter: 12, verse: 3 },
      { label: "All Ends of Earth Turn to LORD", bookId: "psalms", chapter: 22, verse: 27 },
      { label: "Go Make Disciples of All Nations", bookId: "matthew", chapter: 28, verse: 18, endVerse: 20 },
      { label: "Great Multitude From Every Nation", bookId: "revelation", chapter: 7, verse: 9 },
    ],
  },
  {
    id: "armor-of-god-isaiah",
    theme: "Armor of God (Isaiah ↔ Ephesians)",
    nodes: [
      { label: "Righteousness Belt & Faithfulness", bookId: "isaiah", chapter: 11, verse: 5 },
      { label: "Beautiful Feet Bringing Good News", bookId: "isaiah", chapter: 52, verse: 7 },
      { label: "Breastplate & Helmet of Salvation", bookId: "isaiah", chapter: 59, verse: 17 },
      { label: "Put On Whole Armor of God", bookId: "ephesians", chapter: 6, verse: 13, endVerse: 17 },
    ],
  },
  {
    id: "forgiveness-mercy-cleansing",
    theme: "As Far as East From West",
    nodes: [
      { label: "Removed Transgressions East to West", bookId: "psalms", chapter: 103, verse: 12 },
      { label: "Scarlet Sins White as Snow", bookId: "isaiah", chapter: 1, verse: 18 },
      { label: "Cast Sins Into Depths of Sea", bookId: "micah", chapter: 7, verse: 19 },
      { label: "Forgiving One Another in Christ", bookId: "ephesians", chapter: 4, verse: 32 },
      { label: "Faithful and Just to Forgive", bookId: "1-john", chapter: 1, verse: 9 },
    ],
  },
  {
    id: "strength-in-weakness",
    theme: "Power Perfected in Weakness",
    nodes: [
      { label: "Not by Might Nor Power, by My Spirit", bookId: "zechariah", chapter: 4, verse: 6 },
      { label: "My Grace Is Sufficient for You", bookId: "2-corinthians", chapter: 12, verse: 9 },
      { label: "Can Do All Things Through Christ", bookId: "philippians", chapter: 4, verse: 13 },
    ],
  },
  {
    id: "humility-servant-mind",
    theme: "Humble Walk & Exalted Grace",
    nodes: [
      { label: "Gives Grace to the Humble", bookId: "proverbs", chapter: 3, verse: 34 },
      { label: "Do Justice, Love Mercy, Walk Humbly", bookId: "micah", chapter: 6, verse: 8 },
      { label: "Mind of Christ Who Humbled Himself", bookId: "philippians", chapter: 2, verse: 5, endVerse: 8 },
      { label: "Resists Proud, Gives Grace to Humble", bookId: "james", chapter: 4, verse: 6 },
      { label: "Humble Yourselves Under Mighty Hand", bookId: "1-peter", chapter: 5, verse: 5, endVerse: 6 },
    ],
  },
  {
    id: "trials-hope-joy",
    theme: "Steadfast Hope Through Trials",
    nodes: [
      { label: "Joy Comes in the Morning", bookId: "psalms", chapter: 30, verse: 5 },
      { label: "Steadfast Love Never Ceases", bookId: "lamentations", chapter: 3, verse: 22, endVerse: 23 },
      { label: "Suffering Produces Perseverance", bookId: "romans", chapter: 5, verse: 3, endVerse: 5 },
      { label: "All Things Work Together for Good", bookId: "romans", chapter: 8, verse: 28 },
      { label: "Testing Produces Endurance", bookId: "james", chapter: 1, verse: 2, endVerse: 4 },
    ],
  },
  {
    id: "love-chapter-unity",
    theme: "Covenant & Unfailing Love",
    nodes: [
      { label: "Many Waters Cannot Quench Love", bookId: "song-of-solomon", chapter: 8, verse: 7 },
      { label: "Love Never Fails", bookId: "1-corinthians", chapter: 13, verse: 4, endVerse: 8 },
      { label: "Christ Loved the Church", bookId: "ephesians", chapter: 5, verse: 25 },
      { label: "Bind Everything in Perfect Love", bookId: "colossians", chapter: 3, verse: 14 },
    ],
  },
  {
    id: "stillness-trust-peace",
    theme: "Quiet Trust & Still Waters",
    nodes: [
      { label: "Be Still and Know That I Am God", bookId: "psalms", chapter: 46, verse: 10 },
      { label: "In Quietness and Trust Is Strength", bookId: "isaiah", chapter: 30, verse: 15 },
      { label: "Keep Him in Perfect Peace", bookId: "isaiah", chapter: 26, verse: 3 },
      { label: "Let Peace of Christ Rule Hearts", bookId: "colossians", chapter: 3, verse: 15 },
    ],
  },
  {
    id: "living-sacrifice-renewal",
    theme: "Transformed Minds & Wholehearted Worship",
    nodes: [
      { label: "Present Bodies as Living Sacrifice", bookId: "romans", chapter: 12, verse: 1, endVerse: 2 },
      { label: "Whatever You Do, Unto the Lord", bookId: "colossians", chapter: 3, verse: 23 },
      { label: "Everything Unto God's Glory", bookId: "1-corinthians", chapter: 10, verse: 31 },
    ],
  },
  {
    id: "return-king-new-creation",
    theme: "Returning King & Every Tear Wiped",
    nodes: [
      { label: "Son of Man Coming With Clouds", bookId: "daniel", chapter: 7, verse: 13, endVerse: 14 },
      { label: "I Will Come Again and Receive You", bookId: "john", chapter: 14, verse: 2, endVerse: 3 },
      { label: "Jesus Will Return the Same Way", bookId: "acts", chapter: 1, verse: 11 },
      { label: "Every Tear Wiped Away Forever", bookId: "revelation", chapter: 21, verse: 4 },
      { label: "Come, Lord Jesus!", bookId: "revelation", chapter: 22, verse: 20 },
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

/**
 * Fast chapter-wide lookup map (`Map<verseNumber, Array<xref>>`) so ChapterSection
 * can surface inline cross-reference pills cleanly without repeated scanning.
 */
export function getChapterCrossReferenceMap(bookId, chapter) {
  const byVerse = new Map();
  if (!bookId || !chapter) return byVerse;
  const targetChapter = Number(chapter);

  for (const web of CROSS_REFERENCE_WEBS) {
    const matchingNodes = web.nodes.filter(
      (n) => n.bookId === bookId && Number(n.chapter) === targetChapter
    );
    if (matchingNodes.length === 0) continue;

    for (const sourceNode of matchingNodes) {
      const start = Number(sourceNode.verse);
      const end = Number(sourceNode.endVerse || start);
      for (let v = start; v <= end; v += 1) {
        if (!byVerse.has(v)) byVerse.set(v, []);
        const list = byVerse.get(v);
        for (const other of web.nodes) {
          if (nodeMatches(other, bookId, targetChapter, v)) continue;
          const dup = list.some(
            (x) =>
              x.bookId === other.bookId &&
              Number(x.chapter) === Number(other.chapter) &&
              Number(x.verse) === Number(other.verse)
          );
          if (!dup) {
            list.push({
              theme: web.theme,
              label: other.label,
              bookId: other.bookId,
              chapter: other.chapter,
              verse: other.verse,
              endVerse: other.endVerse,
            });
          }
        }
      }
    }
  }

  return byVerse;
}
