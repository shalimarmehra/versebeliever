import {
  CURATED_FALLBACK_VIDEOS,
  OFFICIAL_VIDEO_CHANNELS,
  suggestVerseForVideoTitle,
} from "@/data/jesusVideoCatalog";

// Cache raw XML feed entries per feed URL (NOT request order!), so each refresh gets instant + newly randomized output
const PLAYLIST_CACHE = new Map();
const CACHE_TTL_MS = 15 * 60 * 1000;

const YOUTUBE_API_DISCOVERY_QUERIES = {
  all: [
    "Jesus Christ The Chosen scene #shorts",
    "BibleProject Jesus animated #shorts",
    "Jesus Christ resurrection miracle #shorts",
    "Yeshu Masih Hindi worship #shorts",
    "Gospel of Jesus Christ #shorts",
    "Bible stories animated Jesus #shorts",
  ],
  shorts: [
    "Jesus Christ #shorts",
    "The Chosen Jesus #shorts",
    "Bible verses Jesus #shorts",
    "Jesus saves miracle #shorts",
    "Christian animation Jesus #shorts",
    "Yeshu Masih #shorts",
  ],
  "series-movies": [
    "The Chosen Jesus scene clip",
    "Life of Jesus Christ movie scene",
    "Gospel of John Jesus film",
    "Resurrection of Jesus movie scene",
  ],
  animated: [
    "BibleProject Jesus Gospel animation",
    "Superbook Jesus miracle animated",
    "Animated story of Jesus Christ",
  ],
  hindi: [
    "Yeshu Masih Hindi song #shorts",
    "Jesus Christ Hindi Christian clip #shorts",
    "BibleProject Hindi Jesus",
    "Hindi Bible story Jesus animated",
  ],
  sermons: [
    "Jesus Christ gospel sermon #shorts",
    "Name of Jesus devotion #shorts",
    "Bible teaching Jesus #shorts",
  ],
};

function decodeXmlEntities(str = "") {
  return String(str)
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .trim();
}

function fisherYatesShuffle(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function parseYouTubeRssXml(xml, channelMeta, { isShort = false, variant = "rss" } = {}) {
  const entries = [];
  const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
  let match;
  while ((match = entryRegex.exec(xml)) !== null) {
    const block = match[1];
    const vidMatch = block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/);
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/);
    const pubMatch = block.match(/<published>([^<]+)<\/published>/);
    if (!vidMatch) continue;

    const videoId = vidMatch[1].trim();
    const rawTitle = decodeXmlEntities(titleMatch ? titleMatch[1] : "");
    if (!videoId || !rawTitle) continue;

    const hasHindi = /[\u0900-\u097F]/.test(rawTitle) || channelMeta.language === "hi";
    const looksLikeShort =
      isShort ||
      rawTitle.toLowerCase().includes("#shorts") ||
      rawTitle.toLowerCase().includes("#short");

    entries.push({
      id: `yt:${videoId}`,
      platform: "youtube",
      videoId,
      title: rawTitle,
      creator: channelMeta.name,
      creatorHandle: channelMeta.handle,
      badge: looksLikeShort ? `${channelMeta.badge} · Short` : channelMeta.badge,
      category: channelMeta.category,
      secondaryCategory: channelMeta.secondaryCategory || null,
      isShort: looksLikeShort,
      language: hasHindi ? "hi" : "en",
      publishedAt: pubMatch ? pubMatch[1].trim() : "",
      watchUrl: looksLikeShort
        ? `https://www.youtube.com/shorts/${videoId}`
        : `https://www.youtube.com/watch?v=${videoId}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1&playsinline=1`,
      thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      verseSpec: suggestVerseForVideoTitle(rawTitle, channelMeta.defaultVerseSpec),
      source: variant,
    });
  }
  return entries;
}

async function fetchWithTimeout(url, timeoutMs = 2200) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "VerseBeliever/1.0 (+https://localhost)",
      },
      cache: "no-store",
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchPlaylistEntries(feedUrl, channelMeta, opts) {
  const cached = PLAYLIST_CACHE.get(feedUrl);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.items;
  }
  try {
    const res = await fetchWithTimeout(feedUrl);
    if (!res.ok) return [];
    const xml = await res.text();
    const items = parseYouTubeRssXml(xml, channelMeta, opts);
    PLAYLIST_CACHE.set(feedUrl, { ts: Date.now(), items });
    return items;
  } catch {
    return [];
  }
}

