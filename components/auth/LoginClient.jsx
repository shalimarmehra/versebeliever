"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Heart,
  Highlighter,
  History,
  Loader2,
  LogOut,
  NotebookPen,
  Settings,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import VerseFlowLogo from "@/components/shared/VerseFlowLogo";
import UserAvatar from "@/components/shared/UserAvatar";
import { useAccount } from "@/components/shared/AccountSyncBridge";

const SYNCED_FEATURES = [
  { icon: Heart, label: "Liked Moments & Featured verse hearts" },
  { icon: Bookmark, label: "Saved Bookmarks & Custom Collections" },
  { icon: Highlighter, label: "Verse Highlights & Color Palettes" },
  { icon: NotebookPen, label: "Personal Study Notes & Prayer Journal" },
  { icon: History, label: "Reading History, Prayers & Memorize Stats" },
];

function sanitizeCallbackUrl(raw) {
  if (typeof raw !== "string") return "/moments";
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  return "/moments";
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4.5 w-4.5 shrink-0">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.105-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.225 1.18-3.24 0-5.99-2.19-6.975-5.13H1.015v3.14C3.03 21.18 7.19 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.025 14.04A7.19 7.19 0 0 1 4.65 12c0-.71.13-1.4.375-2.04V6.82H1.015A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.015 5.18l4.01-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.075 1.19 15.295 0 12 0 7.19 0 3.03 2.82 1.015 6.82l4.01 3.14C6.01 6.96 8.76 4.77 12 4.77Z"
      />
    </svg>
  );
}

