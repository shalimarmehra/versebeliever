"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Clapperboard,
  FolderPlus,
  Link2,
  Loader2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Shuffle,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import YouTubeReelEmbed, { preloadYouTubeIframeApi } from "@/components/reels/YouTubeReelEmbed";
import {
  CURATED_FALLBACK_VIDEOS,
  VIDEO_REEL_CATEGORIES,
  parseVideoUrl,
} from "@/data/jesusVideoCatalog";
import { useCustomVideoReels } from "@/hooks/useCustomVideoReels";
import {
  filterOutCooldownVideos,
  shuffleVideoItems,
  useWatchedVideoReels,
} from "@/hooks/useWatchedVideoReels";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";
import { useAppShell } from "@/components/shared/AppContext";

const REELS_POOL_STORAGE_KEY = "verseflow:reels-pool:v1";
const REELS_POOL_TTL_MS = 15 * 60 * 1000;

function getReelsPoolCacheKey(category, query = "") {
  return `${String(category || "all")}::${String(query || "").trim().toLowerCase()}`;
}

function readCachedPool(category, query = "") {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(REELS_POOL_STORAGE_KEY);
    if (!raw) return null;
    const store = JSON.parse(raw);
    const entry = store?.[getReelsPoolCacheKey(category, query)];
    if (!entry || !Array.isArray(entry.items)) return null;
    if (Date.now() - Number(entry.ts || 0) > REELS_POOL_TTL_MS) return null;
    return entry.items;
  } catch {
    return null;
  }
}

function writeCachedPool(category, query = "", items = []) {
  if (typeof window === "undefined" || !Array.isArray(items) || items.length === 0) return;
  try {
    const raw = window.sessionStorage.getItem(REELS_POOL_STORAGE_KEY);
    const existing = raw ? JSON.parse(raw) : {};
    const nextStore = typeof existing === "object" && existing ? { ...existing } : {};
    const key = getReelsPoolCacheKey(category, query);
    nextStore[key] = { ts: Date.now(), items: items.slice(0, 140) };

    const keys = Object.keys(nextStore);
    if (keys.length > 6) {
      keys
        .sort((a, b) => Number(nextStore[a]?.ts || 0) - Number(nextStore[b]?.ts || 0))
        .slice(0, keys.length - 6)
        .forEach((oldKey) => {
          delete nextStore[oldKey];
        });
    }
    window.sessionStorage.setItem(REELS_POOL_STORAGE_KEY, JSON.stringify(nextStore));
  } catch {
    // Ignore sessionStorage quota issues
  }
}

function buildNonYouTubeIframeSrc(item, { autoplay = true, muted = true } = {}) {
  if (!item?.embedUrl) return "";
  if (item.platform === "vimeo") {
    const sep = item.embedUrl.includes("?") ? "&" : "?";
    return `${item.embedUrl}${sep}autoplay=${autoplay ? "1" : "0"}&muted=${muted ? "1" : "0"}&controls=0`;
  }
  return item.embedUrl;
}