function buildPlaylistTasks(channels, category, wave = 0) {
  const tasks = [];
  for (const ch of channels) {
    const suffix = ch.channelId.slice(2);
    // Wave 0 pulls Shorts (UUSH) + Most Popular (PU) / Latest (UU)
    // Wave 1+ expands into Popular Full (UULP), Full Uploads (UULF), Latest (UU), giving hundreds of unique items across waves
    if (category === "shorts") {
      if (ch.hasShorts) {
        tasks.push({
          url: `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(`UUSH${suffix}`)}`,
          ch,
          isShort: true,
          variant: "youtube-shorts-rss",
        });
      }
      if (wave > 0) {
        tasks.push({
          url: `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(`PU${suffix}`)}`,
          ch,
          isShort: false,
          variant: "youtube-popular-rss",
        });
      }
      continue;
    }

    if (ch.hasShorts && wave % 2 === 0) {
      tasks.push({
        url: `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(`UUSH${suffix}`)}`,
        ch,
        isShort: true,
        variant: "youtube-shorts-rss",
      });
    }

    if (wave === 0) {
      tasks.push({
        url: `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(`PU${suffix}`)}`,
        ch,
        isShort: false,
        variant: "youtube-popular-rss",
      });
      tasks.push({
        url: `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(ch.channelId)}`,
        ch,
        isShort: false,
        variant: "youtube-latest-rss",
      });
    } else if (wave === 1) {
      tasks.push({
        url: `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(`UULP${suffix}`)}`,
        ch,
        isShort: false,
        variant: "youtube-popular-long-rss",
      });
      tasks.push({
        url: `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(`UULF${suffix}`)}`,
        ch,
        isShort: false,
        variant: "youtube-latest-long-rss",
      });
    } else {
      tasks.push({
        url: `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(ch.channelId)}`,
        ch,
        isShort: false,
        variant: "youtube-latest-rss",
      });
      if (ch.hasShorts) {
        tasks.push({
          url: `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(`UUSH${suffix}`)}`,
          ch,
          isShort: true,
          variant: "youtube-shorts-rss",
        });
      }
    }
  }
  return fisherYatesShuffle(tasks);
}

async function fetchYouTubeApiDiscovery({ query, category, apiKey, wave = 0 }) {
  if (!apiKey) return [];

  const pool =
    YOUTUBE_API_DISCOVERY_QUERIES[category] || YOUTUBE_API_DISCOVERY_QUERIES.all;
  let effectiveQuery = String(query || "").trim();
  if (!effectiveQuery) {
    effectiveQuery = pool[(wave + Math.floor(Math.random() * pool.length)) % pool.length];
  } else if (!/jesus|christ|bible|gospel|god|yeshu|यीशु|मसीह/i.test(effectiveQuery)) {
    effectiveQuery = `Jesus Christ ${effectiveQuery}`;
  }

  const orderPool = ["relevance", "date", "viewCount"];
  const params = new URLSearchParams({
    part: "snippet",
    type: "video",
    videoEmbeddable: "true",
    safeSearch: "strict",
    order: orderPool[wave % orderPool.length],
    maxResults: "25",
    q: effectiveQuery,
    key: apiKey,
  });
  if (category === "shorts") {
    params.set("videoDuration", "short");
  }

  try {
    const res = await fetchWithTimeout(
      `https://www.googleapis.com/youtube/v3/search?${params.toString()}`
    );
    if (!res.ok) return [];
    const data = await res.json();
    const items = Array.isArray(data.items) ? data.items : [];
    return items
      .filter((entry) => entry?.id?.videoId && entry?.snippet)
      .map((entry) => {
        const videoId = entry.id.videoId;
        const title = decodeXmlEntities(entry.snippet.title || "");
        const channelTitle = decodeXmlEntities(entry.snippet.channelTitle || "YouTube Creator");
        const looksShort =
          category === "shorts" || title.toLowerCase().includes("#short");
        const hasHindi = /[\u0900-\u097F]/.test(title) || category === "hindi";

        return {
          id: `yt:${videoId}`,
          platform: "youtube",
          videoId,
          title,
          creator: channelTitle,
          badge: looksShort ? "YouTube Short" : "YouTube Video",
          category: category === "all" ? "shorts" : category,
          isShort: looksShort,
          language: hasHindi ? "hi" : "en",
          publishedAt: entry.snippet.publishedAt || "",
          watchUrl: looksShort
            ? `https://www.youtube.com/shorts/${videoId}`
            : `https://www.youtube.com/watch?v=${videoId}`,
          embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1&playsinline=1`,
          thumbnail:
            entry.snippet.thumbnails?.high?.url ||
            `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
          verseSpec: suggestVerseForVideoTitle(title),
          source: "youtube-api-v3",
        };
      });
  } catch {
    return [];
  }
}

