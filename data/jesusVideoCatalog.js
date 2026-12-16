/**
 * Verified Public Jesus Video Sources & Discovery Helpers:
 * 22 verified official YouTube channels (with Latest `UU`, Shorts `UUSH`, Popular `PU`,
 * and Long-Form `UULF`/`UULP` XML feeds), Internet Archive search queries, and fallback clips.
 */

export const VIDEO_REEL_CATEGORIES = [
  { id: "all", label: "All" },
  { id: "shorts", label: "Shorts" },
  { id: "series-movies", label: "Movies" },
  { id: "animated", label: "Animated" },
  { id: "hindi", label: "हिन्दी" },
  { id: "sermons", label: "Sermons" },
  { id: "mine", label: "My Reels" },
];

export const OFFICIAL_VIDEO_CHANNELS = [
  // Series & Gospel Movies
  {
    id: "the-chosen",
    name: "The Chosen",
    handle: "@TheChosenSeries",
    channelId: "UCBXOFnNTULFaAnj24PAeblg",
    hasShorts: true,
    category: "series-movies",
    language: "en",
    badge: "Jesus Series",
    defaultVerseSpec: { bookId: "john", chapter: 1, verse: 14, reference: "John 1:14" },
  },
  {
    id: "the-chosen-tv",
    name: "The Chosen TV",
    handle: "@TheChosenTV",
    channelId: "UCZY6AU95IA_xakttukP1c0w",
    hasShorts: true,
    category: "series-movies",
    language: "en",
    badge: "The Chosen",
    defaultVerseSpec: { bookId: "matthew", chapter: 11, verse: 28, reference: "Matthew 11:28" },
  },
  {
    id: "angel-studios",
    name: "Angel Studios",
    handle: "@AngelStudiosInc",
    channelId: "UCQIjTyWmLEdsfqMQay0yGMA",
    hasShorts: true,
    category: "series-movies",
    language: "en",
    badge: "Faith Films",
    defaultVerseSpec: { bookId: "luke", chapter: 2, verse: 11, reference: "Luke 2:11" },
  },
  {
    id: "lumo-project",
    name: "The LUMO Project",
    handle: "@TheLumoProject",
    channelId: "UCjiDMt6Lm1jYQvSp4BROWVw",
    hasShorts: true,
    category: "series-movies",
    language: "en",
    badge: "Gospel Film",
    defaultVerseSpec: { bookId: "john", chapter: 1, verse: 14, reference: "John 1:14" },
  },
  {
    id: "jesus-film",
    name: "JESUS Film Project",
    handle: "@jesusfilm",
    channelId: "UCCtcQHR6-mQHQh6G06IPlDA",
    hasShorts: true,
    category: "series-movies",
    language: "en",
    badge: "Jesus Movie",
    defaultVerseSpec: { bookId: "john", chapter: 3, verse: 16, reference: "John 3:16" },
  },
  {
    id: "christian-movies",
    name: "Christian Movies",
    handle: "@ChristianMovies",
    channelId: "UCWhCVykRa2tgmziv5PNgkJA",
    hasShorts: false,
    category: "series-movies",
    language: "en",
    badge: "Full Film",
    defaultVerseSpec: { bookId: "romans", chapter: 8, verse: 28, reference: "Romans 8:28" },
  },
  {
    id: "christian-cinema",
    name: "Christian Cinema",
    handle: "@christiancinema",
    channelId: "UCQq6GH1f4adQi-0Mjl2PlDA",
    hasShorts: false,
    category: "series-movies",
    language: "en",
    badge: "Movie Clips",
    defaultVerseSpec: { bookId: "john", chapter: 14, verse: 6, reference: "John 14:6" },
  },

  // Animated Bible & Jesus Stories
  {
    id: "bible-project",
    name: "BibleProject",
    handle: "@BibleProject",
    channelId: "UCVfwlh9XpX2Y_tQfjeln9QA",
    hasShorts: true,
    category: "animated",
    language: "en",
    badge: "Animated Bible",
    defaultVerseSpec: { bookId: "john", chapter: 1, verse: 1, reference: "John 1:1" },
  },
  {
    id: "superbook-tv",
    name: "Superbook",
    handle: "@SuperbookTV",
    channelId: "UCmkgg5el8Fg3IX_baZyfSaQ",
    hasShorts: true,
    category: "animated",
    language: "en",
    badge: "Animated Series",
    defaultVerseSpec: { bookId: "matthew", chapter: 1, verse: 21, reference: "Matthew 1:21" },
  },
  {
    id: "holy-tales",
    name: "The Holy Tales: Bible",
    handle: "@TheHolyTales",
    channelId: "UCl2boPpb2X5tjJ21rhtWrIA",
    hasShorts: true,
    category: "animated",
    language: "en",
    badge: "Jesus Animation",
    defaultVerseSpec: { bookId: "luke", chapter: 23, verse: 34, reference: "Luke 23:34" },
  },
  {
    id: "minno-kids",
    name: "Minno Kids",
    handle: "@MinnoKids",
    channelId: "UC_oVYDT613F6viE3JENV-Yg",
    hasShorts: true,
    category: "animated",
    language: "en",
    badge: "Animated Stories",
    defaultVerseSpec: { bookId: "luke", chapter: 15, verse: 4, reference: "Luke 15:4" },
  },
  {
    id: "saddleback-kids",
    name: "Saddleback Kids",
    handle: "@SaddlebackKids",
    channelId: "UCEbM1vIWVubIANRR54YuS0g",
    hasShorts: true,
    category: "animated",
    language: "en",
    badge: "Bible Animation",
    defaultVerseSpec: { bookId: "luke", chapter: 2, verse: 10, reference: "Luke 2:10" },
  },

  // Hindi Jesus, Worship & Animated
  {
    id: "bible-project-hindi",
    name: "BibleProject — हिन्दी",
    handle: "@BibleProjectHindi",
    channelId: "UCWAD00qLVtiWSaH5-jJakjw",
    hasShorts: true,
    category: "hindi",
    secondaryCategory: "animated",
    language: "hi",
    badge: "हिन्दी Animated",
    defaultVerseSpec: { bookId: "john", chapter: 1, verse: 14, reference: "John 1:14" },
  },
  {
    id: "yeshu-ke-geet",
    name: "Yeshu Ke Geet",
    handle: "@YeshuKeGeet",
    channelId: "UCQR09u1YUWrv79wmSBoJYKQ",
    hasShorts: true,
    category: "hindi",
    secondaryCategory: "sermons",
    language: "hi",
    badge: "हिन्दी Yeshu",
    defaultVerseSpec: { bookId: "psalms", chapter: 100, verse: 1, reference: "Psalm 100:1" },
  },
  {
    id: "karan-peter",
    name: "Karan Peter",
    handle: "@KaranPeter",
    channelId: "UCFy3hTd4gXRDIkuRsKLc_5g",
    hasShorts: true,
    category: "hindi",
    secondaryCategory: "sermons",
    language: "hi",
    badge: "हिन्दी Worship",
    defaultVerseSpec: { bookId: "philippians", chapter: 2, verse: 9, reference: "Philippians 2:9" },
  },
  {
    id: "hindi-worship-official",
    name: "Hindi Worship Official",
    handle: "@hindiworshipofficial67",
    channelId: "UC8r0-nyvY2rsssuDCIHsHkw",
    hasShorts: true,
    category: "hindi",
    secondaryCategory: "sermons",
    language: "hi",
    badge: "हिन्दी Worship",
    defaultVerseSpec: { bookId: "john", chapter: 3, verse: 16, reference: "John 3:16" },
  },
  {
    id: "yeshu-masih-official",
    name: "Yeshu Masih Official",
    handle: "@YeshuMasihOfficial",
    channelId: "UChb8aNTip48EZC2rAg3BFhA",
    hasShorts: false,
    category: "hindi",
    language: "hi",
    badge: "हिन्दी Praise",
    defaultVerseSpec: { bookId: "matthew", chapter: 1, verse: 21, reference: "Matthew 1:21" },
  },

  // Gospel Sermons, Spoken Word & Shorts
  {
    id: "spoken-gospel",
    name: "Spoken Gospel",
    handle: "@SpokenGospel",
    channelId: "UCFOwIsXQ-MN3MkYIagbfPNw",
    hasShorts: true,
    category: "sermons",
    language: "en",
    badge: "Jesus in Scripture",
    defaultVerseSpec: { bookId: "luke", chapter: 24, verse: 27, reference: "Luke 24:27" },
  },
  {
    id: "desiring-god",
    name: "Desiring God",
    handle: "@desiringGod",
    channelId: "UCnrFlpro0xfYjz6s5Xa8WWw",
    hasShorts: true,
    category: "sermons",
    language: "en",
    badge: "Gospel Clip",
    defaultVerseSpec: { bookId: "philippians", chapter: 2, verse: 9, reference: "Philippians 2:9" },
  },
  {
    id: "the-gospel-coalition",
    name: "The Gospel Coalition",
    handle: "@thegospelcoalition",
    channelId: "UCQMwm-DeHyFK5VPp6KySR5Q",
    hasShorts: true,
    category: "sermons",
    language: "en",
    badge: "Gospel Teaching",
    defaultVerseSpec: { bookId: "romans", chapter: 5, verse: 8, reference: "Romans 5:8" },
  },
  {
    id: "living-waters",
    name: "Living Waters",
    handle: "@LivingWaters",
    channelId: "UCmrVJGUS1u5-Hsm_BFS_1YA",
    hasShorts: true,
    category: "sermons",
    language: "en",
    badge: "Gospel Shorts",
    defaultVerseSpec: { bookId: "john", chapter: 14, verse: 6, reference: "John 14:6" },
  },
  {
    id: "crossway-books",
    name: "Crossway",
    handle: "@CrosswayBooks",
    channelId: "UCfO5jI4DPGScH5LH8KKa4Fg",
    hasShorts: true,
    category: "sermons",
    language: "en",
    badge: "Scripture Short",
    defaultVerseSpec: { bookId: "hebrews", chapter: 12, verse: 2, reference: "Hebrews 12:2" },
  },
  {
    id: "got-questions",
    name: "GotQuestions",
    handle: "@GotQuestions",
    channelId: "UCrHADU8H0P2Q_79sAhYjlGA",
    hasShorts: true,
    category: "sermons",
    language: "en",
    badge: "Bible Answers",
    defaultVerseSpec: { bookId: "john", chapter: 8, verse: 32, reference: "John 8:32" },
  },
];