export default function LoginClient({
  googleEnabled = false,
  googleConfigured = false,
  callbackUrl = "/moments",
  authError = null,
}) {
  const { user, isAuthenticated, syncState, signInWithGoogle, signOutAccount } = useAccount();
  const [submitting, setSubmitting] = useState(false);

  const safeRedirect = sanitizeCallbackUrl(callbackUrl);

  const handleGoogleContinue = async () => {
    setSubmitting(true);
    try {
      await signInWithGoogle(safeRedirect);
    } catch {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100dvh-7.5rem)] vf-container vf-page-shell flex items-center justify-center">
      <div className="w-full max-w-lg rounded-3xl vf-card p-5 sm:p-8 shadow-[var(--vf-shadow-float)] space-y-5 sm:space-y-6">
        {/* Header */}
        <div className="flex flex-col items-center text-center space-y-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--vf-forest)] text-[var(--vf-accent-text)] shadow-sm">
            <VerseFlowLogo className="h-6 w-6" />
          </span>
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--vf-gold)]">
              <Sparkles className="h-3.5 w-3.5" />
              VerseBeliever Account
            </p>
            <h1 className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--vf-text)]">
              {isAuthenticated ? "Your Sanctuary is Connected" : "Sign in or Create Account"}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--vf-muted)] max-w-md mx-auto">
              {isAuthenticated
                ? "All of your Liked Moments, bookmarks, notes, prayers, and progress stay saved to your Google account."
                : "One simple step with Google. Your guest bookmarks, highlights, and Liked Moments merge safely into your personal workspace."}
            </p>
          </div>
        </div>

        {authError && (
          <div
            role="alert"
            className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-700 dark:text-red-300"
          >
            Sign-in could not be completed ({authError}). Check your Google OAuth configuration and try again.
          </div>
        )}

        {isAuthenticated && user ? (
          <div className="space-y-5">
            <div className="flex items-center gap-3.5 rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 p-4">
              <UserAvatar
                user={user}
                sizeClass="h-11 w-11"
                textSizeClass="text-sm"
                alt={user.name || "Google account"}
                className="border border-[var(--vf-border-strong)]"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[var(--vf-text)] truncate">
                  {user.name || "Signed-in Believer"}
                </p>
                <p className="text-xs text-[var(--vf-muted)] truncate">{user.email}</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-sage-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--vf-forest)] shrink-0">
                <CheckCircle2 className="h-3 w-3" />
                {syncState === "syncing" ? "Syncing" : "Synced"}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Link
                href={safeRedirect}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2.5 text-sm font-medium hover:opacity-95 transition-opacity"
              >
                <span>Open Scripture</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/settings#account"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-5 py-2.5 text-sm font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
              >
                <Settings className="h-4 w-4" />
                <span>Sync Settings</span>
              </Link>
            </div>

            <button
              type="button"
              onClick={() => signOutAccount("/")}
              className="w-full inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border border-[var(--vf-border)] px-4 py-2 text-xs font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)] transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign out of Google account</span>
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {googleEnabled && googleConfigured ? (
              <button
                type="button"
                disabled={submitting}
                onClick={handleGoogleContinue}
                className="w-full inline-flex min-h-[48px] items-center justify-center gap-3 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-6 py-3 text-sm font-semibold text-[var(--vf-text)] shadow-[var(--vf-shadow-soft)] hover:border-[var(--vf-gold)] active:scale-[0.99] transition-all disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--vf-gold)]" />
                ) : (
                  <GoogleMark />
                )}
                <span>{submitting ? "Connecting to Google..." : "Continue with Google"}</span>
              </button>
            ) : !googleEnabled ? (
              <div className="space-y-3">
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="w-full inline-flex min-h-[48px] items-center justify-center gap-3 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)]/75 px-6 py-3 text-sm font-semibold text-[var(--vf-muted)] opacity-60 cursor-not-allowed"
                >
                  <GoogleMark />
                  <span>Continue with Google (Coming Soon)</span>
                </button>
                <div className="rounded-2xl border border-[var(--vf-gold)]/40 bg-[var(--vf-gold-soft)]/45 p-4 space-y-1.5 text-xs">
                  <p className="font-semibold text-[var(--vf-text)]">
                    Local Environment Mode Active
                  </p>
                  <p className="text-[var(--vf-text-soft)] leading-relaxed">
                    Google Sign-In is currently paused until a custom domain is connected. Your
                    Liked Moments, bookmarks, highlights, notes, and prayers continue saving cleanly
                    on this device.
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-[var(--vf-gold)]/45 bg-[var(--vf-gold-soft)]/50 p-4 space-y-2 text-xs">
                <p className="font-semibold text-[var(--vf-text)]">
                  Google OAuth setup required in `.env.local`
                </p>
                <p className="text-[var(--vf-text-soft)] leading-relaxed">
                  Set <code className="rounded bg-[var(--vf-surface)] px-1 py-0.5">AUTH_SECRET</code>,{" "}
                  <code className="rounded bg-[var(--vf-surface)] px-1 py-0.5">AUTH_GOOGLE_ID</code>,{" "}
                  <code className="rounded bg-[var(--vf-surface)] px-1 py-0.5">AUTH_GOOGLE_SECRET</code>,
                  and <code className="rounded bg-[var(--vf-surface)] px-1 py-0.5">NEXT_PUBLIC_ENABLE_GOOGLE_AUTH=true</code>{" "}
                  in <code className="rounded bg-[var(--vf-surface)] px-1 py-0.5">.env.local</code>{" "}
                  with callback URL{" "}
                  <code className="rounded bg-[var(--vf-surface)] px-1 py-0.5">
                    /api/auth/callback/google
                  </code>.
                </p>
              </div>
            )}

            {/* What syncs per account */}
            <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/55 p-4 space-y-2.5">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-muted)]">
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
                Saved to Your Personal Account
              </p>
              <ul className="space-y-2">
                {SYNCED_FEATURES.map(({ icon: Icon, label }) => (
                  <li key={label} className="flex items-center gap-2.5 text-xs text-[var(--vf-text-soft)]">
                    <Icon className="h-3.5 w-3.5 text-[var(--vf-forest)] shrink-0" />
                    <span>{label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex items-center justify-between pt-1 text-xs">
              <Link
                href="/moments"
                className="text-[var(--vf-muted)] hover:text-[var(--vf-text)] transition-colors"
              >
                Continue reading as Guest →
              </Link>
              <Link
                href="/settings"
                className="text-[var(--vf-muted)] hover:text-[var(--vf-text)] transition-colors"
              >
                Local Backup Options
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
