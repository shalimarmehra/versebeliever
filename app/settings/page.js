"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  CalendarPlus,
  Check,
  Cloud,
  Database,
  Download,
  ExternalLink,
  Eye,
  Globe,
  History,
  LogIn,
  LogOut,
  Moon,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from "lucide-react";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useTheme } from "@/hooks/useTheme";
import { useAppShell } from "@/components/shared/AppContext";
import { useAccount } from "@/components/shared/AccountSyncBridge";
import UserAvatar from "@/components/shared/UserAvatar";
import {
  clearBibleClientCache,
  clearCustomDataset,
  fetchTranslations,
  getOfflineCacheStats,
  getSampleCoverage,
  loadChapter,
  saveCustomDataset,
} from "@/lib/bible/bibleProvider";
import {
  DEFAULT_TRANSLATION_ID,
  HINDI_TRANSLATION_ID,
  VERIFIED_TRANSLATIONS,
  getTranslationMeta,
  resolveTranslationId,
} from "@/lib/bible/bibleTranslations";
import { STORAGE_KEYS, getLocalStorageUsageReport } from "@/lib/storage/localStorage";
import {
  buildUserDataBackupBundle,
  downloadUserDataBackup,
  listRecoverySnapshots,
  restoreUserDataBundle,
  rollbackToSnapshot,
  validateBackupPayload,
} from "@/lib/storage/dataBackup";
import { useLocalStorageValue, useIsHydrated } from "@/hooks/useLocalStorageValue";
import {
  downloadReminderIcs,
  formatReminderTime,
  getNotificationPermission,
  requestNotificationPermission,
  showGentleReminderNotification,
} from "@/lib/utils/reminders";

