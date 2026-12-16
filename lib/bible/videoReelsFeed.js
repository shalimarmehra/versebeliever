import {
  CURATED_FALLBACK_VIDEOS,
  OFFICIAL_VIDEO_CHANNELS,
  suggestVerseForVideoTitle,
} from "@/data/jesusVideoCatalog";

const FEED_CACHE = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000;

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

function parseYouTubeRssXml(xml, channelMeta, { isShort = false } = {}) {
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
      source: looksLikeShort ? "youtube-shorts-rss" : "youtube-rss",
    });
  }
  return entries;
}

async function fetchWithTimeout(url, timeoutMs = 6500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "VerseBeliever/1.0 (+https://localhost)",
      },
      next: { revalidate: 600 },
    });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchChannelRssItems(channelMeta, { preferShorts = false } = {}) {
  const feeds = [];
  if (channelMeta.shortsPlaylistId) {
    feeds.push({
      url: `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(
        channelMeta.shortsPlaylistId
      )}`,
      isShort: true,
    });
  }
  if (!preferShorts) {
    feeds.push({
      url: `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(
        channelMeta.channelId
      )}`,
      isShort: false,
    });
  }

  const results = await Promise.all(
    feeds.map(async (f) => {
      try {
        const res = await fetchWithTimeout(f.url);
        if (!res.ok) return [];
        const xml = await res.text();
        return parseYouTubeRssXml(xml, channelMeta, { isShort: f.isShort });
      } catch {
        return [];
      }
    })
  );

  // Deduplicate keeping Shorts-tagged entries first
  const seen = new Set();
  const merged = [];
  for (const list of results) {
    for (const item of list) {
      if (!seen.has(item.videoId)) {
        seen.add(item.videoId);
        merged.push(item);
      }
    }
  }
  return merged;
}

async function fetchYouTubeApiSearch({ query, category, apiKey }) {
  if (!apiKey) return [];

  let effectiveQuery = String(query || "").trim();
  if (!effectiveQuery) {
    if (category === "series-movies") effectiveQuery = "The Chosen Jesus scene movie";
    else if (category === "animated") effectiveQuery = "Jesus Christ animated Bible story";
    else if (category === "hindi") effectiveQuery = "Jesus Christ Hindi song movie shorts";
    else if (category === "sermons") effectiveQuery = "Jesus Christ gospel sermon clip";
    else effectiveQuery = "Jesus Christ gospel worship #shorts";
  } else if (!/jesus|christ|bible|gospel|god|यीशु|मसीह/i.test(effectiveQuery)) {
    effectiveQuery = `Jesus Christ ${effectiveQuery}`;
  }

  const params = new URLSearchParams({
    part: "snippet",
    type: "video",
    videoEmbeddable: "true",
    safeSearch: "strict",
    maxResults: "16",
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

function interleaveByChannel(buckets) {
  const out = [];
  const seen = new Set();
  const maxLen = Math.max(0, ...buckets.map((b) => b.length));
  for (let i = 0; i < maxLen; i += 1) {
    for (const bucket of buckets) {
      const item = bucket[i];
      if (!item || seen.has(item.id)) continue;
      seen.add(item.id);
      out.push(item);
    }
  }
  return out;
}

export async function getJesusVideoFeed({ category = "all", query = "" } = {}) {
  const cleanCategory = String(category || "all").toLowerCase();
  const cleanQuery = String(query || "").trim();
  const apiKey = process.env.YOUTUBE_API_KEY || "";
  const cacheKey = `${cleanCategory}:${cleanQuery.toLowerCase()}:${apiKey ? "api" : "rss"}`;

  const cached = FEED_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.payload;
  }

  const preferShorts = cleanCategory === "shorts";
  const targetChannels = OFFICIAL_VIDEO_CHANNELS.filter((ch) => {
    if (cleanCategory === "all" || cleanCategory === "shorts") return true;
    return ch.category === cleanCategory || ch.secondaryCategory === cleanCategory;
  });

  const [rssBuckets, apiItems] = await Promise.all([
    Promise.all(
      targetChannels.map((ch) => fetchChannelRssItems(ch, { preferShorts }))
    ),
    apiKey && (cleanQuery || cleanCategory === "shorts" || cleanCategory === "hindi")
      ? fetchYouTubeApiSearch({ query: cleanQuery, category: cleanCategory, apiKey })
      : Promise.resolve([]),
  ]);

  let items = interleaveByChannel([apiItems, ...rssBuckets]);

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

  // Fallback gracefully to verified curated embeds if network blocked/offline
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

  const payload = {
    status: "ok",
    category: cleanCategory,
    query: cleanQuery,
    hasYoutubeApiKey: Boolean(apiKey),
    liveCount: items.filter((x) => x.source !== "curated-fallback").length,
    items: items.slice(0, 60),
  };

  FEED_CACHE.set(cacheKey, { ts: Date.now(), payload });
  return payload;
}