// Verified real embeddable fallback items when offline or rate-limited
export const CURATED_FALLBACK_VIDEOS = [
  {
    id: "yt:w2h_o5vLcVM",
    platform: "youtube",
    videoId: "w2h_o5vLcVM",
    title: "What happens when the denier and the betrayer meet face-to-face after Jesus' arrest?",
    creator: "The Chosen",
    badge: "Jesus Series · Short",
    category: "series-movies",
    isShort: true,
    language: "en",
    watchUrl: "https://www.youtube.com/shorts/w2h_o5vLcVM",
    thumbnail: "https://i.ytimg.com/vi/w2h_o5vLcVM/hqdefault.jpg",
    verseSpec: { bookId: "luke", chapter: 22, verse: 61, reference: "Luke 22:61" },
  },
  {
    id: "yt:J_K5VO7k4FI",
    platform: "youtube",
    videoId: "J_K5VO7k4FI",
    title: "यीशु कौन है — Who Is Jesus (Hindi Animated)",
    creator: "BibleProject — हिन्दी",
    badge: "हिन्दी Animated · Short",
    category: "hindi",
    isShort: true,
    language: "hi",
    watchUrl: "https://www.youtube.com/shorts/J_K5VO7k4FI",
    thumbnail: "https://i.ytimg.com/vi/J_K5VO7k4FI/hqdefault.jpg",
    verseSpec: { bookId: "john", chapter: 1, verse: 14, reference: "John 1:14" },
  },
  {
    id: "yt:jf5ag1MJJ3Y",
    platform: "youtube",
    videoId: "jf5ag1MJJ3Y",
    title: "Our lives are not about making ourselves known, but making Jesus known.",
    creator: "Superbook",
    badge: "Animated · Short",
    category: "animated",
    isShort: true,
    language: "en",
    watchUrl: "https://www.youtube.com/shorts/jf5ag1MJJ3Y",
    thumbnail: "https://i.ytimg.com/vi/jf5ag1MJJ3Y/hqdefault.jpg",
    verseSpec: { bookId: "philippians", chapter: 2, verse: 11, reference: "Philippians 2:11" },
  },
  {
    id: "yt:R2THuz2u8HM",
    platform: "youtube",
    videoId: "R2THuz2u8HM",
    title: "God is on his way — The Coming of Jesus",
    creator: "BibleProject",
    badge: "Animated Bible · Short",
    category: "animated",
    isShort: true,
    language: "en",
    watchUrl: "https://www.youtube.com/shorts/R2THuz2u8HM",
    thumbnail: "https://i.ytimg.com/vi/R2THuz2u8HM/hqdefault.jpg",
    verseSpec: { bookId: "isaiah", chapter: 9, verse: 6, reference: "Isaiah 9:6" },
  },
  {
    id: "yt:NY-nw8eHshE",
    platform: "youtube",
    videoId: "NY-nw8eHshE",
    title: "The Kingdom Gospel Film — Behind the Scenes",
    creator: "The LUMO Project",
    badge: "Gospel Film",
    category: "series-movies",
    isShort: false,
    language: "en",
    watchUrl: "https://www.youtube.com/watch?v=NY-nw8eHshE",
    thumbnail: "https://i.ytimg.com/vi/NY-nw8eHshE/hqdefault.jpg",
    verseSpec: { bookId: "matthew", chapter: 5, verse: 14, reference: "Matthew 5:14" },
  },
];

