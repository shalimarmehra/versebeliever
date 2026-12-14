"use client";

import { Eye, Languages, Moon, Play, Pause, Sparkles, Sun, Wind } from "lucide-react";
import {
  VERIFIED_TRANSLATIONS,
  resolveTranslationId,
} from "@/lib/bible/bibleTranslations";

const AUTO_FLOW_OPTIONS = [
  { ms: 0, label: "Off" },
  { ms: 8000, label: "8s" },
  { ms: 15000, label: "15s" },
];

export default function MomentsAppearanceBody({
  preferences,
  theme,
  setTheme,
  updatePreference,
  autoAdvanceMs,
  onChangeAutoAdvance,
  breathGuide,
  onToggleBreathGuide,
  onClose,
}) {
  const activeTxId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--vf-muted)]">
          Moments &amp; Focus Controls
        </span>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full px-2.5 py-1 text-xs font-medium text-[var(--vf-forest)] hover:bg-[var(--vf-surface)]"
        >
          Done
        </button>
      </div>

      {/* Theme */}
      <div className="grid grid-cols-3 gap-1.5">
        {[
          { id: "light", label: "Ivory", icon: Sun },
          { id: "dark", label: "Night", icon: Moon },
          { id: "system", label: "Auto", icon: Eye },
        ].map((opt) => {
          const Icon = opt.icon;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTheme(opt.id)}
              className={`inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl border py-1.5 text-xs ${
                theme === opt.id
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent font-medium"
                  : "border-[var(--vf-border)] text-[var(--vf-muted)]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Font Size */}
      <div>
        <div className="flex items-center justify-between text-xs text-[var(--vf-muted)] mb-1">
          <span>Text Size</span>
          <span>{preferences.fontSize}px</span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {[16, 18, 20, 22, 24].map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => updatePreference("fontSize", sz)}
              className={`min-h-[38px] rounded-xl border text-xs ${
                preferences.fontSize === sz
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent font-medium"
                  : "border-[var(--vf-border)] text-[var(--vf-muted)]"
              }`}
            >
              {sz}
            </button>
          ))}
        </div>
      </div>

      {/* Font Family */}
      <div className="grid grid-cols-2 gap-1.5">
        {[
          { id: "serif-newsreader", label: "Newsreader" },
          { id: "serif-lora", label: "Lora" },
          { id: "serif-georgia", label: "Georgia" },
          { id: "sans-clean", label: "Modern Sans" },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => updatePreference("fontFamily", f.id)}
            className={`min-h-[38px] rounded-xl border text-xs ${
              preferences.fontFamily === f.id
                ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent font-medium"
                : "border-[var(--vf-border)] text-[var(--vf-muted)]"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Translation */}
      <div>
        <span className="block text-xs text-[var(--vf-muted)] mb-1">Translation</span>
        <div className="grid grid-cols-4 gap-1.5">
          {VERIFIED_TRANSLATIONS.slice(0, 4).map((tx) => {
            const active = activeTxId === tx.id;
            return (
              <button
                key={tx.id}
                type="button"
                onClick={() => updatePreference("translation", tx.id)}
                className={`min-h-[36px] rounded-xl border text-xs ${
                  active
                    ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent font-medium"
                    : "border-[var(--vf-border)] text-[var(--vf-muted)]"
                }`}
              >
                {tx.abbreviation}
              </button>
            );
          })}
        </div>
      </div>

      {/* Meditation & Red-Letter Toggles */}
      <div className="pt-2 border-t border-[var(--vf-border)] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--vf-text)]">
            {autoAdvanceMs > 0 ? (
              <Pause className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
            ) : (
              <Play className="h-3.5 w-3.5 text-[var(--vf-muted)]" />
            )}
            <span>Auto-Advance</span>
          </span>
          <div className="inline-flex rounded-full border border-[var(--vf-border)] p-0.5 bg-[var(--vf-surface)]/75">
            {AUTO_FLOW_OPTIONS.map((opt) => (
              <button
                key={opt.ms}
                type="button"
                onClick={() => onChangeAutoAdvance?.(opt.ms)}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                  autoAdvanceMs === opt.ms
                    ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                    : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          aria-pressed={breathGuide}
          onClick={onToggleBreathGuide}
          className={`w-full flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
            breathGuide
              ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)]/55 text-[var(--vf-text)]"
              : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <Wind className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
            <span>Stillness Breath Halo</span>
          </span>
          <span>{breathGuide ? "On" : "Off"}</span>
        </button>

        <button
          type="button"
          aria-pressed={preferences.showHindiInMoments !== false}
          onClick={() =>
            updatePreference(
              "showHindiInMoments",
              preferences.showHindiInMoments === false
            )
          }
          className={`w-full flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
            preferences.showHindiInMoments !== false
              ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)]/55 text-[var(--vf-text)]"
              : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <Languages className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
            <span>Hindi Below English (हिन्दी)</span>
          </span>
          <span>{preferences.showHindiInMoments !== false ? "On" : "Off"}</span>
        </button>

        <button
          type="button"
          aria-pressed={preferences.redLetter !== false}
          onClick={() => updatePreference("redLetter", preferences.redLetter === false)}
          className={`w-full flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
            preferences.redLetter !== false
              ? "border-[var(--vf-crimson)]/45 bg-[var(--vf-crimson-soft)]/55 text-[var(--vf-text)]"
              : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[var(--vf-crimson)]" />
            <span>Red-Letter (Words of Jesus)</span>
          </span>
          <span>{preferences.redLetter !== false ? "On" : "Off"}</span>
        </button>
      </div>
    </div>
  );
}
