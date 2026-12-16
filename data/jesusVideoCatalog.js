/**
 * Curated & Live-Synced Public Jesus Video Sources:
 * Official YouTube channel RSS feeds (live + Shorts playlists `UUSH...`),
 * Internet Archive public domain MP4 lookup helpers, and client URL parsers.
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
  {
    id: "the-chosen",
    name: "The Chosen",
    handle: "@TheChosenSeries",
    channelId: "UCBXOFnNTULFaAnj24PAeblg",
    shortsPlaylistId: "UUSHBXOFnNTULFaAnj24PAeblg",
    category: "series-movies",
    language: "en",
    badge: "Jesus Series",
    defaultVerseSpec: { bookId: "john", chapter: 1, verse: 14, reference: "John 1:14" },
  },
  {
    id: "lumo-project",
    name: "The LUMO Project",
    handle: "@TheLumoProject",
    channelId: "UCjiDMt6Lm1jYQvSp4BROWVw",
    shortsPlaylistId: "UUSHjiDMt6Lm1jYQvSp4BROWVw",
    category: "series-movies",
    language: "en",
    badge: "Gospel Film",
    defaultVerseSpec: { bookId: "luke", chapter: 2, verse: 11, reference: "Luke 2:11" },
  },
  {
    id: "jesus-film",
    name: "JESUS Film Project",
    handle: "@jesusfilm",
    channelId: "UCCtcQHR6-mQHQh6G06IPlDA",
    shortsPlaylistId: "UUSHtcQHR6-mQHQh6G06IPlDA",
    category: "series-movies",
    language: "en",
    badge: "Jesus Movie",
    defaultVerseSpec: { bookId: "john", chapter: 3, verse: 16, reference: "John 3:16" },
  },
  {
    id: "bible-project",
    name: "BibleProject",
    handle: "@BibleProject",
    channelId: "UCVfwlh9XpX2Y_tQfjeln9QA",
    shortsPlaylistId: "UUSHVfwlh9XpX2Y_tQfjeln9QA",
    category: "animated",
    language: "en",
    badge: "Animated Bible",
    defaultVerseSpec: { bookId: "john", chapter: 1, verse: 1, reference: "John 1:1" },
  },
  {
    id: "bible-project-hindi",
    name: "BibleProject — हिन्दी",
    handle: "@BibleProjectHindi",
    channelId: "UCWAD00qLVtiWSaH5-jJakjw",
    shortsPlaylistId: "UUSHWAD00qLVtiWSaH5-jJakjw",
    category: "hindi",
    secondaryCategory: "animated",
    language: "hi",
    badge: "हिन्दी Animated",
    defaultVerseSpec: { bookId: "john", chapter: 1, verse: 14, reference: "John 1:14" },
  },
  {
    id: "superbook-tv",
    name: "Superbook",
    handle: "@SuperbookTV",
    channelId: "UCmkgg5el8Fg3IX_baZyfSaQ",
    shortsPlaylistId: "UUSHmkgg5el8Fg3IX_baZyfSaQ",
    category: "animated",
    language: "en",
    badge: "Animated Series",
    defaultVerseSpec: { bookId: "matthew", chapter: 1, verse: 21, reference: "Matthew 1:21" },
  },
  {
    id: "saddleback-kids",
    name: "Saddleback Kids",
    handle: "@SaddlebackKids",
    channelId: "UCEbM1vIWVubIANRR54YuS0g",
    shortsPlaylistId: "UUSHEbM1vIWVubIANRR54YuS0g",
    category: "animated",
    language: "en",
    badge: "Bible Animation",
    defaultVerseSpec: { bookId: "luke", chapter: 2, verse: 10, reference: "Luke 2:10" },
  },
  {
    id: "desiring-god",
    name: "Desiring God",
    handle: "@desiringGod",
    channelId: "UCnrFlpro0xfYjz6s5Xa8WWw",
    shortsPlaylistId: "UUSHnrFlpro0xfYjz6s5Xa8WWw",
    category: "sermons",
    language: "en",
    badge: "Gospel Clip",
    defaultVerseSpec: { bookId: "philippians", chapter: 2, verse: 9, reference: "Philippians 2:9" },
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
  if (lower.includes("christmas") || lower.includes("advent") || lower.includes("birth") || lower.includes("bethlehem") || lower.includes("nativity")) {
    return { bookId: "luke", chapter: 2, verse: 11, reference: "Luke 2:11" };
  }
  if (lower.includes("cross") || lower.includes("crucif") || lower.includes("arrest") || lower.includes("betray") || lower.includes("calvary") || lower.includes("good friday")) {
    return { bookId: "isaiah", chapter: 53, verse: 5, reference: "Isaiah 53:5" };
  }
  if (lower.includes("resurrect") || lower.includes("risen") || lower.includes("easter") || lower.includes("tomb")) {
    return { bookId: "john", chapter: 11, verse: 25, reference: "John 11:25" };
  }
  if (lower.includes("shepherd") || lower.includes("lost") || lower.includes("grace")) {
    return { bookId: "john", chapter: 10, verse: 11, reference: "John 10:11" };
  }
  if (lower.includes("joy") || lower.includes("peace") || lower.includes("hope")) {
    return { bookId: "john", chapter: 14, verse: 27, reference: "John 14:27" };
  }
  if (lower.includes("love") || lower.includes("gospel") || lower.includes("savior") || lower.includes("यीशु")) {
    return { bookId: "john", chapter: 3, verse: 16, reference: "John 3:16" };
  }
  return fallbackSpec || { bookId: "philippians", chapter: 2, verse: 9, reference: "Philippians 2:9" };
}

export function parseVideoUrl(rawInput = "") {
  const clean = String(rawInput || "").trim();
  if (!clean) return null;

  // Allow local files under /videos/... or direct MP4/WebM URLs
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

  // YouTube (watch, shorts, youtu.be, live, embed)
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

  // Vimeo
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

  // Internet Archive item details page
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