export function suggestVerseForVideoTitle(title = "", fallbackSpec = null) {
  const lower = String(title || "").toLowerCase();
  if (
    lower.includes("christmas") ||
    lower.includes("advent") ||
    lower.includes("bethlehem") ||
    lower.includes("nativity") ||
    lower.includes("king tried to erase him")
  ) {
    return { bookId: "luke", chapter: 2, verse: 11, reference: "Luke 2:11" };
  }
  if (
    lower.includes("cross") ||
    lower.includes("crucif") ||
    lower.includes("arrest") ||
    lower.includes("betray") ||
    lower.includes("calvary") ||
    lower.includes("dies on")
  ) {
    return { bookId: "isaiah", chapter: 53, verse: 5, reference: "Isaiah 53:5" };
  }
  if (lower.includes("resurrect") || lower.includes("risen") || lower.includes("easter") || lower.includes("tomb")) {
    return { bookId: "john", chapter: 11, verse: 25, reference: "John 11:25" };
  }
  if (lower.includes("shepherd") || lower.includes("lost") || lower.includes("second chance") || lower.includes("grace")) {
    return { bookId: "john", chapter: 10, verse: 11, reference: "John 10:11" };
  }
  if (lower.includes("joy") || lower.includes("peace") || lower.includes("hope")) {
    return { bookId: "john", chapter: 14, verse: 27, reference: "John 14:27" };
  }
  if (lower.includes("love") || lower.includes("gospel") || lower.includes("savior") || lower.includes("यीशु") || lower.includes("raja")) {
    return { bookId: "john", chapter: 3, verse: 16, reference: "John 3:16" };
  }
  return fallbackSpec || { bookId: "philippians", chapter: 2, verse: 9, reference: "Philippians 2:9" };
}

