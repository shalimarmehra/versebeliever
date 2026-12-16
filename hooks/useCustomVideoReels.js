"use client";

import { useCallback } from "react";
import { STORAGE_KEYS } from "@/lib/storage/localStorage";
import { useLocalStorageValue } from "@/hooks/useLocalStorageValue";
import { parseVideoUrl, suggestVerseForVideoTitle } from "@/data/jesusVideoCatalog";
import { formatVerseReference, parseScriptureReference } from "@/lib/bible/bibleReferences";

const EMPTY_CUSTOM_VIDEOS = [];

function normalizeCustomVideos(candidate, fallback) {
  if (!Array.isArray(candidate)) return fallback;
  return candidate.filter((item) => item && typeof item === "object" && item.id && item.embedUrl);
}

export function useCustomVideoReels() {
  const [customVideos, setCustomVideos, { hydrated }] = useLocalStorageValue(
    STORAGE_KEYS.CUSTOM_VIDEO_REELS,
    EMPTY_CUSTOM_VIDEOS,
    normalizeCustomVideos
  );

  const addCustomVideo = useCallback(
    ({ url, title, creator = "Personal Collection", category = "mine", verseRef = "", isShort = null }) => {
      const parsed = parseVideoUrl(url);
      if (!parsed) return null;

      const cleanTitle = String(title || "Jesus Video Reel").trim();
      const id = `custom:${parsed.platform}:${parsed.videoId}`;
      const parsedVerse = verseRef ? parseScriptureReference(String(verseRef).trim()) : null;
      const verseSpec = parsedVerse?.book
        ? {
            bookId: parsedVerse.book.id,
            chapter: parsedVerse.chapter,
            verse: parsedVerse.verse,
            endVerse: parsedVerse.endVerse,
            reference: formatVerseReference({
              bookId: parsedVerse.book.id,
              bookName: parsedVerse.book.name,
              chapter: parsedVerse.chapter,
              verse: parsedVerse.verse,
              endVerse: parsedVerse.endVerse,
            }),
          }
        : suggestVerseForVideoTitle(cleanTitle);

      const record = {
        id,
        platform: parsed.platform,
        videoId: parsed.videoId,
        title: cleanTitle,
        creator: String(creator || "Personal Collection").trim(),
        badge: isShort ?? parsed.isShort ? "Custom Reel · Short" : "Custom Video",
        category: category || "mine",
        isShort: Boolean(isShort ?? parsed.isShort),
        isCustom: true,
        language: /[\u0900-\u097F]/.test(cleanTitle) ? "hi" : "en",
        watchUrl: parsed.watchUrl,
        embedUrl: parsed.embedUrl,
        thumbnail: parsed.thumbnail || "",
        verseSpec,
        addedAt: new Date().toISOString(),
      };

      setCustomVideos((prev) => {
        const filtered = prev.filter((item) => item.id !== record.id);
        return [record, ...filtered];
      });
      return record;
    },
    [setCustomVideos]
  );

  const removeCustomVideo = useCallback(
    (id) => {
      setCustomVideos((prev) => prev.filter((item) => item.id !== id));
    },
    [setCustomVideos]
  );

  return {
    customVideos,
    hydrated,
    addCustomVideo,
    removeCustomVideo,
  };
}
