"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  Check,
  Copy,
  Download,
  Languages,
  Share2,
  Sparkles,
  X,
} from "lucide-react";
import { copyToClipboard } from "@/lib/utils/share";
import { useAppShell } from "@/components/shared/AppContext";
import { useCompanionPassage } from "@/components/shared/HindiCompanionBlock";
import { parseScriptureReference } from "@/lib/bible/bibleReferences";
import { HINDI_TRANSLATION_ID } from "@/lib/bible/bibleTranslations";

const TEMPLATES = [
  {
    id: "minimal-parchment",
    name: "Minimal Parchment",
    bgStart: "#F8F6F0",
    bgEnd: "#EFE7D6",
    text: "#242724",
    accent: "#B59A69",
    muted: "#6C6E68",
    border: "rgba(36, 56, 47, 0.14)",
    defaultOrnament: "hairline",
  },
  {
    id: "botanical",
    name: "Botanical",
    bgStart: "#EEF2EC",
    bgEnd: "#DDE6DA",
    text: "#1F3028",
    accent: "#556B59",
    muted: "#5A695D",
    border: "rgba(36, 56, 47, 0.16)",
    defaultOrnament: "botanical",
  },
  {
    id: "modern-typography",
    name: "Modern Typography",
    bgStart: "#FCFAF6",
    bgEnd: "#F5F2EB",
    text: "#1D201D",
    accent: "#24382F",
    muted: "#747670",
    border: "rgba(36, 39, 36, 0.12)",
    defaultOrnament: "quote",
  },
  {
    id: "dark-elegant",
    name: "Dark Elegant",
    bgStart: "#121815",
    bgEnd: "#1D2721",
    text: "#F2EFE7",
    accent: "#B9A277",
    muted: "#A7B0A7",
    border: "rgba(185, 162, 119, 0.28)",
    defaultOrnament: "hairline",
  },
  {
    id: "soft-sunrise",
    name: "Soft Sunrise",
    bgStart: "#FAF1E6",
    bgEnd: "#F1DEC9",
    text: "#2D2620",
    accent: "#9E7852",
    muted: "#736355",
    border: "rgba(158, 120, 82, 0.22)",
    defaultOrnament: "divider",
  },
  {
    id: "nature",
    name: "Nature Forest",
    bgStart: "#24382F",
    bgEnd: "#17261F",
    text: "#F4F1E8",
    accent: "#C6B185",
    muted: "#B4C0B5",
    border: "rgba(198, 177, 133, 0.28)",
    defaultOrnament: "botanical",
  },
  {
    id: "minimal-monochrome",
    name: "Minimal Monochrome",
    bgStart: "#1E1F1E",
    bgEnd: "#141514",
    text: "#F5F5F3",
    accent: "#C8C8C4",
    muted: "#9A9B96",
    border: "rgba(255, 255, 255, 0.16)",
    defaultOrnament: "none",
  },
  {
    id: "candlelight-gold",
    name: "Candlelight Gold",
    seasonal: "Christmas",
    bgStart: "#FBF4E7",
    bgEnd: "#ECD9B8",
    text: "#2A2018",
    accent: "#9E7132",
    muted: "#6F5B45",
    border: "rgba(158, 113, 50, 0.25)",
    defaultOrnament: "hairline",
  },
  {
    id: "bethlehem-night",
    name: "Bethlehem Night",
    seasonal: "Christmas",
    bgStart: "#101725",
    bgEnd: "#1B293C",
    text: "#F5F2EA",
    accent: "#D7BE82",
    muted: "#A6B3C2",
    border: "rgba(215, 190, 130, 0.28)",
    defaultOrnament: "quote",
  },
  {
    id: "winter-evergreen",
    name: "Winter Evergreen",
    seasonal: "Christmas",
    bgStart: "#172A21",
    bgEnd: "#233C30",
    text: "#F6F2E8",
    accent: "#CEB783",
    muted: "#B4C4BA",
    border: "rgba(206, 183, 131, 0.28)",
    defaultOrnament: "botanical",
  },
];

