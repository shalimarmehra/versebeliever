/**
 * Clipboard and Web Share helpers with clean fallbacks.
 */

export async function copyToClipboard(text) {
  if (typeof window === "undefined") return false;
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand below
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.pointerEvents = "none";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export async function shareContent({ title, text, url }) {
  if (typeof window === "undefined") return { method: "none", ok: false };

  if (navigator?.share) {
    try {
      await navigator.share({ title, text, url });
      return { method: "native", ok: true };
    } catch (err) {
      if (err?.name === "AbortError") {
        return { method: "cancelled", ok: false };
      }
    }
  }

  const copied = await copyToClipboard(url ? `${text}\n\n${url}` : text);
  return { method: "clipboard", ok: copied };
}