export function parseVideoUrl(rawInput = "") {
  const clean = String(rawInput || "").trim();
  if (!clean) return null;

  if (
    /^\/videos\/.+\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(clean) ||
    /^https?:\/\/.+\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(clean)
  ) {
    return {
      platform: "mp4",
      videoId: clean,
      watchUrl: clean,
      embedUrl: clean,
      isShort: true,
      thumbnail: "",
    };
  }

  let url;
  try {
    url = new URL(clean.startsWith("http") ? clean : `https://${clean}`);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, "").toLowerCase();

  if (
    host === "youtube.com" ||
    host === "m.youtube.com" ||
    host === "music.youtube.com" ||
    host === "youtu.be" ||
    host === "youtube-nocookie.com"
  ) {
    let vid = "";
    let isShort = false;
    if (host === "youtu.be") {
      vid = url.pathname.split("/").filter(Boolean)[0] || "";
    } else if (url.pathname.startsWith("/shorts/")) {
      vid = url.pathname.split("/")[2] || "";
      isShort = true;
    } else if (url.pathname.startsWith("/embed/")) {
      vid = url.pathname.split("/")[2] || "";
    } else if (url.pathname.startsWith("/live/")) {
      vid = url.pathname.split("/")[2] || "";
    } else {
      vid = url.searchParams.get("v") || "";
    }

    vid = vid.replace(/[^a-zA-Z0-9_-]/g, "");
    if (vid.length >= 6) {
      return {
        platform: "youtube",
        videoId: vid,
        watchUrl: isShort
          ? `https://www.youtube.com/shorts/${vid}`
          : `https://www.youtube.com/watch?v=${vid}`,
        embedUrl: `https://www.youtube-nocookie.com/embed/${vid}?rel=0&modestbranding=1&playsinline=1`,
        isShort,
        thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
      };
    }
  }

  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const segs = url.pathname.split("/").filter(Boolean);
    const num = segs.find((s) => /^\d{5,}$/.test(s));
    if (num) {
      return {
        platform: "vimeo",
        videoId: num,
        watchUrl: `https://vimeo.com/${num}`,
        embedUrl: `https://player.vimeo.com/video/${num}`,
        isShort: false,
        thumbnail: "",
      };
    }
  }

  if (host === "archive.org" && url.pathname.startsWith("/details/")) {
    const id = url.pathname.split("/")[2] || "";
    if (id) {
      return {
        platform: "archive",
        videoId: id,
        watchUrl: `https://archive.org/details/${id}`,
        embedUrl: `https://archive.org/embed/${id}`,
        isShort: false,
        thumbnail: `https://archive.org/services/img/${id}`,
      };
    }
  }

  return null;
}
