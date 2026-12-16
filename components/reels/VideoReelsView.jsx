"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  ExternalLink,
  FolderPlus,
  Heart,
  HeartHandshake,
  Link2,
  Play,
  Plus,
  Search,
  Share2,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  CURATED_FALLBACK_VIDEOS,
  VIDEO_REEL_CATEGORIES,
  parseVideoUrl,
} from "@/data/jesusVideoCatalog";
import { buildPrayBackToJesusTemplate } from "@/data/jesusGloryData";
import { useCustomVideoReels } from "@/hooks/useCustomVideoReels";
import { usePrayers } from "@/hooks/usePrayers";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";
import { useAppShell } from "@/components/shared/AppContext";
import { shareContent } from "@/lib/utils/share";

function buildIframeSrc(item, { autoplay = true, muted = true } = {}) {
  if (!item?.embedUrl) return "";
  if (item.platform === "youtube") {
    const base = `https://www.youtube-nocookie.com/embed/${item.videoId}`;
    const params = new URLSearchParams({
      rel: "0",
      modestbranding: "1",
      playsinline: "1",
      autoplay: autoplay ? "1" : "0",
      mute: muted ? "1" : "0",
    });
    return `${base}?${params.toString()}`;
  }
  if (item.platform === "vimeo") {
    const sep = item.embedUrl.includes("?") ? "&" : "?";
    return `${item.embedUrl}${sep}autoplay=${autoplay ? "1" : "0"}&muted=${muted ? "1" : "0"}`;
  }
  return item.embedUrl;
}

