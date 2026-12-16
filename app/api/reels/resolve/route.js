import { NextResponse } from "next/server";
import { parseVideoUrl, suggestVerseForVideoTitle } from "@/data/jesusVideoCatalog";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const rawUrl = searchParams.get("url") || "";
  const parsed = parseVideoUrl(rawUrl);

  if (!parsed) {
    return NextResponse.json(
      {
        status: "error",
        error:
          "Unsupported URL. Paste a YouTube link, YouTube Shorts link, Vimeo link, Archive.org link, or direct .mp4 URL.",
      },
      { status: 400 }
    );
  }

  let title = "";
  let creator = "";
  let thumbnail = parsed.thumbnail || "";
  let embeddable = true;

  if (parsed.platform === "youtube") {
    try {
      const res = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(parsed.watchUrl)}&format=json`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (res.ok) {
        const meta = await res.json();
        title = meta.title || "";
        creator = meta.author_name || "";
        thumbnail = meta.thumbnail_url || thumbnail;
      } else if (res.status === 401 || res.status === 403) {
        embeddable = false;
      }
    } catch {
      // Offline / network fallback still returns parsed video metadata cleanly
    }
  } else if (parsed.platform === "vimeo") {
    try {
      const res = await fetch(
        `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(parsed.watchUrl)}`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (res.ok) {
        const meta = await res.json();
        title = meta.title || "";
        creator = meta.author_name || "";
        thumbnail = meta.thumbnail_url || thumbnail;
      }
    } catch {
      // Ignore metadata error
    }
  } else if (parsed.platform === "archive") {
    try {
      const res = await fetch(
        `https://archive.org/metadata/${encodeURIComponent(parsed.videoId)}`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (res.ok) {
        const meta = await res.json();
        const doc = meta?.metadata || {};
        title = Array.isArray(doc.title) ? doc.title[0] : doc.title || parsed.videoId;
        creator = Array.isArray(doc.creator)
          ? doc.creator[0]
          : doc.creator || "Internet Archive";
        const files = Array.isArray(meta?.files) ? meta.files : [];
        const mp4 = files.find(
          (f) => typeof f.name === "string" && /\.mp4$/i.test(f.name)
        );
        if (mp4) {
          parsed.platform = "mp4";
          parsed.embedUrl = `https://archive.org/download/${encodeURIComponent(
            parsed.videoId
          )}/${encodeURIComponent(mp4.name)}`;
        }
      }
    } catch {
      // Ignore
    }
  }

  const finalTitle = title || "Jesus Video Clip";
  return NextResponse.json({
    status: "ok",
    item: {
      id: `custom:${parsed.platform}:${parsed.videoId}`,
      platform: parsed.platform,
      videoId: parsed.videoId,
      title: finalTitle,
      creator: creator || "Christian Creator",
      isShort: parsed.isShort,
      watchUrl: parsed.watchUrl,
      embedUrl: parsed.embedUrl,
      thumbnail,
      embeddable,
      suggestedVerse: suggestVerseForVideoTitle(finalTitle),
    },
  });
}