const FORMATS = [
  { id: "portrait", label: "Instagram (4:5)", width: 1080, height: 1350, aspectClass: "aspect-[4/5]" },
  { id: "square", label: "Square (1:1)", width: 1080, height: 1080, aspectClass: "aspect-square" },
  { id: "story", label: "Reels / Status (9:16)", width: 1080, height: 1920, aspectClass: "aspect-[9/16]" },
  { id: "pinterest", label: "Story / Pin (2:3)", width: 1080, height: 1620, aspectClass: "aspect-[2/3]" },
  { id: "wallpaper", label: "Phone Wallpaper (9:16)", width: 1080, height: 1920, aspectClass: "aspect-[9/16]" },
];

const TYPOGRAPHY_OPTIONS = [
  { id: "serif", label: "Editorial Serif", canvasFont: "Georgia, 'Times New Roman', serif", cssClass: "font-scripture-newsreader" },
  { id: "classic", label: "Classic Book", canvasFont: "'Palatino Linotype', Palatino, Georgia, serif", cssClass: "font-scripture-lora" },
  { id: "modern", label: "Clean Sans", canvasFont: "system-ui, -apple-system, sans-serif", cssClass: "font-scripture-sans" },
];

function wrapCanvasText(ctx, text, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = testLine;
    }
  }
  if (line) lines.push(line);
  return lines;
}

const GREETING_PRESETS = [
  "To Jesus Be All Glory",
  "Jesus Is Lord · Phil 2:11",
  "The Name Above Every Name",
  "यीशु मसीह प्रभु है (Jesus Is Lord)",
  "Peace & Joy This Christmas",
  "Immanuel — God With Us",
];