export default function VideoReelsView({ modeSwitcher = null }) {
  const hydrated = useIsHydrated();
  const { customVideos, addCustomVideo, removeCustomVideo } = useCustomVideoReels();
  const { addPrayer } = usePrayers();
  const { showToast } = useAppShell();

  const [category, setCategory] = useState("all");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");

  const [serverItems, setServerItems] = useState(() =>
    CURATED_FALLBACK_VIDEOS.map((it) => ({
      ...it,
      embedUrl: `https://www.youtube-nocookie.com/embed/${it.videoId}?rel=0&modestbranding=1&playsinline=1`,
      source: "curated-fallback",
    }))
  );
  const [, setLoadingFeed] = useState(true);

  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPlayEmbed, setAutoPlayEmbed] = useState(true);
  const [muted, setMuted] = useState(true);
  const [likedIds, setLikedIds] = useState({});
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

  // Fetch real public videos from /api/reels/feed whenever category or search changes
  useEffect(() => {
    if (category === "mine") {
      return;
    }
    let cancelled = false;
    const params = new URLSearchParams({
      category,
      q: submittedQuery,
    });
    fetch(`/api/reels/feed?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        if (data?.status === "ok" && Array.isArray(data.items) && data.items.length > 0) {
          setServerItems(data.items);
        }
        setLoadingFeed(false);
      })
      .catch(() => {
        if (!cancelled) setLoadingFeed(false);
      });

    return () => {
      cancelled = true;
    };
  }, [category, submittedQuery]);

  const displayedVideos = useMemo(() => {
    const saved = hydrated ? [...localSessionVideos, ...customVideos] : [];
    if (category === "mine") {
      if (!submittedQuery.trim()) return saved;
      const q = submittedQuery.trim().toLowerCase();
      return saved.filter((v) =>
        `${v.title} ${v.creator}`.toLowerCase().includes(q)
      );
    }

    // Blend user's added links at the start if category matches or on "all"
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
    if (nextCat !== "mine") setLoadingFeed(true);
    setCategory(nextCat);
    setActiveIndex(0);
    if (containerRef.current) {
      containerRef.current.scrollTo({ top: 0, behavior: "auto" });
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setLoadingFeed(true);
    setSubmittedQuery(searchInput.trim());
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

  const handlePrayForClip = (video) => {
    const spec = video?.verseSpec || {};
    addPrayer({
      ...buildPrayBackToJesusTemplate({
        reference: spec.reference || "Philippians 2:9",
        text: video.title,
        jesusTitle: "Lord Jesus Christ",
        prayerPrompt: `Thank You Jesus for this reminder from "${video.title}" (${video.creator}).`,
      }),
      bookId: spec.bookId || "philippians",
      chapter: spec.chapter || 2,
      verse: spec.verse || 9,
    });
    showToast("Saved worship prayer to Prayer Journal");
  };

  return (
    <div className="relative flex flex-col h-[calc(100dvh-7.5rem-env(safe-area-inset-bottom))] md:h-[calc(100dvh-4rem)] w-full overflow-hidden bg-[#0a0d0c] text-[#f4f1ea]">
      {/* Top Control Header (aligned to .vf-container, cleanly above video stage) */}
      <div className="shrink-0 border-b border-white/10 bg-[#0d1210] z-30">
        <div className="vf-container py-2 flex flex-col gap-2">
          {/* Row 1: Mode Pill + Crisp Icon Controls */}
          <div className="flex items-center justify-between gap-2">
            <div>{modeSwitcher}</div>

            <div className="flex items-center gap-1 rounded-full border border-white/15 bg-black/60 px-1.5 py-1">
              <button
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                aria-label="Search Jesus videos"
                className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                  searchOpen || submittedQuery
                    ? "bg-[#c8a96a] text-[#111513]"
                    : "text-white/85 hover:text-white"
                }`}
              >
                <Search className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                aria-pressed={!muted}
                onClick={() => {
                  setMuted((m) => !m);
                  showToast(!muted ? "Sound muted" : "Sound unmuted");
                }}
                aria-label={muted ? "Unmute video" : "Mute video"}
                className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                  !muted ? "bg-[#c8a96a]/25 text-[#e6c888]" : "text-white/85 hover:text-white"
                }`}
              >
                {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => setAddModalOpen(true)}
                aria-label="Add Video Reel"
                className="inline-flex h-7 items-center gap-1 rounded-full bg-[#24382f] border border-[#c8a96a]/50 px-2.5 text-[11px] font-semibold text-[#f4f1ea] hover:border-[#c8a96a]"
              >
                <Plus className="h-3.5 w-3.5 text-[#e6c888]" />
                <span>Add</span>
              </button>
            </div>
          </div>

          {/* Row 2: Single-Line Horizontal Scrollable Category Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar">
            {VIDEO_REEL_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryChange(cat.id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium whitespace-nowrap transition-all shrink-0 ${
                    active
                      ? "bg-[#c8a96a] text-[#111513] font-semibold shadow-xs"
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
        {/* Empty Custom Reels Prompt */}
        {category === "mine" && displayedVideos.length === 0 ? (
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
              const iframeSrc =
                isActiveSlide && autoPlayEmbed && video.platform !== "mp4"
                  ? buildIframeSrc(video, { autoplay: true, muted })
                  : "";

              return (
                <section
                  key={video.id}
                  aria-label={video.title}
                  className="relative h-full w-full snap-start snap-always shrink-0 flex flex-col bg-black overflow-hidden"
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
                          key={video.embedUrl}
                          src={video.embedUrl}
                          controls
                          autoPlay
                          loop
                          playsInline
                          muted={muted}
                          className="absolute inset-0 block h-full w-full object-contain bg-black"
                        />
                      ) : isActiveSlide && autoPlayEmbed && iframeSrc ? (
                        <iframe
                          key={`${video.id}:${muted ? "m" : "s"}`}
                          src={iframeSrc}
                          title={video.title}
                          width="100%"
                          height="100%"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                          className="absolute inset-0 block h-full w-full border-0"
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
                          <button
                            type="button"
                            onClick={() => setAutoPlayEmbed(true)}
                            className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full bg-[#c8a96a] text-[#111513] shadow-lg"
                            aria-label={`Play ${video.title}`}
                          >
                            <Play className="h-6 w-6 ml-0.5" fill="currentColor" />
                          </button>
                        </div>
                      )}
                      </div>
                    </div>
                  </div>

                  {/* Clean Aligned Bottom Info Bar (Never Overlaps Video Controls) */}
                  <div className="shrink-0 w-full border-t border-white/10 bg-[#0d1210]/95">
                    <div className="vf-container py-2.5 pr-12 sm:pr-14 md:pr-16 space-y-1">
                      <div className="flex items-center gap-2 text-[11px] font-semibold text-[#e6c888]">
                        <span>{video.creator}</span>
                        <span className="text-white/40">•</span>
                        <span className="text-white/75 font-normal">
                          {video.isShort ? "Short" : "Video"} · {idx + 1}/{displayedVideos.length}
                        </span>
                      </div>

                      <h2 className="text-xs sm:text-sm font-medium text-white leading-snug line-clamp-2">
                        {video.title}
                      </h2>

                      <div className="flex items-center gap-2 pt-0.5">
                        {video.verseSpec && (
                          <Link
                            href={`/read?book=${video.verseSpec.bookId || "john"}&chapter=${
                              video.verseSpec.chapter || 3
                            }&verse=${video.verseSpec.verse || 16}`}
                            className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-[11px] font-medium text-white hover:bg-[#c8a96a] hover:text-[#111513] transition-colors"
                          >
                            <BookOpen className="h-3 w-3 text-[#e6c888]" />
                            <span>{video.verseSpec.reference}</span>
                          </Link>
                        )}
                        {video.watchUrl && !video.isLocalBlob && (
                          <a
                            href={video.watchUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] text-white/80 hover:text-white"
                          >
                            <ExternalLink className="h-2.5 w-2.5" />
                            <span>Open</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {/* Balanced Right Action Rail Aligned Inside Container Gutter */}
        {currentVideo && (
          <aside
            aria-label="Video Reel controls"
            className="absolute right-[4%] sm:right-5 bottom-3 md:top-1/2 md:-translate-y-1/2 md:bottom-auto z-30 flex flex-col items-center gap-2"
          >
            <button
              type="button"
              onClick={() => stepToIndex(safeIndex - 1)}
              disabled={safeIndex === 0}
              aria-label="Previous Video Reel"
              className="hidden md:flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white disabled:opacity-30"
            >
              <ChevronUp className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setLikedIds((prev) => ({
                  ...prev,
                  [currentVideo.id]: !prev[currentVideo.id],
                }));
                showToast(likedIds[currentVideo.id] ? "Removed like" : "Loved reel");
              }}
              className="flex flex-col items-center gap-0.5"
              aria-label="Like video"
            >
              <span
                className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border backdrop-blur-md transition-all active:scale-90 ${
                  likedIds[currentVideo.id]
                    ? "bg-red-500/25 border-red-400 text-red-400"
                    : "border-white/20 bg-black/75 text-white"
                }`}
              >
                <Heart
                  className="h-4 w-4"
                  fill={likedIds[currentVideo.id] ? "currentColor" : "none"}
                />
              </span>
              <span className="text-[10px] font-medium text-white/80">
                {likedIds[currentVideo.id] ? "Loved" : "Love"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handlePrayForClip(currentVideo)}
              className="flex flex-col items-center gap-0.5"
              aria-label="Pray about this video"
            >
              <span className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-white/20 bg-black/75 backdrop-blur-md text-white hover:border-[#e6c888] active:scale-90 transition-all">
                <HeartHandshake className="h-4 w-4 text-[#e6c888]" />
              </span>
              <span className="text-[10px] font-medium text-white/80">Pray</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                const res = await shareContent({
                  title: currentVideo.title,
                  text: `${currentVideo.title} — ${currentVideo.creator}\n${currentVideo.watchUrl}`,
                });
                if (res.ok) showToast("Copied link");
              }}
              className="flex flex-col items-center gap-0.5"
              aria-label="Share video"
            >
              <span className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-white/20 bg-black/75 backdrop-blur-md text-white hover:border-[#e6c888] active:scale-90 transition-all">
                <Share2 className="h-4 w-4" />
              </span>
              <span className="text-[10px] font-medium text-white/80">Share</span>
            </button>

            {currentVideo.isCustom && (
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
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/75 text-white/70 hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => stepToIndex(safeIndex + 1)}
              disabled={safeIndex >= displayedVideos.length - 1}
              aria-label="Next Video Reel"
              className="hidden md:flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white disabled:opacity-30"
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
