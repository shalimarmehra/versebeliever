"use client";

import { useState } from "react";

/**
 * Renders the signed-in Google user's profile avatar with a deterministic initial-letter
 * fallback when offline or when a remote Google avatar URL fails to load.
 */
export default function UserAvatar({
  user,
  sizeClass = "h-8 w-8",
  textSizeClass = "text-xs",
  alt = "",
  className = "",
}) {
  const [failedUrl, setFailedUrl] = useState("");
  const imageUrl = user?.image || "";
  const showImage = Boolean(imageUrl && imageUrl !== failedUrl);
  const initial = (user?.name || user?.email || "V").slice(0, 1).toUpperCase();

  if (showImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={imageUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailedUrl(imageUrl)}
        className={`${sizeClass} rounded-full object-cover shrink-0 ${className}`.trim()}
      />
    );
  }

  return (
    <span
      aria-hidden={alt ? undefined : true}
      className={`flex ${sizeClass} items-center justify-center rounded-full bg-[var(--vf-forest)] ${textSizeClass} font-semibold text-[var(--vf-accent-text)] shrink-0 ${className}`.trim()}
    >
      {initial}
    </span>
  );
}