export default function VideoReelsView({ modeSwitcher = null }) {
  const hydrated = useIsHydrated();
  const { customVideos, addCustomVideo, removeCustomVideo } = useCustomVideoReels();
  const {
    watchedMap,
    activeWatchedCount,
    markWatched,
    clearWatchedHistory,
  } = useWatchedVideoReels();
  const { showToast } = useAppShell();

  const [category, setCategory] = useState("all");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [refreshNonce, setRefreshNonce] = useState(0);

  const [serverItems, setServerItems] = useState([]);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [currentWave, setCurrentWave] = useState(0);

  const [activeIndex, setActiveIndex] = useState(0);
  const [pauseState, setPauseState] = useState({ slideId: null, paused: false });
  const [muted, setMuted] = useState(true);
  const [localSessionVideos, setLocalSessionVideos] = useState([]);

  // Add Reel Modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkTitle, setLinkTitle] = useState("");
  const [linkCreator, setLinkCreator] = useState("");
  const [linkCategory, setLinkCategory] = useState("mine");
  const [linkVerseRef, setLinkVerseRef] = useState("");
  const [resolvingUrl, setResolvingUrl] = useState(false);

  const containerRef = useRef(null);
  const mp4VideoRef = useRef(null);
  const watchedMapRef = useRef(watchedMap);
  const loadingMoreRef = useRef(false);

  useEffect(() => {
    watchedMapRef.current = watchedMap;
  }, [watchedMap]);

  // Preconnect to YouTube domains & warm IFrame API script immediately on mount
  useEffect(() => {
    preloadYouTubeIframeApi();
  }, []);

  // Fetch initial randomized unwatched batch cleanly, using session pool cache for 0ms start when available
  useEffect(() => {
    if (!hydrated || category === "mine") return;

    let cancelled = false;
    const loadFreshRandomBatch = async () => {
      const startWave = refreshNonce % 6;
      const snapshotWatched = watchedMapRef.current;
      const seen = new Set();
      const collected = [];
      let lastWaveUsed = startWave;

      // Serve instant shuffled cached clips when available, then top up fresh wave in background
      const cachedRaw = !submittedQuery.trim() ? readCachedPool(category, submittedQuery) : null;
      const filteredCached = cachedRaw
        ? filterOutCooldownVideos(cachedRaw, snapshotWatched)
        : [];
      const servedInstant = filteredCached.length >= 6;

      if (servedInstant) {
        await Promise.resolve();
        if (cancelled) return;
        const instantShuffled = shuffleVideoItems(filteredCached);
        for (const item of instantShuffled) {
          if (item?.id) seen.add(item.id);
        }
        setServerItems(instantShuffled);
        setLoadingFeed(false);
        loadingMoreRef.current = false;
      }

      const maxWaves = servedInstant ? 1 : 3;
      for (let offset = 0; offset < maxWaves; offset += 1) {
        const wave = (startWave + offset) % 6;
        lastWaveUsed = wave;
        try {
          const params = new URLSearchParams({
            category,
            q: submittedQuery,
            wave: String(wave),
            limit: servedInstant ? "60" : "90",
            t: String(Date.now()),
          });
          const res = await fetch(`/api/reels/feed?${params.toString()}`);
          if (!res.ok) break;
          const data = await res.json();
          const rawItems = Array.isArray(data?.items) ? data.items : [];
          const unwatched = filterOutCooldownVideos(rawItems, snapshotWatched);
          for (const item of unwatched) {
            if (item?.id && !seen.has(item.id)) {
              seen.add(item.id);
              collected.push(item);
            }
          }
          if (!servedInstant && collected.length >= 12) break;
        } catch {
          break;
        }
      }

      if (cancelled) return;

      if (servedInstant) {
        if (collected.length > 0) {
          const freshUnseen = shuffleVideoItems(collected);
          setServerItems((prev) => {
            const prevIds = new Set(prev.map((x) => x.id));
            const additions = freshUnseen.filter((x) => !prevIds.has(x.id));
            const next = [...prev, ...additions];
            writeCachedPool(category, submittedQuery, next);
            return next;
          });
        } else {
          writeCachedPool(category, submittedQuery, filteredCached);
        }
      } else if (collected.length === 0) {
        // Offline fallback strictly filtered against 30-day cooldown
        const fallbackPool = filterOutCooldownVideos(
          CURATED_FALLBACK_VIDEOS.map((it) => ({
            ...it,
            embedUrl: `https://www.youtube-nocookie.com/embed/${it.videoId}?rel=0&modestbranding=1&playsinline=1`,
            source: "curated-fallback",
          })),
          snapshotWatched
        );
        setServerItems(shuffleVideoItems(fallbackPool));
      } else {
        const shuffled = shuffleVideoItems(collected);
        if (!submittedQuery.trim()) {
          writeCachedPool(category, submittedQuery, shuffled);
        }
        setServerItems(shuffled);
      }

      setCurrentWave(lastWaveUsed);
      setLoadingFeed(false);
      loadingMoreRef.current = false;
    };

    loadFreshRandomBatch();
    return () => {
      cancelled = true;
    };
  }, [category, hydrated, refreshNonce, submittedQuery]);

  const displayedVideos = useMemo(() => {
    const saved = hydrated ? [...localSessionVideos, ...customVideos] : [];
    if (category === "mine") {
      if (!submittedQuery.trim()) return saved;
      const q = submittedQuery.trim().toLowerCase();
      return saved.filter((v) =>
        `${v.title} ${v.creator}`.toLowerCase().includes(q)
      );
    }

    const matchingSaved = saved.filter(
      (v) => category === "all" || v.category === category || (category === "shorts" && v.isShort)
    );
    const seen = new Set();
    const combined = [];
    for (const item of [...matchingSaved, ...serverItems]) {
      if (!item?.id || seen.has(item.id)) continue;
      seen.add(item.id);
      combined.push(item);
    }
    return combined;
  }, [category, customVideos, hydrated, localSessionVideos, serverItems, submittedQuery]);

  const safeIndex = Math.min(activeIndex, Math.max(0, displayedVideos.length - 1));
  const currentVideo = displayedVideos[safeIndex] || null;
  const isCurrentPaused =
    Boolean(currentVideo) &&
    pauseState.slideId === currentVideo.id &&
    pauseState.paused;

  const handleTogglePlayPause = useCallback(
    (targetVideo = currentVideo) => {
      if (!targetVideo) return;
      setPauseState((prev) => {
        const currentlyPaused = prev.slideId === targetVideo.id && prev.paused;
        return { slideId: targetVideo.id, paused: !currentlyPaused };
      });
    },
    [currentVideo]
  );

  // Sync HTML5 MP4 play/pause & mute state cleanly without restarting playback
  useEffect(() => {
    const vid = mp4VideoRef.current;
    if (!vid || !currentVideo || currentVideo.platform !== "mp4") return;
    vid.muted = muted;
    if (isCurrentPaused) {
      vid.pause();
    } else {
      vid.play().catch(() => {});
    }
  }, [currentVideo, isCurrentPaused, muted]);

  // Record video as watched after 3 active seconds -> hidden for next 30 days on next feed load/refresh
  useEffect(() => {
    if (
      !hydrated ||
      !currentVideo ||
      isCurrentPaused ||
      category === "mine" ||
      currentVideo.isLocalBlob
    ) {
      return;
    }
    const targetId = currentVideo.id;
    const timer = setTimeout(() => {
      markWatched(targetId);
    }, 3000);

    return () => clearTimeout(timer);
  }, [category, currentVideo, hydrated, isCurrentPaused, markWatched]);

  // Endless auto-load of additional random waves as user approaches bottom
  useEffect(() => {
    if (
      !hydrated ||
      loadingFeed ||
      category === "mine" ||
      displayedVideos.length === 0 ||
      safeIndex < displayedVideos.length - 5 ||
      loadingMoreRef.current
    ) {
      return;
    }

    loadingMoreRef.current = true;
    let cancelled = false;
    const nextWave = (currentWave + 1) % 6;
    const params = new URLSearchParams({
      category,
      q: submittedQuery,
      wave: String(nextWave),
      limit: "120",
      t: String(Date.now()),
    });

    fetch(`/api/reels/feed?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        const fresh = filterOutCooldownVideos(
          Array.isArray(data?.items) ? data.items : [],
          watchedMapRef.current
        );
        if (fresh.length > 0) {
          setServerItems((prev) => {
            const seen = new Set(prev.map((x) => x.id));
            const extra = shuffleVideoItems(fresh.filter((x) => x?.id && !seen.has(x.id)));
            return extra.length > 0 ? [...prev, ...extra] : prev;
          });
          setCurrentWave(nextWave);
        }
      })
      .finally(() => {
        if (!cancelled) loadingMoreRef.current = false;
      });

    return () => {
      cancelled = true;
    };
  }, [category, currentWave, displayedVideos.length, hydrated, loadingFeed, safeIndex, submittedQuery]);

  const stepToIndex = useCallback(
    (targetIdx) => {
      const el = containerRef.current;
      if (!el || displayedVideos.length === 0) return;
      const clamped = Math.max(0, Math.min(displayedVideos.length - 1, targetIdx));
      const h = el.clientHeight || 1;
      el.scrollTo({ top: clamped * h, behavior: "smooth" });
      setActiveIndex(clamped);
    },
    [displayedVideos.length]
  );

  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const h = el.clientHeight || 1;
    const next = Math.round(el.scrollTop / h);
    if (next >= 0 && next < displayedVideos.length && next !== safeIndex) {
      setActiveIndex(next);
    }
  }, [displayedVideos.length, safeIndex]);

  const handleCategoryChange = (nextCat) => {
    const hasCached =
      nextCat === "mine" ||
      (!submittedQuery.trim() && Boolean(readCachedPool(nextCat, submittedQuery)));
    setLoadingFeed(!hasCached);
    setCategory(nextCat);
    setActiveIndex(0);
    if (containerRef.current) {
      containerRef.current.scrollTo({ top: 0, behavior: "auto" });
    }
  };

  const handleReshuffle = () => {
    if (category === "mine") return;
    const hasCached =
      !submittedQuery.trim() && Boolean(readCachedPool(category, submittedQuery));
    if (!hasCached) setLoadingFeed(true);
    setRefreshNonce((n) => n + 1);
    setActiveIndex(0);
    if (containerRef.current) {
      containerRef.current.scrollTo({ top: 0, behavior: "auto" });
    }
    showToast("Shuffled fresh random Jesus Reels");
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setLoadingFeed(true);
    setSubmittedQuery(searchInput.trim());
    setRefreshNonce((n) => n + 1);
    setActiveIndex(0);
    if (containerRef.current) {
      containerRef.current.scrollTo({ top: 0, behavior: "auto" });
    }
  };

  const handleInspectUrl = async () => {
    if (!linkUrl.trim()) return;
    const quick = parseVideoUrl(linkUrl);
    if (!quick) {
      showToast("Paste a YouTube, Shorts, Vimeo, Archive.org, or .mp4 link");
      return;
    }
    setResolvingUrl(true);
    try {
      const res = await fetch(`/api/reels/resolve?url=${encodeURIComponent(linkUrl.trim())}`);
      const data = await res.json();
      if (data?.status === "ok" && data.item) {
        if (!linkTitle.trim()) setLinkTitle(data.item.title || "");
        if (!linkCreator.trim()) setLinkCreator(data.item.creator || "");
        if (!linkVerseRef.trim() && data.item.suggestedVerse?.reference) {
          setLinkVerseRef(data.item.suggestedVerse.reference);
        }
        if (data.item.embeddable === false) {
          showToast("Owner disabled embeds on this link—card will open YouTube directly");
        } else {
          showToast("Fetched video title & details cleanly");
        }
      }
    } catch {
      showToast("Could not look up metadata—you can still enter title manually");
    } finally {
      setResolvingUrl(false);
    }
  };

  const handleAddLinkSubmit = (e) => {
    e.preventDefault();
    const record = addCustomVideo({
      url: linkUrl,
      title: linkTitle || "Jesus Video Clip",
      creator: linkCreator || "Personal Reel",
      category: linkCategory,
      verseRef: linkVerseRef,
    });
    if (!record) {
      showToast("Enter a valid YouTube, Shorts, Vimeo, Archive.org, or .mp4 URL");
      return;
    }
    showToast(`Added "${record.title}" to your Video Reels`);
    setLinkUrl("");
    setLinkTitle("");
    setLinkCreator("");
    setLinkVerseRef("");
    setAddModalOpen(false);
    setCategory(record.category);
    setActiveIndex(0);
    if (containerRef.current) {
      containerRef.current.scrollTo({ top: 0, behavior: "auto" });
    }
  };

  const handleLocalFilePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const blobUrl = URL.createObjectURL(file);
    const cleanName = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
    const item = {
      id: `local:${Date.now()}`,
      platform: "mp4",
      videoId: file.name,
      title: cleanName || "Local Jesus Video",
      creator: "This Device",
      badge: "Local Video File",
      category: "mine",
      isShort: true,
      isCustom: true,
      isLocalBlob: true,
      language: "en",
      watchUrl: blobUrl,
      embedUrl: blobUrl,
      thumbnail: "",
      verseSpec: { bookId: "john", chapter: 3, verse: 16, reference: "John 3:16" },
    };
    setLocalSessionVideos((prev) => [item, ...prev]);
    setAddModalOpen(false);
    setCategory("mine");
    setActiveIndex(0);
    showToast(`Loaded "${item.title}" for playback`);
  };

  return (
    <div className="relative flex flex-col h-[calc(100dvh-7.5rem-env(safe-area-inset-bottom))] md:h-[calc(100dvh-4rem)] w-full overflow-hidden bg-black text-[#f4f1ea]">
      {/* Compact Top Header */}
      <div className="shrink-0 border-b border-white/10 bg-[#0d1210] z-30">
        <div className="vf-container py-1.5 flex flex-col gap-1">
          {/* Row 1: Compact Mode Switch + Minimal Action Icons */}
          <div className="flex items-center justify-between gap-1.5">
            <div>{modeSwitcher}</div>

            <div className="flex items-center gap-0.5 rounded-full border border-white/15 bg-black/60 px-1 py-0.5">
              <button
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                aria-label="Search Jesus videos"
                className={`flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full transition-colors ${
                  searchOpen || submittedQuery
                    ? "bg-[#c8a96a] text-[#111513]"
                    : "text-white/85 hover:text-white"
                }`}
              >
                <Search className="h-3.5 w-3.5" />
              </button>

              {category !== "mine" && (
                <button
                  type="button"
                  onClick={handleReshuffle}
                  aria-label="Shuffle new random reels"
                  title="Shuffle fresh random reels"
                  className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full text-white/85 hover:text-[#e6c888] transition-colors"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setAddModalOpen(true)}
                aria-label="Add Video Reel"
                className="inline-flex h-6 sm:h-7 items-center gap-1 rounded-full bg-[#24382f] border border-[#c8a96a]/50 px-2 sm:px-2.5 text-[10px] sm:text-[11px] font-semibold text-[#f4f1ea] hover:border-[#c8a96a]"
              >
                <Plus className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[#e6c888]" />
                <span className="hidden sm:inline">Add</span>
              </button>
            </div>
          </div>

          {/* Row 2: Slim Single-Line Category Pills */}
          <div className="flex items-center gap-1 overflow-x-auto vf-no-scrollbar">
            {VIDEO_REEL_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryChange(cat.id)}
                  className={`rounded-full px-2.5 py-0.5 text-[10px] sm:text-[11px] font-medium whitespace-nowrap transition-all shrink-0 ${
                    active
                      ? "bg-[#c8a96a] text-[#111513] font-semibold"
                      : "border border-white/15 bg-white/5 text-white/80 hover:text-white"
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Collapsible Live Video Search Bar */}
          {searchOpen && (
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center gap-2 rounded-2xl border border-white/15 bg-black/75 px-3 py-1.5 max-w-md"
            >
              <Search className="h-3.5 w-3.5 text-[#e6c888] shrink-0" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search Chosen, BibleProject, Hindi..."
                className="w-full bg-transparent text-xs text-white placeholder:text-white/50 focus:outline-none"
              />
              {submittedQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setSubmittedQuery("");
                    setLoadingFeed(true);
                  }}
                  className="text-[11px] text-[#e6c888] hover:underline shrink-0"
                >
                  Clear
                </button>
              )}
              <button
                type="submit"
                className="rounded-full bg-[#c8a96a] px-2.5 py-0.5 text-[11px] font-semibold text-[#111513] shrink-0"
              >
                Go
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Main Stage Area */}
      <div className="relative flex-1 min-h-0 w-full overflow-hidden">
        {loadingFeed && category !== "mine" && displayedVideos.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center gap-3 text-center px-6">
            <Loader2 className="h-7 w-7 animate-spin text-[#e6c888]" />
            <p className="text-xs sm:text-sm text-white/75">
              Finding fresh random Jesus Reels...
            </p>
          </div>
        ) : category !== "mine" && displayedVideos.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center px-6 text-center space-y-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/5 border border-[#c8a96a]/40">
              <RotateCcw className="h-6 w-6 text-[#e6c888]" />
            </div>
            <div className="space-y-1 max-w-sm">
              <h2 className="font-serif-display text-xl font-medium text-white">
                All Caught Up for 30 Days
              </h2>
              <p className="text-xs text-white/70 leading-relaxed">
                {activeWatchedCount} watched reels are hidden for 1 month and will automatically return after 30 days.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {category !== "all" && (
                <button
                  type="button"
                  onClick={() => handleCategoryChange("all")}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#c8a96a] px-4 py-1.5 text-xs font-semibold text-[#111513]"
                >
                  Browse All Categories
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  clearWatchedHistory();
                  setLoadingFeed(true);
                  setRefreshNonce((n) => n + 1);
                  showToast("Cleared 30-day watched history");
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/25 px-4 py-1.5 text-xs font-medium text-white hover:border-[#c8a96a]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset 30-Day History
              </button>
            </div>
          </div>
        ) : category === "mine" && displayedVideos.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center px-6 text-center space-y-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/5 border border-[#c8a96a]/40">
              <Clapperboard className="h-6 w-6 text-[#e6c888]" />
            </div>
            <div className="space-y-1 max-w-sm">
              <h2 className="font-serif-display text-xl font-medium text-white">
                Add Jesus Videos or Clips
              </h2>
              <p className="text-xs text-white/70 leading-relaxed">
                Paste a YouTube, Shorts, Vimeo, Archive.org link, or pick a local video file.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setAddModalOpen(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#c8a96a] px-4 py-1.5 text-xs font-semibold text-[#111513]"
              >
                <Plus className="h-4 w-4" />
                Add Link or File
              </button>
              <button
                type="button"
                onClick={() => handleCategoryChange("all")}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/25 px-4 py-1.5 text-xs font-medium text-white"
              >
                Browse Feed
              </button>
            </div>
          </div>
        ) : (
          <div
            ref={containerRef}
            onScroll={handleScroll}
            tabIndex={0}
            aria-label="Jesus Video Reels Feed"
            className="absolute inset-0 overflow-y-scroll snap-y snap-mandatory scroll-smooth vf-no-scrollbar focus:outline-none touch-pan-y"
          >
            {displayedVideos.map((video, idx) => {
              const isActiveSlide = idx === safeIndex;
              const isNearbyYouTubeSlide =
                video.platform === "youtube" && Math.abs(idx - safeIndex) <= 1;
              const slidePaused =
                isActiveSlide && pauseState.slideId === video.id && pauseState.paused;
              const slideShouldPause = !isActiveSlide || slidePaused;
              const slideMuted = muted || !isActiveSlide;
              const otherIframeSrc =
                isActiveSlide && video.platform !== "mp4" && video.platform !== "youtube"
                  ? buildNonYouTubeIframeSrc(video, { autoplay: true, muted })
                  : "";

              return (
                <section
                  key={video.id}
                  aria-label={video.title}
                  className="relative h-full w-full snap-start snap-always shrink-0 flex flex-col bg-black overflow-hidden will-change-transform"
                >
                  {/* Video Player Theater Stage (Full-bleed on mobile, centered 9:16 / 16:9 on desktop) */}
                  <div className="relative flex-1 min-h-0 w-full">
                    <div
                      className="absolute inset-0 md:inset-4 flex items-center justify-center"
                      style={{ containerType: "size" }}
                    >
                      <div
                        className="relative w-full h-full md:rounded-2xl md:border md:border-white/15 md:overflow-hidden bg-black shadow-2xl"
                        style={
                          video.isShort
                            ? {
                                maxWidth: "min(100cqw, calc(100cqh * 9 / 16))",
                                maxHeight: "min(100cqh, calc(100cqw * 16 / 9))",
                              }
                            : {
                                maxWidth: "min(100cqw, calc(100cqh * 16 / 9), 56rem)",
                                maxHeight: "min(100cqh, calc(min(100cqw, 56rem) * 9 / 16))",
                              }
                        }
                      >
                        {isActiveSlide && video.platform === "mp4" ? (
                          <video
                            ref={mp4VideoRef}
                            key={video.embedUrl}
                            src={video.embedUrl}
                            autoPlay
                            loop
                            playsInline
                            muted={muted}
                            className="absolute inset-0 block h-full w-full object-contain bg-black pointer-events-none"
                          />
                        ) : isNearbyYouTubeSlide ? (
                          <YouTubeReelEmbed
                            videoId={video.videoId}
                            title={video.title}
                            muted={slideMuted}
                            paused={slideShouldPause}
                            isShort={Boolean(video.isShort)}
                            posterUrl={video.thumbnail || ""}
                          />
                        ) : isActiveSlide && otherIframeSrc ? (
                          <iframe
                            key={video.id}
                            src={otherIframeSrc}
                            title={video.title}
                            width="100%"
                            height="100%"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            className="absolute inset-0 block h-full w-full border-0 pointer-events-none"
                          />
                        ) : (
                          <div
                            className="absolute inset-0 bg-cover bg-center flex items-center justify-center"
                            style={
                              video.thumbnail
                                ? { backgroundImage: `url(${video.thumbnail})` }
                                : undefined
                            }
                          >
                            <div className="absolute inset-0 bg-black/40" />
                            <span className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full bg-black/70 border border-white/25 text-white">
                              <Play className="h-5 w-5 ml-0.5" fill="currentColor" />
                            </span>
                          </div>
                        )}

                        {/* Transparent Touch-Shield + Play/Pause Tap Layer (blocks YT Share/Like chrome & preserves vertical swipe) */}
                        {isActiveSlide && (
                          <button
                            type="button"
                            onClick={() => handleTogglePlayPause(video)}
                            aria-label={slidePaused ? "Play reel" : "Pause reel"}
                            className={`absolute inset-0 z-10 w-full h-full touch-pan-y cursor-pointer flex items-center justify-center transition-colors focus:outline-none ${
                              slidePaused ? "bg-black/45 backdrop-blur-[2px]" : "bg-transparent"
                            }`}
                          >
                            {slidePaused && (
                              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#c8a96a] text-[#111513] shadow-xl">
                                <Play className="h-7 w-7 ml-0.5" fill="currentColor" />
                              </span>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {/* Strict Minimal On-Stage Controls: ONLY Play/Pause & Mute/Unmute (+ Desktop Nav & My Reels Delete) */}
        {currentVideo && (
          <aside
            aria-label="Playback controls"
            className="absolute right-3 sm:right-5 bottom-4 md:top-1/2 md:-translate-y-1/2 md:bottom-auto z-30 flex flex-col items-center gap-2"
          >
            <button
              type="button"
              onClick={() => stepToIndex(safeIndex - 1)}
              disabled={safeIndex === 0}
              aria-label="Previous Video Reel"
              className="hidden md:flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white hover:border-[#c8a96a] disabled:opacity-30 transition-colors"
            >
              <ChevronUp className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => handleTogglePlayPause(currentVideo)}
              aria-label={isCurrentPaused ? "Play reel" : "Pause reel"}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/70 backdrop-blur-md text-white hover:border-[#c8a96a] active:scale-90 transition-all"
            >
              {isCurrentPaused ? (
                <Play className="h-4 w-4 ml-0.5" fill="currentColor" />
              ) : (
                <Pause className="h-4 w-4" fill="currentColor" />
              )}
            </button>

            <button
              type="button"
              aria-pressed={!muted}
              onClick={() => {
                setMuted((m) => !m);
                showToast(!muted ? "Muted" : "Unmuted");
              }}
              aria-label={muted ? "Unmute reel" : "Mute reel"}
              className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md active:scale-90 transition-all ${
                !muted
                  ? "bg-[#c8a96a] border-[#c8a96a] text-[#111513]"
                  : "border-white/25 bg-black/70 text-white hover:border-[#c8a96a]"
              }`}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            {category === "mine" && currentVideo.isCustom && (
              <button
                type="button"
                onClick={() => {
                  if (currentVideo.isLocalBlob) {
                    setLocalSessionVideos((prev) =>
                      prev.filter((item) => item.id !== currentVideo.id)
                    );
                  } else {
                    removeCustomVideo(currentVideo.id);
                  }
                  showToast("Removed custom reel");
                }}
                aria-label="Delete custom reel"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/75 text-white/80 hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => stepToIndex(safeIndex + 1)}
              disabled={safeIndex >= displayedVideos.length - 1}
              aria-label="Next Video Reel"
              className="hidden md:flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white hover:border-[#c8a96a] disabled:opacity-30 transition-colors"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </aside>
        )}
      </div>

      {/* Add Any Video Link / Local File Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/70 backdrop-blur-xs p-0 md:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Add Jesus Video Reel"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddModalOpen(false);
          }}
        >
          <div className="w-full max-w-lg rounded-t-3xl md:rounded-3xl border border-white/15 bg-[#151a18] text-white p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-serif-display text-xl font-medium text-[#f4f1ea]">
                  Add Any Jesus Video, Clip or Movie Link
                </h2>
                <p className="text-xs text-white/65 mt-0.5">
                  Supports YouTube, YouTube Shorts, Vimeo, Archive.org, direct MP4 URLs, or a local video file.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                aria-label="Close modal"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white/70 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddLinkSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">
                  Video URL (YouTube / Shorts / Vimeo / Archive / MP4)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="https://www.youtube.com/shorts/..."
                    className="w-full min-h-[40px] rounded-xl border border-white/20 bg-black/50 px-3 py-1.5 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#c8a96a]"
                  />
                  <button
                    type="button"
                    onClick={handleInspectUrl}
                    disabled={resolvingUrl || !linkUrl.trim()}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#c8a96a]/60 bg-[#c8a96a]/20 px-3 text-xs font-semibold text-[#e6c888] hover:bg-[#c8a96a]/30 disabled:opacity-50 shrink-0"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    {resolvingUrl ? "..." : "Fetch"}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    value={linkTitle}
                    onChange={(e) => setLinkTitle(e.target.value)}
                    placeholder="e.g., Jesus Walks on Water (The Chosen)"
                    className="w-full min-h-[40px] rounded-xl border border-white/20 bg-black/50 px-3 py-1.5 text-sm text-white focus:outline-none focus:border-[#c8a96a]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">
                    Creator / Series Name
                  </label>
                  <input
                    type="text"
                    value={linkCreator}
                    onChange={(e) => setLinkCreator(e.target.value)}
                    placeholder="e.g., The Chosen / BibleProject"
                    className="w-full min-h-[40px] rounded-xl border border-white/20 bg-black/50 px-3 py-1.5 text-sm text-white focus:outline-none focus:border-[#c8a96a]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">
                    Category
                  </label>
                  <select
                    value={linkCategory}
                    onChange={(e) => setLinkCategory(e.target.value)}
                    className="w-full min-h-[40px] rounded-xl border border-white/20 bg-black/50 px-3 py-1.5 text-sm text-white"
                  >
                    <option value="mine">My Added Reels</option>
                    <option value="series-movies">Series &amp; Movies</option>
                    <option value="animated">Animated Bible</option>
                    <option value="hindi">हिन्दी Clips</option>
                    <option value="sermons">Worship &amp; Sermons</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">
                    Paired Bible Verse (Optional)
                  </label>
                  <input
                    type="text"
                    value={linkVerseRef}
                    onChange={(e) => setLinkVerseRef(e.target.value)}
                    placeholder="e.g., John 3:16 or Matthew 14:27"
                    className="w-full min-h-[40px] rounded-xl border border-white/20 bg-black/50 px-3 py-1.5 text-sm text-white focus:outline-none focus:border-[#c8a96a]"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-white hover:border-[#c8a96a]">
                  <FolderPlus className="h-3.5 w-3.5 text-[#e6c888]" />
                  <span>Pick Local .mp4 File</span>
                  <input
                    type="file"
                    accept="video/*"
                    onChange={handleLocalFilePick}
                    className="hidden"
                  />
                </label>

                <button
                  type="submit"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#c8a96a] px-5 py-2 text-xs font-semibold text-[#111513] hover:opacity-95"
                >
                  <Plus className="h-4 w-4" />
                  Save to Video Reels
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