export default function SettingsPage() {
  const { preferences, updatePreference, updatePreferences, resetPreferences } =
    useReadingPreferences();
  const { theme, setTheme } = useTheme();
  const { showToast } = useAppShell();
  const {
    user,
    isAuthenticated,
    syncState,
    lastSyncedAt,
    syncError,
    syncNow,
    signInWithGoogle,
    signOutAccount,
  } = useAccount();

  const [customDataset] = useLocalStorageValue(STORAGE_KEYS.CUSTOM_DATASET, null);
  const hydrated = useIsHydrated();
  const [importError, setImportError] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const [notifPerm, setNotifPerm] = useState(() => getNotificationPermission());
  const [translations, setTranslations] = useState(VERIFIED_TRANSLATIONS);
  const [refreshingTx, setRefreshingTx] = useState(false);
  const [cacheStats, setCacheStats] = useState(null);
  const [storageUsage, setStorageUsage] = useState(null);
  const [pendingRestore, setPendingRestore] = useState(null);
  const [restoreMode, setRestoreMode] = useState("merge");
  const [backupError, setBackupError] = useState("");
  const [snapshots, setSnapshots] = useState([]);
  const [confirmRollbackId, setConfirmRollbackId] = useState(null);
  const [activeSection, setActiveSection] = useState("all");
  const [diagVersion, setDiagVersion] = useState(0);
  const [googleReady, setGoogleReady] = useState(false);
  const [preloadState, setPreloadState] = useState({
    running: false,
    done: 0,
    total: 0,
    failed: 0,
  });

  const handlePreloadHindiPack = async () => {
    if (preloadState.running) return;
    const targets = [
      ...Array.from({ length: 21 }, (_, i) => ({ bookId: "john", chapter: i + 1 })),
      { bookId: "matthew", chapter: 5 },
      { bookId: "matthew", chapter: 6 },
      { bookId: "matthew", chapter: 7 },
      { bookId: "luke", chapter: 1 },
      { bookId: "luke", chapter: 2 },
      { bookId: "luke", chapter: 15 },
      { bookId: "psalms", chapter: 23 },
      { bookId: "psalms", chapter: 27 },
      { bookId: "psalms", chapter: 46 },
      { bookId: "psalms", chapter: 91 },
      { bookId: "psalms", chapter: 121 },
      { bookId: "proverbs", chapter: 3 },
      { bookId: "romans", chapter: 5 },
      { bookId: "romans", chapter: 8 },
      { bookId: "romans", chapter: 12 },
      { bookId: "philippians", chapter: 4 },
      { bookId: "ephesians", chapter: 2 },
      { bookId: "isaiah", chapter: 40 },
      { bookId: "isaiah", chapter: 41 },
    ];
    setPreloadState({ running: true, done: 0, total: targets.length, failed: 0 });
    let failedCount = 0;
    for (let i = 0; i < targets.length; i += 1) {
      const target = targets[i];
      const [hiRes] = await Promise.all([
        loadChapter(target.bookId, target.chapter, {
          translation: HINDI_TRANSLATION_ID,
          sourceMode: "auto",
        }),
        loadChapter(target.bookId, target.chapter, {
          translation: DEFAULT_TRANSLATION_ID,
          sourceMode: "auto",
        }),
      ]);
      if (hiRes?.status !== "ok") failedCount += 1;
      setPreloadState({
        running: i + 1 < targets.length,
        done: i + 1,
        total: targets.length,
        failed: failedCount,
      });
    }
    await refreshDiagnostics();
    showToast(
      failedCount === 0
        ? `Cached ${targets.length} bilingual EN + हिन्दी chapters offline!`
        : `Cached ${targets.length - failedCount}/${targets.length} Hindi chapters offline`
    );
  };

  const sampleCoverage = getSampleCoverage();
  const activeTranslationId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });
  const activeTranslation = getTranslationMeta(activeTranslationId) || VERIFIED_TRANSLATIONS[0];

  const refreshDiagnostics = async () => {
    const [stats, snaps] = await Promise.all([
      getOfflineCacheStats(),
      listRecoverySnapshots(),
    ]);
    setCacheStats(stats);
    setSnapshots(snaps);
    setStorageUsage(getLocalStorageUsageReport());
    setDiagVersion((prev) => prev + 1);
  };

  useEffect(() => {
    let cancelled = false;
    fetchTranslations({ sourceMode: preferences.dataSourceMode || "auto" }).then((list) => {
      if (!cancelled && Array.isArray(list) && list.length > 0) {
        setTranslations(list);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [preferences.dataSourceMode]);

  const googleAuthEnabled = process.env.NEXT_PUBLIC_ENABLE_GOOGLE_AUTH === "true";

  useEffect(() => {
    if (!hydrated || isAuthenticated || !googleAuthEnabled) return;
    let cancelled = false;
    fetch("/api/auth/providers")
      .then((res) => (res.ok ? res.json() : null))
      .then((providers) => {
        if (!cancelled) {
          setGoogleReady(Boolean(providers?.google));
        }
      })
      .catch(() => {
        if (!cancelled) setGoogleReady(false);
      });
    return () => {
      cancelled = true;
    };
  }, [googleAuthEnabled, hydrated, isAuthenticated]);

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    Promise.all([getOfflineCacheStats(), listRecoverySnapshots()]).then(([stats, snaps]) => {
      if (cancelled) return;
      setCacheStats(stats);
      setSnapshots(snaps);
      setStorageUsage(getLocalStorageUsageReport());
    });
    return () => {
      cancelled = true;
    };
  }, [hydrated]);

  const liveUserSummary = useMemo(() => {
    if (!hydrated || diagVersion < 0) return null;
    return buildUserDataBackupBundle().summary;
  }, [hydrated, diagVersion]);

  const handleSelectBackupFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBackupError("");
    setPendingRestore(null);

    try {
      const text = await file.text();
      const validation = validateBackupPayload(text);
      if (!validation.ok) {
        setBackupError(validation.errors.join(" "));
        return;
      }
      setPendingRestore({
        filename: file.name,
        summary: validation.summary,
        warnings: validation.warnings,
        normalizedData: validation.normalizedData,
      });
    } catch {
      setBackupError("Could not read selected backup file.");
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestore?.normalizedData) return;
    const res = await restoreUserDataBundle(pendingRestore.normalizedData, {
      mode: restoreMode,
      createBackupSnapshot: true,
    });
    if (!res.ok) {
      setBackupError(res.error || "Failed to restore backup.");
      return;
    }
    setPendingRestore(null);
    setBackupError("");
    await refreshDiagnostics();
    showToast(
      restoreMode === "merge"
        ? "Backup merged safely (pre-restore snapshot saved)"
        : "Backup restored (pre-restore snapshot saved)"
    );
  };

  const customInfo = useMemo(() => {
    if (!customDataset?.chapters) return null;
    return {
      name: customDataset.meta?.name || "Imported Local Dataset",
      translation: customDataset.meta?.translation || "CUSTOM",
      bookCount: Object.keys(customDataset.chapters).length,
    };
  }, [customDataset]);

  const handleImportJson = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError("");
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = saveCustomDataset(parsed);
      if (!res.ok) {
        setImportError(res.error);
        return;
      }
      showToast("Custom Bible dataset imported locally");
    } catch {
      setImportError("Could not parse JSON file. Ensure valid JSON format.");
    }
  };

  const previewFontClass =
    preferences.fontFamily === "serif-lora"
      ? "font-scripture-lora"
      : preferences.fontFamily === "serif-georgia"
      ? "font-scripture-georgia"
      : preferences.fontFamily === "sans-clean"
      ? "font-scripture-sans"
      : "font-scripture-newsreader";

  const previewLineHeight =
    preferences.lineHeight === "compact"
      ? 1.65
      : preferences.lineHeight === "airy"
      ? 2.12
      : 1.88;

  return (
    <div className="vf-container vf-page-shell space-y-5 sm:space-y-6">
      <section className="rounded-3xl vf-card p-4 sm:p-6 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3.5">
          <div className="space-y-1">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Home</span>
            </Link>
            <h1 className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--vf-text)]">
              Reading Settings
            </h1>
            <p className="text-xs sm:text-sm text-[var(--vf-muted)]">
              Tailor typography, bilingual हिन्दी options, offline cache, reminders, and backups.
            </p>
          </div>

          {confirmReset ? (
            <div className="flex items-center gap-2 self-start">
              <button
                type="button"
                onClick={() => {
                  resetPreferences();
                  setConfirmReset(false);
                  showToast("Settings restored to defaults");
                }}
                className="min-h-[38px] rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-1.5 text-xs font-medium hover:opacity-95 transition-opacity"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[38px] px-2.5 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)]/70 px-3.5 py-1.5 text-xs font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors self-start"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Settings
            </button>
          )}
        </div>

        {/* Clean Single-Row Section Filter */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5"
          role="tablist"
          aria-label="Settings sections"
        >
          {[
            { id: "all", label: "All Settings" },
            { id: "display", label: "Display & Font" },
            { id: "reading", label: "Reading & हिन्दी" },
            { id: "translations", label: "Translations & Offline" },
            { id: "reminders", label: "Reminders" },
            { id: "backup", label: "Backup & Account" },
          ].map((sec) => (
            <button
              key={sec.id}
              type="button"
              role="tab"
              aria-selected={activeSection === sec.id}
              onClick={() => setActiveSection(sec.id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                activeSection === sec.id
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                  : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              }`}
            >
              {sec.label}
            </button>
          ))}
        </div>
      </section>

      {/* Google Account & Cloud Sync */}
      {(activeSection === "all" || activeSection === "backup") && (
      <section id="account" className="rounded-3xl vf-card p-5 sm:p-6 space-y-4 scroll-mt-24">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--vf-forest-soft)] text-[var(--vf-forest)] shrink-0">
              <Cloud className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
                Google Account &amp; Per-User Sync
              </h2>
              <p className="text-xs text-[var(--vf-muted)] mt-0.5 leading-relaxed">
                Keep your Liked Moments, bookmarks, highlights, notes, prayers, reading history,
                and preferences isolated per Google account and synced automatically.
              </p>
            </div>
          </div>

          {hydrated && isAuthenticated && user ? (
            <div className="flex flex-wrap items-center gap-2 self-start">
              <button
                type="button"
                onClick={async () => {
                  const res = await syncNow("merge");
                  await refreshDiagnostics();
                  if (res?.ok) {
                    showToast("Workspace synced with your Google account");
                  } else {
                    showToast(res?.error || "Could not sync right now");
                  }
                }}
                disabled={syncState === "syncing"}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-2 text-xs font-medium hover:opacity-95 transition-opacity disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${syncState === "syncing" ? "animate-spin" : ""}`}
                />
                <span>{syncState === "syncing" ? "Syncing..." : "Sync Now"}</span>
              </button>
              <button
                type="button"
                onClick={() => signOutAccount("/settings")}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-4 py-2 text-xs font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)] transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2 self-start">
              {!googleAuthEnabled ? (
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  title="Paused in local mode — enable once your custom domain is live"
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)]/75 px-5 py-2 text-xs font-medium text-[var(--vf-muted)] opacity-60 cursor-not-allowed"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Continue with Google (Coming Soon)</span>
                </button>
              ) : googleReady ? (
                <button
                  type="button"
                  onClick={() => signInWithGoogle("/settings#account")}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2 text-xs font-medium hover:opacity-95 transition-opacity"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Continue with Google</span>
                </button>
              ) : (
                <Link
                  href="/login"
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-5 py-2 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Google Sign-In Setup</span>
                </Link>
              )}
            </div>
          )}
        </div>

        {hydrated && isAuthenticated && user && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/55 px-4 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <UserAvatar
                user={user}
                sizeClass="h-9 w-9"
                className="border border-[var(--vf-border-strong)]"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--vf-text)] truncate">
                  {user.name || "Connected Believer"}
                </p>
                <p className="text-[11px] text-[var(--vf-muted)] truncate">{user.email}</p>
              </div>
            </div>

            <div className="text-right">
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-sage-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--vf-forest)]">
                {syncState === "synced"
                  ? "Cloud synced"
                  : syncState === "syncing"
                  ? "Syncing..."
                  : syncState === "offline"
                  ? "Offline (local saved)"
                  : syncState === "error"
                  ? "Sync paused"
                  : "Connected"}
              </span>
              {lastSyncedAt && (
                <p className="text-[10px] text-[var(--vf-muted)] mt-0.5">
                  Last synced {new Date(lastSyncedAt).toLocaleTimeString()}
                </p>
              )}
              {syncError && (
                <p className="text-[10px] text-red-600 dark:text-red-400 mt-0.5">{syncError}</p>
              )}
            </div>
          </div>
        )}
      </section>
      )}

      {(activeSection === "all" || activeSection === "display") && (
      <>
      {/* Quick Presets + Live Typography Preview */}
      <section className="rounded-3xl vf-surface p-5 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--vf-gold)]">
            Live Preview • {preferences.fontSize}px • {preferences.readingWidth} width
          </span>
          <div className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5">
            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--vf-muted)] shrink-0">
              <Sparkles className="h-3 w-3 text-[var(--vf-gold)]" />
              Presets:
            </span>
            {[
              {
                label: "Bilingual Study",
                patch: {
                  fontFamily: "serif-newsreader",
                  fontSize: 18,
                  lineHeight: "relaxed",
                  readingWidth: "medium",
                  readingLayout: "verses",
                  showHindiEverywhere: true,
                  showHindiInChapters: true,
                  showHindiInMoments: true,
                  distractionFree: false,
                },
              },
              {
                label: "Calm Prose",
                patch: {
                  fontFamily: "serif-newsreader",
                  fontSize: 20,
                  lineHeight: "airy",
                  readingWidth: "narrow",
                  readingLayout: "prose",
                  showVerseNumbers: false,
                },
              },
              {
                label: "Compact Mobile",
                patch: {
                  fontFamily: "sans-clean",
                  fontSize: 16,
                  lineHeight: "compact",
                  readingWidth: "wide",
                  readingLayout: "verses",
                  distractionFree: false,
                },
              },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  updatePreferences(preset.patch);
                  showToast(`Applied ${preset.label} preset`);
                }}
                className="shrink-0 rounded-full border border-[var(--vf-border)] bg-[var(--vf-bg)]/70 px-2.5 py-1 text-[11px] font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div
          className={`mx-auto transition-all space-y-2 ${
            preferences.readingWidth === "narrow"
              ? "max-w-[520px]"
              : preferences.readingWidth === "wide"
              ? "max-w-full"
              : "max-w-[640px]"
          }`}
        >
          <p
            className={`${previewFontClass} text-[var(--vf-text)]`}
            style={{
              fontSize: `${preferences.fontSize}px`,
              lineHeight: previewLineHeight,
            }}
          >
            {preferences.showVerseNumbers && (
              <sup className="mr-2 font-sans text-[0.62em] font-semibold text-[var(--vf-muted-light)]">
                1
              </sup>
            )}
            Yahweh is my shepherd: I shall lack nothing. He makes me lie down in green
            pastures. He leads me beside still waters.
          </p>
          {preferences.showHindiInChapters && (
            <p lang="hi" className="font-scripture-hindi text-sm text-[var(--vf-text-soft)] border-l-2 border-[var(--vf-gold)]/45 pl-3">
              यहोवा मेरा चरवाहा है, मुझे कुछ घटी न होगी।
            </p>
          )}
        </div>
      </section>

      {/* Theme */}
      <section className="rounded-3xl vf-card p-6 space-y-4">
        <h2 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
          Theme
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              id: "light",
              title: "Warm Ivory",
              desc: "Soft parchment & dark forest accents",
              icon: Sun,
            },
            {
              id: "dark",
              title: "Forest Night",
              desc: "Deep evergreen slate & warm gold",
              icon: Moon,
            },
            {
              id: "system",
              title: "System Default",
              desc: "Follows your device appearance",
              icon: Eye,
            },
          ].map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setTheme(opt.id);
                  showToast(`Theme set to ${opt.title}`);
                }}
                className={`rounded-2xl border p-4 text-left active:scale-[0.99] transition-all ${
                  active
                    ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)]"
                    : "border-[var(--vf-border)] bg-[var(--vf-bg)]/50 hover:border-[var(--vf-border-strong)]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <Icon className="h-4 w-4 text-[var(--vf-gold)]" />
                  {active && <Check className="h-4 w-4 text-[var(--vf-forest)]" />}
                </div>
                <p className="text-sm font-medium text-[var(--vf-text)] mt-2">
                  {opt.title}
                </p>
                <p className="text-xs text-[var(--vf-muted)] mt-0.5">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Typography & Layout */}
      <section className="rounded-3xl vf-card p-6 space-y-5">
        <h2 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
          Typography & Layout
        </h2>

        {/* Font Size */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--vf-muted)]">
            <span>Font Size</span>
            <span className="font-medium text-[var(--vf-text)]">
              {preferences.fontSize}px
            </span>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {[16, 18, 20, 22, 24].map((size) => (
              <button
                key={size}
                type="button"
                aria-pressed={preferences.fontSize === size}
                onClick={() => updatePreference("fontSize", size)}
                className={`min-h-[44px] rounded-xl border py-2 text-xs font-medium transition-colors ${
                  preferences.fontSize === size
                    ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent"
                    : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                {size}
                <span className="hidden sm:inline">px</span>
              </button>
            ))}
          </div>
        </div>

        {/* Font Family */}
        <div className="space-y-2">
          <span className="block text-xs text-[var(--vf-muted)]">Reading Typeface</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: "serif-newsreader", label: "Newsreader", sample: "font-scripture-newsreader" },
              { id: "serif-lora", label: "Lora", sample: "font-scripture-lora" },
              { id: "serif-georgia", label: "Georgia", sample: "font-scripture-georgia" },
              { id: "sans-clean", label: "Modern Sans", sample: "font-scripture-sans" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={preferences.fontFamily === f.id}
                onClick={() => updatePreference("fontFamily", f.id)}
                className={`min-h-[54px] rounded-xl border px-3 py-2.5 text-left transition-colors ${
                  preferences.fontFamily === f.id
                    ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                    : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                <span className={`${f.sample} text-base block text-[var(--vf-text)]`}>
                  Aa
                </span>
                <span className="text-xs font-medium">{f.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Reading Layout Mode */}
        <div className="space-y-2 pt-2 border-t border-[var(--vf-border)]">
          <span className="block text-xs text-[var(--vf-muted)]">Chapter Text Flow</span>
          <div className="grid grid-cols-2 gap-3">
            {[
              {
                id: "verses",
                title: "Verse-by-Verse",
                desc: "Each verse starts on its own calm line",
              },
              {
                id: "prose",
                title: "Continuous Prose Flow",
                desc: "Flowing print-Bible paragraphs with drop cap",
              },
            ].map((layoutOpt) => {
              const active = (preferences.readingLayout || "verses") === layoutOpt.id;
              return (
                <button
                  key={layoutOpt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updatePreference("readingLayout", layoutOpt.id)}
                  className={`rounded-2xl border p-3.5 text-left transition-colors ${
                    active
                      ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)]"
                      : "border-[var(--vf-border)] bg-[var(--vf-bg)]/50 hover:border-[var(--vf-border-strong)]"
                  }`}
                >
                  <p className="text-sm font-medium text-[var(--vf-text)]">{layoutOpt.title}</p>
                  <p className="text-xs text-[var(--vf-muted)] mt-0.5">{layoutOpt.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Line Height & Reading Width */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <span className="block text-xs text-[var(--vf-muted)]">Line Spacing</span>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "compact", label: "Compact" },
                { id: "relaxed", label: "Relaxed" },
                { id: "airy", label: "Airy" },
              ].map((lh) => (
                <button
                  key={lh.id}
                  type="button"
                  aria-pressed={preferences.lineHeight === lh.id}
                  onClick={() => updatePreference("lineHeight", lh.id)}
                  className={`min-h-[42px] rounded-xl border py-2 text-xs font-medium transition-colors ${
                    preferences.lineHeight === lh.id
                      ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent"
                      : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {lh.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs text-[var(--vf-muted)]">Reading Column Width</span>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "narrow", label: "Narrow" },
                { id: "medium", label: "Medium" },
                { id: "wide", label: "Wide" },
              ].map((w) => (
                <button
                  key={w.id}
                  type="button"
                  aria-pressed={preferences.readingWidth === w.id}
                  onClick={() => updatePreference("readingWidth", w.id)}
                  className={`min-h-[42px] rounded-xl border py-2 text-xs font-medium transition-colors ${
                    preferences.readingWidth === w.id
                      ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent"
                      : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
      </>
      )}

      {/* Reading Flow Toggles */}
      {(activeSection === "all" || activeSection === "reading") && (
      <section className="rounded-3xl vf-card p-6 space-y-4">
        <h2 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
          Reading Experience
        </h2>

        <div className="divide-y divide-[var(--vf-border)]">
          {[
            {
              key: "showHindiEverywhere",
              title: "Show हिन्दी (Hindi) Everywhere",
              desc: "Display Hindi companion text & book names across Daily Verse, Liked, Saved, Notes, History, and Study.",
            },
            {
              key: "showHindiInChapters",
              title: "Show हिन्दी Below Chapter Verses",
              desc: "Display Indian Revised Version (IRV) Devanagari verses underneath English verses inside Chapters.",
            },
            {
              key: "showHindiInMoments",
              title: "Show हिन्दी in Scripture Moments",
              desc: "Show companion Hindi translation and book names inside full-screen Moments scrolling.",
            },
            {
              key: "showVerseNumbers",
              title: "Verse Numbering",
              desc: "Display subtle superscript verse numbers alongside Scripture text.",
            },
            {
              key: "autoLoadNextChapter",
              title: "Automatic Chapter Loading",
              desc: "Seamlessly load the next chapter as you scroll near the end of a passage.",
            },
            {
              key: "distractionFree",
              title: "Distraction-Free Mode",
              desc: "Hide navigation bars and expand reading space while in the Scripture reader.",
            },
            {
              key: "showReadingProgress",
              title: "Show Reading Progress Bar",
              desc: "Display a delicate scroll progress line at the top of the reader.",
            },
            {
              key: "showChapterHeadings",
              title: "Show Chapter Headings",
              desc: "Display book labels, chapter titles, and completion controls above each chapter.",
            },
            {
              key: "redLetter",
              title: "Red-Letter (Words of Jesus)",
              desc: "Highlight words spoken by Jesus in a subtle warm crimson tone.",
            },
            {
              key: "showFootnotes",
              title: "Study & Translator Footnotes",
              desc: "Display inline translator note markers and expandable chapter notes.",
            },
          ].map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-4 py-3.5 first:pt-1 last:pb-1"
            >
              <div>
                <p className="text-sm font-medium text-[var(--vf-text)]">{item.title}</p>
                <p className="text-xs text-[var(--vf-muted)] mt-0.5">{item.desc}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(preferences[item.key])}
                aria-label={item.title}
                onClick={() => updatePreference(item.key, !preferences[item.key])}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                  preferences[item.key]
                    ? "bg-[var(--vf-forest)]"
                    : "bg-[var(--vf-border-strong)]"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full shadow-xs transition-transform ${
                    preferences[item.key]
                      ? "translate-x-6 bg-[var(--vf-accent-text)]"
                      : "translate-x-1 bg-[var(--vf-surface-elevated)]"
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </section>
      )}

      {/* Daily Reading Reminders */}
      {(activeSection === "all" || activeSection === "reminders") && (
      <section id="reminders" className="rounded-3xl vf-card p-6 space-y-5 scroll-mt-24">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--vf-gold-soft)] text-[var(--vf-gold)] shrink-0">
              <Bell className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
                Daily Reading Reminder
              </h2>
              <p className="text-xs text-[var(--vf-muted)] mt-0.5 leading-relaxed">
                Set a quiet daily reading time, export a recurring calendar reminder (.ics), or trigger browser alerts while VerseBeliever is open.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={Boolean(preferences.reminderEnabled)}
            aria-label="Enable daily reading reminder"
            onClick={() => {
              const next = !preferences.reminderEnabled;
              updatePreference("reminderEnabled", next);
              showToast(
                next
                  ? `Daily reminder set for ${formatReminderTime(preferences.reminderTime)}`
                  : "Daily reminder paused"
              );
            }}
            className={`relative inline-flex h-7 w-12 sm:h-6 sm:w-11 shrink-0 items-center rounded-full self-end sm:self-center transition-colors ${
              preferences.reminderEnabled
                ? "bg-[var(--vf-forest)]"
                : "bg-[var(--vf-border-strong)]"
            }`}
          >
            <span
              className={`inline-block h-5 w-5 sm:h-4 sm:w-4 transform rounded-full shadow-xs transition-transform ${
                preferences.reminderEnabled
                  ? "translate-x-6 bg-[var(--vf-accent-text)]"
                  : "translate-x-1 bg-[var(--vf-surface-elevated)]"
              }`}
            />
          </button>
        </div>

        {hydrated ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="vf-reminder-time"
                className="block text-xs font-medium text-[var(--vf-muted)] mb-1.5"
              >
                Preferred Time
              </label>
              <input
                id="vf-reminder-time"
                type="time"
                value={preferences.reminderTime || "08:00"}
                onChange={(e) => updatePreference("reminderTime", e.target.value || "08:00")}
                className="w-full min-h-[42px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)] px-3.5 py-2 text-base sm:text-sm text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
              />
            </div>

            <div>
              <label
                htmlFor="vf-reminder-label"
                className="block text-xs font-medium text-[var(--vf-muted)] mb-1.5"
              >
                Reminder Intention
              </label>
              <input
                id="vf-reminder-label"
                type="text"
                value={preferences.reminderLabel || ""}
                onChange={(e) => updatePreference("reminderLabel", e.target.value)}
                placeholder="Quiet Scripture Reading"
                className="w-full min-h-[42px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)] px-3.5 py-2 text-base sm:text-sm text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 animate-pulse" aria-hidden="true">
            <div className="h-11 rounded-xl bg-[var(--vf-surface)]/80" />
            <div className="h-11 rounded-xl bg-[var(--vf-surface)]/80" />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              downloadReminderIcs({
                time: preferences.reminderTime,
                label: preferences.reminderLabel || "Quiet Scripture Reading",
              });
              showToast("Downloaded daily calendar reminder (.ics)");
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-2 text-xs font-medium hover:opacity-95 active:scale-[0.98] transition-all"
          >
            <CalendarPlus className="h-3.5 w-3.5" />
            Add Daily Reminder to Calendar (.ics)
          </button>

          {hydrated && notifPerm !== "unsupported" && (
            <button
              type="button"
              onClick={async () => {
                if (notifPerm !== "granted") {
                  const nextPerm = await requestNotificationPermission();
                  setNotifPerm(nextPerm);
                  if (nextPerm === "granted") {
                    showGentleReminderNotification(preferences.reminderLabel);
                    showToast("Browser notifications enabled");
                  } else {
                    showToast("Browser notification permission declined");
                  }
                } else {
                  showGentleReminderNotification(preferences.reminderLabel);
                  showToast("Sent sample browser reminder");
                }
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-4 py-2 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.98] transition-all"
            >
              <Bell className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              {notifPerm === "granted" ? "Test Browser Alert" : "Allow Browser Alerts"}
            </button>
          )}
        </div>
      </section>
      )}

      {/* Bible Dataset & Data Architecture */}
      {(activeSection === "all" || activeSection === "translations") && (
      <section className="rounded-3xl vf-card p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--vf-sage-soft)] text-[var(--vf-sage)] shrink-0">
              <Database className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
                Scripture Translations & Data Source
              </h2>
              <p className="text-xs text-[var(--vf-muted)] mt-0.5 leading-relaxed">
                Complete local <strong>{activeTranslation.name}</strong> ({activeTranslation.id} •{" "}
                66 books / 1,189 chapters / 31,103 verses for WEB) paired with the public-domain{" "}
                <code className="text-[11px]">bible.helloao.org</code> Free Use Bible API.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={refreshingTx}
            onClick={async () => {
              setRefreshingTx(true);
              const fresh = await fetchTranslations({
                includeRemote: true,
                sourceMode: preferences.dataSourceMode || "auto",
              });
              setTranslations(fresh);
              setRefreshingTx(false);
              showToast("Verified translation directory refreshed");
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] self-start transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshingTx ? "animate-spin" : ""}`} />
            Sync Catalog
          </button>
        </div>

        {/* Translation Selector & License Registry */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs text-[var(--vf-muted)]">
            <span className="font-medium uppercase tracking-wider">
              Verified Public Domain Translations ({translations.length})
            </span>
            <span>Active: {activeTranslation.abbreviation} ({activeTranslation.id})</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {translations.map((tx) => {
              const isSelected = tx.id === activeTranslationId;
              return (
                <div
                  key={tx.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                    isSelected
                      ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)]/70"
                      : "border-[var(--vf-border)] bg-[var(--vf-bg)]/50 hover:border-[var(--vf-border-strong)]"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-[var(--vf-text)]">
                          {tx.name}
                        </h3>
                        <p className="text-[11px] text-[var(--vf-muted)] mt-0.5">
                          ID: <code>{tx.id}</code> • {tx.languageName || "English"} •{" "}
                          {tx.numberOfBooks || 66} books
                        </p>
                      </div>
                      <span className="rounded-full bg-[var(--vf-surface)] border border-[var(--vf-border)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--vf-forest)] shrink-0">
                        {tx.abbreviation}
                      </span>
                    </div>

                    <p className="text-xs text-[var(--vf-muted)] mt-2 leading-relaxed">
                      {tx.copyright || tx.license}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--vf-border)]/70">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--vf-sage)]">
                      {tx.availability?.hasCompleteLocal
                        ? "Complete Local + API"
                        : "Free Use Bible API (Cached)"}
                      {tx.licenseUrl && (
                        <a
                          href={tx.licenseUrl}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`License details for ${tx.name}`}
                          className="text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                        >
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </span>

                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => {
                        updatePreference("translation", tx.id);
                        if (
                          !tx.availability?.hasCompleteLocal &&
                          preferences.dataSourceMode === "local"
                        ) {
                          updatePreference("dataSourceMode", "auto");
                        }
                        showToast(`Selected ${tx.name} (${tx.abbreviation})`);
                      }}
                      className={`min-h-[34px] rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                        isSelected
                          ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                          : "border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                      }`}
                    >
                      {isSelected ? "Active" : "Use"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Data Source Routing Strategy */}
        <div className="space-y-2.5 pt-2 border-t border-[var(--vf-border)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-[var(--vf-gold)]" />
              <span className="text-xs font-medium uppercase tracking-wider text-[var(--vf-muted)]">
                Scripture Data Source Mode
              </span>
            </div>
            <button
              type="button"
              onClick={async () => {
                clearBibleClientCache();
                await refreshDiagnostics();
                showToast("Cleared cached chapters (personal library untouched)");
              }}
              className="inline-flex items-center gap-1 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Chapter Cache
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              {
                id: "auto",
                title: "Auto (Recommended)",
                desc: "Local full WEB dataset first + Free Use Bible API for other translations.",
              },
              {
                id: "local",
                title: "Local Offline Only",
                desc: "Uses local ENGWEBP archive, browser cache, and custom JSON without remote calls.",
              },
              {
                id: "api",
                title: "Free Use API Live",
                desc: "Streams normalized chapters from bible.helloao.org via cached server endpoints.",
              },
            ].map((mode) => {
              const active = (preferences.dataSourceMode || "auto") === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    updatePreference("dataSourceMode", mode.id);
                    showToast(`Data source mode: ${mode.title}`);
                  }}
                  className={`rounded-2xl border p-3.5 text-left transition-colors ${
                    active
                      ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)]"
                      : "border-[var(--vf-border)] bg-[var(--vf-bg)]/50 hover:border-[var(--vf-border-strong)]"
                  }`}
                >
                  <p className="text-xs font-semibold text-[var(--vf-text)]">{mode.title}</p>
                  <p className="text-[11px] text-[var(--vf-muted)] mt-1 leading-relaxed">
                    {mode.desc}
                  </p>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-[var(--vf-muted)]">
            Quick offline fallback sample also retains {sampleCoverage.meta.totalChaptersIncluded} core
            chapters locally in client storage.
          </p>
        </div>

        {/* Bilingual Church Offline Pack Pre-Loader */}
        <div className="rounded-2xl border border-[var(--vf-gold)]/40 bg-[var(--vf-gold-soft)]/35 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-[var(--vf-text)]">
                Pre-Cache Bilingual Church &amp; Study Pack (EN + हिन्दी)
              </p>
              <p className="text-xs text-[var(--vf-muted)] mt-0.5 leading-relaxed">
                Downloads John (1–21), Matthew (5–7), Luke (1–2, 15), key Psalms, Proverbs, Romans,
                Philippians, and Isaiah into browser cache so both English and हिन्दी work with zero church Wi-Fi.
              </p>
            </div>
            <button
              type="button"
              disabled={preloadState.running}
              onClick={handlePreloadHindiPack}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-2 text-xs font-medium hover:opacity-95 disabled:opacity-65 shrink-0"
            >
              <Download className={`h-3.5 w-3.5 ${preloadState.running ? "animate-bounce" : ""}`} />
              <span>
                {preloadState.running
                  ? `Caching ${preloadState.done}/${preloadState.total}...`
                  : "Download 40 Chapters Offline"}
              </span>
            </button>
          </div>
          {preloadState.total > 0 && (
            <div className="space-y-1">
              <div className="h-2 rounded-full bg-[var(--vf-surface)] overflow-hidden">
                <div
                  className="h-full bg-[var(--vf-forest)] transition-all duration-200"
                  style={{
                    width: `${Math.round((preloadState.done / preloadState.total) * 100)}%`,
                  }}
                />
              </div>
              <p className="text-[11px] text-[var(--vf-muted)]">
                {preloadState.running
                  ? `Saving offline chapters: ${preloadState.done} of ${preloadState.total}`
                  : `Completed (${preloadState.done - preloadState.failed} ready offline)`}
              </p>
            </div>
          )}
        </div>

        {/* Local JSON Dataset Import */}
        <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-[var(--vf-text)]">
                Import Local Public-Domain JSON Dataset
              </p>
              <p className="text-xs text-[var(--vf-muted)] mt-0.5 break-words">
                Load your own full Bible JSON file mapped as{" "}
                <code className="text-[11px] break-all">
                  {`{ chapters: { "john": { "1": [{ "verse": 1, "text": "..." }] } } }`}
                </code>
              </p>
            </div>

            <label className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-4 py-2 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              <span>Choose JSON</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleImportJson}
                className="sr-only"
              />
            </label>
          </div>

          {importError && (
            <p className="text-xs text-red-600">{importError}</p>
          )}

          {customInfo && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--vf-sage-soft)] px-3.5 py-2.5 text-xs">
              <span className="text-[var(--vf-text)]">
                Loaded: <strong>{customInfo.name}</strong> ({customInfo.translation} •{" "}
                {customInfo.bookCount} books)
              </span>
              <button
                type="button"
                onClick={() => {
                  clearCustomDataset();
                  showToast("Removed imported custom dataset");
                }}
                className="min-h-[34px] px-2 font-medium text-red-700 dark:text-red-400 hover:underline"
              >
                Remove
              </button>
            </div>
          )}
        </div>
      </section>
      )}

      {/* Personal Data Backup, Safe Restore & Privacy */}
      {(activeSection === "all" || activeSection === "backup") && (
      <section id="backup" className="rounded-3xl vf-card p-6 space-y-6 scroll-mt-24">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--vf-gold-soft)] text-[var(--vf-gold)] shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
                Personal Backup, Recovery &amp; Privacy
              </h2>
              <p className="text-xs text-[var(--vf-muted)] mt-0.5 leading-relaxed">
                Your Liked Moments, bookmarks, collections, highlights, notes, prayers,
                reading history, and preferences stay local on your device as Guest,
                and sync to your personal workspace when signed in with Google.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              const exported = downloadUserDataBackup();
              if (exported) {
                showToast(`Exported ${exported.filename}`);
              }
            }}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-2 text-xs font-medium hover:opacity-95 active:scale-[0.98] transition-all self-start"
          >
            <Download className="h-3.5 w-3.5" />
            Export Backup (.json)
          </button>
        </div>

        {/* Live Storage & Library Health */}
        {hydrated && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/55 p-4 space-y-1">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--vf-muted)]">
                Personal Workspace
              </span>
              <p className="text-sm font-semibold text-[var(--vf-text)]">
                {liveUserSummary?.momentLikes ?? 0} liked • {liveUserSummary?.bookmarks ?? 0}{" "}
                bookmarks • {liveUserSummary?.highlights ?? 0} highlights •{" "}
                {liveUserSummary?.notes ?? 0} notes • {liveUserSummary?.prayers ?? 0} prayers
              </p>
              <p className="text-[11px] text-[var(--vf-muted)]">
                {liveUserSummary?.completedChapters ?? 0} completed chapters • LocalStorage:{" "}
                {((storageUsage?.totalBytes || 0) / 1024).toFixed(1)} KB
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/55 p-4 space-y-1">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--vf-muted)]">
                Offline Chapter Cache
              </span>
              <p className="text-sm font-semibold text-[var(--vf-text)]">
                {cacheStats?.chapterCount ?? 0} / {cacheStats?.maxChapters ?? 250} chapters saved
                offline
              </p>
              <p className="text-[11px] text-[var(--vf-muted)]">
                Engine: {cacheStats?.backend === "indexeddb" ? "IndexedDB (LRU)" : "Browser Cache"} •
                Cleared independently of notes &amp; preferences
              </p>
            </div>
          </div>
        )}

        {/* Restore from Backup File */}
        <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[var(--vf-text)]">
                Restore from VerseBeliever Backup
              </p>
              <p className="text-xs text-[var(--vf-muted)] mt-0.5">
                Every file is validated first and a safety snapshot is saved automatically before
                applying changes.
              </p>
            </div>

            <label className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-4 py-2 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              <span>Select Backup JSON</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleSelectBackupFile}
                className="sr-only"
              />
            </label>
          </div>

          {backupError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{backupError}</span>
            </div>
          )}

          {pendingRestore && (
            <div className="rounded-2xl border border-[var(--vf-gold)] bg-[var(--vf-surface-elevated)] p-4 space-y-3 vf-animate-pop">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[var(--vf-text)]">
                  Ready to restore: {pendingRestore.filename}
                </p>
                <span className="rounded-full bg-[var(--vf-sage-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--vf-forest)]">
                  Validated
                </span>
              </div>

              <p className="text-xs text-[var(--vf-muted)]">
                Preview totals after restore: {pendingRestore.summary.bookmarks} bookmarks •{" "}
                {pendingRestore.summary.highlights} highlights • {pendingRestore.summary.notes}{" "}
                notes • {pendingRestore.summary.completedChapters} completed chapters.
              </p>

              {pendingRestore.warnings?.length > 0 && (
                <p className="text-[11px] text-[var(--vf-gold)]">
                  {pendingRestore.warnings.length} malformed entries skipped safely.
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  {
                    id: "merge",
                    title: "Merge Safely (Recommended)",
                    desc: "Combines backup with your current notes, bookmarks, and progress.",
                  },
                  {
                    id: "replace",
                    title: "Replace Personal Data",
                    desc: "Restores exact backup state (auto-saves an undo snapshot first).",
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={restoreMode === opt.id}
                    onClick={() => setRestoreMode(opt.id)}
                    className={`rounded-xl border p-3 text-left transition-colors ${
                      restoreMode === opt.id
                        ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)]"
                        : "border-[var(--vf-border)] bg-[var(--vf-bg)]/50"
                    }`}
                  >
                    <p className="text-xs font-semibold text-[var(--vf-text)]">{opt.title}</p>
                    <p className="text-[11px] text-[var(--vf-muted)] mt-0.5">{opt.desc}</p>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleConfirmRestore}
                  className="min-h-[38px] rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-1.5 text-xs font-medium hover:opacity-95"
                >
                  Confirm Restore
                </button>
                <button
                  type="button"
                  onClick={() => setPendingRestore(null)}
                  className="min-h-[38px] px-3 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Automatic Pre-Restore Safety Snapshots */}
        {hydrated && snapshots.length > 0 && (
          <div className="space-y-2.5 pt-2 border-t border-[var(--vf-border)]">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[var(--vf-muted)]">
              <History className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
              <span>Safety Recovery Snapshots ({snapshots.length})</span>
            </div>
            <div className="space-y-2">
              {snapshots.slice(0, 3).map((snap) => (
                <div
                  key={snap.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/50 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-medium text-[var(--vf-text)]">{snap.label}</p>
                    <p className="text-[11px] text-[var(--vf-muted)]">
                      {new Date(snap.createdAt).toLocaleString()} •{" "}
                      {snap.summary?.bookmarks ?? 0} bookmarks, {snap.summary?.notes ?? 0} notes
                    </p>
                  </div>

                  {confirmRollbackId === snap.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await rollbackToSnapshot(snap.id);
                          setConfirmRollbackId(null);
                          if (res.ok) {
                            await refreshDiagnostics();
                            showToast("Rolled back to safety snapshot");
                          }
                        }}
                        className="rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-3 py-1 text-[11px] font-medium"
                      >
                        Confirm Rollback
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRollbackId(null)}
                        className="px-2 text-[11px] text-[var(--vf-muted)]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmRollbackId(snap.id)}
                      className="rounded-full border border-[var(--vf-border-strong)] px-3 py-1 text-[11px] font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                    >
                      Recover
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
      )}
    </div>
  );
}