async function renderVerseCardToBlob({
  text,
  secondaryText = "",
  secondaryLabel = "",
  secondaryIsHindi = true,
  reference,
  translation,
  template,
  format,
  typography,
  alignment,
  useGradient,
  customBg,
  showOrnament,
  greeting = "",
}) {
  const canvas = document.createElement("canvas");
  canvas.width = format.width;
  canvas.height = format.height;
  const ctx = canvas.getContext("2d");

  // Background
  if (useGradient && !customBg) {
    const grad = ctx.createLinearGradient(0, 0, format.width, format.height);
    grad.addColorStop(0, template.bgStart);
    grad.addColorStop(1, template.bgEnd);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = customBg || template.bgStart;
  }
  ctx.fillRect(0, 0, format.width, format.height);

  // Subtle ambient botanical/radial glow
  if (showOrnament) {
    ctx.save();
    ctx.strokeStyle = template.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(56, 56, format.width - 112, format.height - 112);

    if (template.defaultOrnament === "botanical") {
      ctx.strokeStyle = template.accent;
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(format.width - 110, 140, 150, Math.PI * 0.65, Math.PI * 1.15);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(110, format.height - 140, 150, -Math.PI * 0.35, Math.PI * 0.15);
      ctx.stroke();
    }
    ctx.restore();
  }

  const paddingX = 128;
  const maxWidth = format.width - paddingX * 2;
  const xPos = alignment === "center" ? format.width / 2 : paddingX;

  // Dynamic font sizing based on primary + optional bilingual companion length
  const cleanSecondary = String(secondaryText || "").trim();
  const totalLen = text.length + (cleanSecondary ? Math.round(cleanSecondary.length * 0.85) : 0);
  let fontSize = 46;
  if (totalLen > 420) fontSize = 26;
  else if (totalLen > 320) fontSize = 29;
  else if (totalLen > 240) fontSize = 33;
  else if (totalLen > 165) fontSize = 37;
  else if (totalLen > 105) fontSize = 41;
  else if (totalLen < 55) fontSize = 50;

  const lineHeight = Math.round(fontSize * 1.48);
  ctx.font = `400 ${fontSize}px ${typography.canvasFont}`;
  ctx.textAlign = alignment;
  ctx.textBaseline = "middle";

  const lines = wrapCanvasText(ctx, text, maxWidth);
  const secondaryFontSize = Math.max(20, Math.round(fontSize * 0.78));
  const secondaryLineHeight = Math.round(secondaryFontSize * 1.46);
  let secondaryLines = [];
  if (cleanSecondary) {
    ctx.font = secondaryIsHindi
      ? `400 ${secondaryFontSize}px 'Noto Sans Devanagari', system-ui, sans-serif`
      : `400 ${secondaryFontSize}px ${typography.canvasFont}`;
    secondaryLines = wrapCanvasText(ctx, cleanSecondary, maxWidth);
  }

  const primaryBlockHeight = lines.length * lineHeight;
  const secondaryBlockHeight =
    secondaryLines.length > 0 ? 34 + secondaryLines.length * secondaryLineHeight : 0;
  const blockHeight = primaryBlockHeight + secondaryBlockHeight;
  const startY = format.height / 2 - blockHeight / 2 - 20;
  const cleanGreeting = String(greeting || "").trim();

  if (cleanGreeting) {
    ctx.fillStyle = template.accent;
    ctx.font = `600 22px system-ui, -apple-system, sans-serif`;
    ctx.fillText(cleanGreeting.toUpperCase(), xPos, Math.max(125, startY - 118));
  }

  // Optional quote mark / ornament above verse
  if (showOrnament) {
    ctx.fillStyle = template.accent;
    if (template.seasonal) {
      // Minimal 4-point Bethlehem star ornament above quote
      const sx = xPos;
      const sy = startY - 68;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(sx, sy - 18);
      ctx.lineTo(sx + 5, sy - 5);
      ctx.lineTo(sx + 18, sy);
      ctx.lineTo(sx + 5, sy + 5);
      ctx.lineTo(sx, sy + 18);
      ctx.lineTo(sx - 5, sy + 5);
      ctx.lineTo(sx - 18, sy);
      ctx.lineTo(sx - 5, sy - 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      ctx.font = `500 54px Georgia, serif`;
      ctx.fillText("“", xPos, startY - 64);
    }
  }

  // Scripture text
  ctx.fillStyle = template.text;
  ctx.font = `400 ${fontSize}px ${typography.canvasFont}`;
  lines.forEach((line, idx) => {
    ctx.fillText(line, xPos, startY + idx * lineHeight);
  });

  if (secondaryLines.length > 0) {
    const secStartY = startY + primaryBlockHeight + 28;
    ctx.fillStyle = template.muted;
    ctx.font = secondaryIsHindi
      ? `400 ${secondaryFontSize}px 'Noto Sans Devanagari', system-ui, sans-serif`
      : `400 ${secondaryFontSize}px ${typography.canvasFont}`;
    secondaryLines.forEach((line, idx) => {
      ctx.fillText(line, xPos, secStartY + idx * secondaryLineHeight);
    });
  }

  // Divider + Reference
  const refY = startY + blockHeight + 48;
  ctx.strokeStyle = template.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (alignment === "center") {
    ctx.moveTo(xPos - 36, refY - 26);
    ctx.lineTo(xPos + 36, refY - 26);
  } else {
    ctx.moveTo(xPos, refY - 26);
    ctx.lineTo(xPos + 72, refY - 26);
  }
  ctx.stroke();

  ctx.fillStyle = template.accent;
  ctx.font = `600 25px system-ui, -apple-system, sans-serif`;
  const refLabel = secondaryLabel
    ? `${reference.toUpperCase()} (${translation})  •  ${secondaryLabel}`
    : `${reference.toUpperCase()}  •  ${translation}`;
  ctx.fillText(refLabel, xPos, refY + 12);

  // Subtle VerseBeliever watermark at bottom
  ctx.fillStyle = template.muted;
  ctx.globalAlpha = 0.72;
  ctx.font = `500 20px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("VerseBeliever", format.width / 2, format.height - 96);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png", 1);
  });
}

export default function VerseCardModal({
  verses,
  reference,
  defaultTemplateId = null,
  defaultFormatId = null,
  defaultGreeting = null,
  onClose,
}) {
  const { showToast } = useAppShell();

  const text = useMemo(
    () => (verses || []).map((v) => v.text).join(" "),
    [verses]
  );
  const translation = verses?.[0]?.translation || "WEB";
  const resolvedRef = reference || verses?.[0]?.reference || "";
  const parsedRef = useMemo(() => {
    const first = verses?.[0];
    if (first?.bookId && first?.chapter) {
      const last = verses?.[verses.length - 1];
      return {
        bookId: first.bookId,
        chapter: Number(first.chapter),
        verse: Number(first.verse) || 1,
        endVerse: last && Number(last.verse) > Number(first.verse) ? Number(last.verse) : undefined,
      };
    }
    const p = parseScriptureReference(resolvedRef);
    return p?.book
      ? { bookId: p.book.id, chapter: p.chapter, verse: p.verse, endVerse: p.endVerse }
      : null;
  }, [resolvedRef, verses]);

  const companion = useCompanionPassage({
    bookId: parsedRef?.bookId,
    chapter: parsedRef?.chapter,
    verse: parsedRef?.verse,
    endVerse: parsedRef?.endVerse,
    primaryTranslationId: verses?.[0]?.translationId || translation,
    enabled: Boolean(parsedRef?.bookId),
  });

  const [templateId, setTemplateId] = useState(
    () => defaultTemplateId || "minimal-parchment"
  );
  const [formatId, setFormatId] = useState(
    () => defaultFormatId || "portrait"
  );
  const [typoId, setTypoId] = useState("serif");
  const [alignment, setAlignment] = useState("center");
  const [useGradient, setUseGradient] = useState(true);
  const [customBg, setCustomBg] = useState("");
  const [showOrnament, setShowOrnament] = useState(true);
  const [includeBilingual, setIncludeBilingual] = useState(true);
  const [greeting, setGreeting] = useState(
    () =>
      defaultGreeting ||
      (defaultTemplateId === "candlelight-gold" ? "Peace & Joy This Christmas" : "")
  );
  const [exporting, setExporting] = useState(false);
  const dialogRef = useRef(null);

  const hasCompanionText = companion.status === "ok" && Boolean(companion.text);
  const activeSecondaryText = includeBilingual && hasCompanionText ? companion.text : "";
  const activeSecondaryLabel =
    includeBilingual && hasCompanionText
      ? companion.isPrimaryHindi
        ? `${companion.englishRef} (WEB)`
        : `${companion.hindiRef} · हिन्दी`
      : "";
  const activePrimaryIsHindi =
    verses?.[0]?.translationId === HINDI_TRANSLATION_ID || translation === "IRV";

  useEffect(() => {
    const timer = setTimeout(() => dialogRef.current?.focus(), 30);
    return () => clearTimeout(timer);
  }, []);

  const template = useMemo(
    () => TEMPLATES.find((t) => t.id === templateId) || TEMPLATES[0],
    [templateId]
  );
  const format = useMemo(
    () => FORMATS.find((f) => f.id === formatId) || FORMATS[0],
    [formatId]
  );
  const typography = useMemo(
    () => TYPOGRAPHY_OPTIONS.find((t) => t.id === typoId) || TYPOGRAPHY_OPTIONS[0],
    [typoId]
  );

  const previewBackground = customBg
    ? customBg
    : useGradient
    ? `linear-gradient(145deg, ${template.bgStart}, ${template.bgEnd})`
    : template.bgStart;

  const handleDownload = async () => {
    setExporting(true);
    try {
      const blob = await renderVerseCardToBlob({
        text,
        secondaryText: activeSecondaryText,
        secondaryLabel: activeSecondaryLabel,
        secondaryIsHindi: !activePrimaryIsHindi,
        reference: resolvedRef,
        translation,
        template,
        format,
        typography,
        alignment,
        useGradient,
        customBg,
        showOrnament,
        greeting,
      });
      if (!blob) throw new Error("Canvas export failed");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${resolvedRef.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-versebeliever.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast("Verse card downloaded as PNG");
    } catch {
      showToast("Unable to render image in this browser");
    } finally {
      setExporting(false);
    }
  };

  const handleShare = async () => {
    setExporting(true);
    try {
      const blob = await renderVerseCardToBlob({
        text,
        secondaryText: activeSecondaryText,
        secondaryLabel: activeSecondaryLabel,
        secondaryIsHindi: !activePrimaryIsHindi,
        reference: resolvedRef,
        translation,
        template,
        format,
        typography,
        alignment,
        useGradient,
        customBg,
        showOrnament,
        greeting,
      });
      const file =
        blob && typeof File !== "undefined"
          ? new File([blob], "versebeliever-card.png", { type: "image/png" })
          : null;

      if (file && navigator?.canShare?.({ files: [file] })) {
        await navigator.share({
          title: resolvedRef,
          text: `"${text}" — ${resolvedRef} (${translation})`,
          files: [file],
        });
        showToast("Shared verse card");
      } else if (navigator?.share) {
        await navigator.share({
          title: resolvedRef,
          text: `"${text}" — ${resolvedRef} (${translation})`,
        });
        showToast("Shared verse text");
      } else {
        await copyToClipboard(`"${text}" — ${resolvedRef} (${translation})`);
        showToast("Copied verse & reference to clipboard");
      }
    } catch (err) {
      if (err?.name !== "AbortError") {
        await copyToClipboard(`"${text}" — ${resolvedRef} (${translation})`);
        showToast("Copied verse & reference");
      }
    } finally {
      setExporting(false);
    }
  };

  const handleCopyText = async () => {
    await copyToClipboard(`"${text}" — ${resolvedRef} (${translation})`);
    showToast("Copied verse with reference");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 backdrop-blur-xs p-0 md:p-6 vf-animate-fade"
      role="dialog"
      aria-modal="true"
      aria-label="Verse Card Creator"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-5xl max-h-[92dvh] rounded-t-3xl md:rounded-3xl vf-card overflow-hidden flex flex-col vf-animate-sheet md:vf-animate-pop focus:outline-none"
      >
        {/* Mobile sheet drag handle */}
        <div className="flex justify-center pt-2.5 pb-1 md:hidden bg-[var(--vf-surface)]/55">
          <span className="h-1 w-10 rounded-full bg-[var(--vf-border-strong)]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--vf-border)] px-4 sm:px-5 py-3.5 md:py-4 bg-[var(--vf-surface)]/55">
          <div className="min-w-0 pr-2">
            <h2 className="font-serif-display text-xl font-medium text-[var(--vf-text)] truncate">
              Verse Card Studio
            </h2>
            <p className="text-xs text-[var(--vf-muted)] mt-0.5 truncate">
              Create and export a calm, shareable card for {resolvedRef}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close verse card studio"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/60 text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Studio Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-0 overflow-y-auto">
          {/* Live Preview */}
          <div className="lg:col-span-7 flex items-center justify-center p-4 sm:p-6 lg:p-8 bg-[var(--vf-bg)]/80 border-b lg:border-b-0 lg:border-r border-[var(--vf-border)]">
            <div
              className={`w-full ${
                format.id === "story"
                  ? "max-w-[185px] sm:max-w-[225px] lg:max-w-[255px]"
                  : "max-w-[235px] sm:max-w-[280px] lg:max-w-[340px]"
              } ${format.aspectClass} rounded-2xl shadow-[var(--vf-shadow-float)] p-5 sm:p-7 lg:p-9 flex flex-col justify-between relative overflow-hidden transition-all`}
              style={{
                background: previewBackground,
                color: template.text,
              }}
            >
              {showOrnament && (
                <div
                  className="pointer-events-none absolute inset-4 rounded-xl border"
                  style={{ borderColor: template.border }}
                />
              )}

              <div className="h-4" />

              <div
                className={`relative z-10 flex flex-col ${
                  alignment === "center" ? "items-center text-center" : "items-start text-left"
                }`}
              >
                {greeting.trim() && (
                  <span
                    className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.16em]"
                    style={{ color: template.accent }}
                  >
                    {greeting.trim()}
                  </span>
                )}
                {showOrnament && (
                  <span
                    className="font-serif-display text-3xl leading-none mb-2"
                    style={{ color: template.accent }}
                  >
                    {template.seasonal ? "✦" : "“"}
                  </span>
                )}
                <p
                  className={`${typography.cssClass} leading-relaxed transition-all`}
                  style={{
                    fontSize:
                      text.length + activeSecondaryText.length > 260
                        ? "0.78rem"
                        : text.length + activeSecondaryText.length > 150
                        ? "0.88rem"
                        : "1.02rem",
                  }}
                >
                  {text}
                </p>
                {activeSecondaryText && (
                  <p
                    lang={activePrimaryIsHindi ? "en" : "hi"}
                    className={`${
                      activePrimaryIsHindi ? typography.cssClass : "font-scripture-hindi"
                    } mt-2.5 leading-relaxed opacity-90`}
                    style={{
                      color: template.muted,
                      fontSize:
                        text.length + activeSecondaryText.length > 260 ? "0.7rem" : "0.78rem",
                    }}
                  >
                    {activeSecondaryText}
                  </p>
                )}
                <div
                  className="h-0.5 w-10 mt-4 mb-2 rounded-full"
                  style={{ backgroundColor: template.accent }}
                />
                <span
                  className="text-[10px] font-semibold uppercase tracking-[0.13em]"
                  style={{ color: template.accent }}
                >
                  {resolvedRef} • {translation}
                  {activeSecondaryLabel ? ` · ${activeSecondaryLabel}` : ""}
                </span>
              </div>

              <div
                className="relative z-10 text-center text-[10px] tracking-[0.18em] uppercase opacity-75"
                style={{ color: template.muted }}
              >
                VerseBeliever
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="lg:col-span-5 p-5 sm:p-6 space-y-5 overflow-y-auto">
            {/* Templates */}
            <div>
              <span className="block text-xs font-medium uppercase tracking-wider text-[var(--vf-muted)] mb-2.5">
                Template
              </span>
              <div className="grid grid-cols-2 gap-2">
                {TEMPLATES.map((tpl) => {
                  const active = tpl.id === templateId && !customBg;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setTemplateId(tpl.id);
                        setCustomBg("");
                      }}
                      className={`flex min-h-[40px] items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs transition-all ${
                        active
                          ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] font-medium text-[var(--vf-text)]"
                          : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-text-soft)] hover:border-[var(--vf-border-strong)]"
                      }`}
                    >
                      <span
                        className="h-4 w-4 rounded-full border border-black/10 shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${tpl.bgStart}, ${tpl.bgEnd})`,
                        }}
                      />
                      <span className="truncate">{tpl.name}</span>
                      {tpl.seasonal && (
                        <Sparkles
                          className="h-3 w-3 shrink-0 ml-auto text-[var(--vf-gold)]"
                          aria-label={tpl.seasonal}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Canvas Format */}
            <div>
              <span className="block text-xs font-medium uppercase tracking-wider text-[var(--vf-muted)] mb-2">
                Card Format
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {FORMATS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={formatId === f.id}
                    onClick={() => setFormatId(f.id)}
                    className={`min-h-[38px] rounded-xl border px-2.5 py-2 text-[11px] font-medium transition-colors ${
                      formatId === f.id
                        ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent"
                        : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Typography & Alignment */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="block text-xs font-medium uppercase tracking-wider text-[var(--vf-muted)] mb-2">
                  Typography
                </span>
                <select
                  value={typoId}
                  onChange={(e) => setTypoId(e.target.value)}
                  aria-label="Card typography"
                  className="w-full min-h-[42px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-2 text-base sm:text-xs text-[var(--vf-text)]"
                >
                  {TYPOGRAPHY_OPTIONS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-medium uppercase tracking-wider text-[var(--vf-muted)] mb-2">
                  Alignment
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    aria-pressed={alignment === "left"}
                    onClick={() => setAlignment("left")}
                    className={`flex min-h-[42px] items-center justify-center gap-1 rounded-xl border py-2 text-xs transition-colors ${
                      alignment === "left"
                        ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent"
                        : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                    }`}
                  >
                    <AlignLeft className="h-3.5 w-3.5" />
                    Left
                  </button>
                  <button
                    type="button"
                    aria-pressed={alignment === "center"}
                    onClick={() => setAlignment("center")}
                    className={`flex min-h-[42px] items-center justify-center gap-1 rounded-xl border py-2 text-xs transition-colors ${
                      alignment === "center"
                        ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent"
                        : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                    }`}
                  >
                    <AlignCenter className="h-3.5 w-3.5" />
                    Center
                  </button>
                </div>
              </div>
            </div>

            {/* Solid Color Swatches + Gradient & Frame Toggles */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-[var(--vf-muted)]">
                  Surface Tint
                </span>
                {customBg && (
                  <button
                    type="button"
                    onClick={() => setCustomBg("")}
                    className="text-[11px] text-[var(--vf-gold)] hover:underline"
                  >
                    Reset to template
                  </button>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {["#F8F6F0", "#F1EBDD", "#E3E9E1", "#1C2520", "#121815", "#24382F"].map(
                  (hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Set card background color ${hex}`}
                      onClick={() => setCustomBg(hex)}
                      className="h-9 w-9 sm:h-7 sm:w-7 rounded-full border border-[var(--vf-border-strong)] flex items-center justify-center"
                      style={{ backgroundColor: hex }}
                    >
                      {customBg === hex && (
                        <Check
                          className="h-3.5 w-3.5"
                          style={{
                            color: hex === "#1C2520" || hex === "#121815" || hex === "#24382F" ? "#F8F6F0" : "#242724",
                          }}
                        />
                      )}
                    </button>
                  )
                )}
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setCustomBg("");
                    setUseGradient((g) => !g);
                  }}
                  className={`min-h-[38px] rounded-full border px-3.5 py-1 text-xs transition-colors ${
                    useGradient && !customBg
                      ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                      : "border-[var(--vf-border)] text-[var(--vf-muted)]"
                  }`}
                >
                  Subtle Gradient: {useGradient && !customBg ? "On" : "Off"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowOrnament((o) => !o)}
                  className={`inline-flex min-h-[38px] items-center gap-1 rounded-full border px-3.5 py-1 text-xs transition-colors ${
                    showOrnament
                      ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                      : "border-[var(--vf-border)] text-[var(--vf-muted)]"
                  }`}
                >
                  <Sparkles className="h-3 w-3" />
                  Decorative Frame: {showOrnament ? "On" : "Off"}
                </button>
                {hasCompanionText && (
                  <button
                    type="button"
                    aria-pressed={includeBilingual}
                    onClick={() => setIncludeBilingual((p) => !p)}
                    className={`inline-flex min-h-[38px] items-center gap-1 rounded-full border px-3.5 py-1 text-xs transition-colors ${
                      includeBilingual
                        ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                        : "border-[var(--vf-border)] text-[var(--vf-muted)]"
                    }`}
                  >
                    <Languages className="h-3 w-3 text-[var(--vf-gold)]" />
                    Bilingual (EN + हिन्दी): {includeBilingual ? "On" : "Off"}
                  </button>
                )}
              </div>
            </div>

            {/* Optional Greeting / Seasonal Blessing */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="vf-card-greeting"
                  className="text-xs font-medium uppercase tracking-wider text-[var(--vf-muted)]"
                >
                  Seasonal Greeting (Optional)
                </label>
                {greeting && (
                  <button
                    type="button"
                    onClick={() => setGreeting("")}
                    className="text-[11px] text-[var(--vf-gold)] hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>
              <input
                id="vf-card-greeting"
                type="text"
                maxLength={48}
                value={greeting}
                onChange={(e) => setGreeting(e.target.value)}
                placeholder="e.g., Peace & Joy This Christmas"
                className="w-full min-h-[40px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)] px-3 py-1.5 text-base sm:text-xs text-[var(--vf-text)] placeholder:text-[var(--vf-muted)] focus:outline-none focus:border-[var(--vf-gold)]"
              />
              <div className="flex flex-wrap gap-1.5">
                {GREETING_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setGreeting(preset)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                      greeting === preset
                        ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                        : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Export & Share Actions (Desktop inside panel) */}
            <div className="hidden lg:flex pt-2 border-t border-[var(--vf-border)] flex-col gap-2.5">
              <button
                type="button"
                disabled={exporting}
                onClick={handleDownload}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2.5 text-sm font-medium hover:opacity-95 disabled:opacity-50 transition-opacity"
              >
                <Download className="h-4 w-4" />
                <span>{exporting ? "Rendering PNG..." : "Download PNG Card"}</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={exporting}
                  onClick={handleShare}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-4 py-2 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Share
                </button>
                <button
                  type="button"
                  onClick={handleCopyText}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-4 py-2 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy Verse
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile/Tablet Sticky Export Bar */}
        <div className="lg:hidden shrink-0 border-t border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/95 backdrop-blur-md px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] flex flex-col gap-2">
          <button
            type="button"
            disabled={exporting}
            onClick={handleDownload}
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2.5 text-sm font-medium hover:opacity-95 disabled:opacity-50 transition-opacity"
          >
            <Download className="h-4 w-4" />
            <span>{exporting ? "Rendering PNG..." : "Download PNG Card"}</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={exporting}
              onClick={handleShare}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-4 py-2 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share
            </button>
            <button
              type="button"
              onClick={handleCopyText}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-4 py-2 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Verse
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