export async function getJesusVideoFeed({
  category = "all",
  query = "",
  wave = 0,
  limit = 90,
} = {}) {
  const cleanCategory = String(category || "all").toLowerCase();
  const cleanQuery = String(query || "").trim();
  const waveNum = Math.max(0, Math.min(12, Number(wave) || 0));
  const maxItems = Math.max(10, Math.min(200, Number(limit) || 90));
  const apiKey = process.env.YOUTUBE_API_KEY || "";

  const matchingChannels = OFFICIAL_VIDEO_CHANNELS.filter((ch) => {
    if (cleanCategory === "all" || cleanCategory === "shorts") return true;
    return ch.category === cleanCategory || ch.secondaryCategory === cleanCategory;
  });

  // Cap concurrent RSS playlist fetches per wave so initial load responds crisply
  const taskCap = waveNum === 0 ? 10 : 16;
  const playlistTasks = buildPlaylistTasks(matchingChannels, cleanCategory, waveNum).slice(
    0,
    taskCap
  );

  const [rssBuckets, apiItems] = await Promise.all([
    Promise.all(
      playlistTasks.map((t) =>
        fetchPlaylistEntries(t.url, t.ch, { isShort: t.isShort, variant: t.variant })
      )
    ),
    apiKey && (cleanQuery || cleanCategory === "shorts" || cleanCategory === "all" || cleanCategory === "hindi")
      ? fetchYouTubeApiDiscovery({ query: cleanQuery, category: cleanCategory, apiKey, wave: waveNum })
      : Promise.resolve([]),
  ]);

  const seen = new Set();
  const pool = [];
  for (const bucket of [apiItems, ...rssBuckets]) {
    for (const item of bucket) {
      if (!item?.id || seen.has(item.id)) continue;
      seen.add(item.id);
      pool.push(item);
    }
  }

  let items = pool;

  if (cleanCategory === "shorts") {
    const shortsOnly = items.filter((it) => it.isShort);
    if (shortsOnly.length > 0) items = shortsOnly;
  }

  if (cleanQuery) {
    const qLower = cleanQuery.toLowerCase();
    const matched = items.filter((it) =>
      `${it.title} ${it.creator} ${it.badge} ${it.verseSpec?.reference || ""}`
        .toLowerCase()
        .includes(qLower)
    );
    items = matched.length > 0 ? matched : apiItems.length > 0 ? apiItems : items;
  }

  // Fallback gracefully to verified curated embeds if offline
  if (items.length === 0) {
    items = CURATED_FALLBACK_VIDEOS.filter((it) => {
      if (cleanCategory === "all") return true;
      if (cleanCategory === "shorts") return it.isShort;
      return it.category === cleanCategory;
    }).map((it) => ({
      ...it,
      embedUrl: `https://www.youtube-nocookie.com/embed/${it.videoId}?rel=0&modestbranding=1&playsinline=1`,
      source: "curated-fallback",
    }));
    if (items.length === 0) {
      items = CURATED_FALLBACK_VIDEOS.map((it) => ({
        ...it,
        embedUrl: `https://www.youtube-nocookie.com/embed/${it.videoId}?rel=0&modestbranding=1&playsinline=1`,
        source: "curated-fallback",
      }));
    }
  }

  // Fresh true random shuffle on every request / refresh!
  const randomized = fisherYatesShuffle(items).slice(0, maxItems);

  return {
    status: "ok",
    category: cleanCategory,
    query: cleanQuery,
    wave: waveNum,
    hasYoutubeApiKey: Boolean(apiKey),
    totalDiscovered: items.length,
    liveCount: randomized.filter((x) => x.source !== "curated-fallback").length,
    items: randomized,
  };
}
