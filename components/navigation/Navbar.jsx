"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Bookmark,
  Brain,
  CalendarDays,
  Compass,
  HeartHandshake,
  History,
  Home,
  Layers,
  Library,
  LogIn,
  LogOut,
  Menu,
  Moon,
  NotebookPen,
  Play,
  Search,
  Settings,
  Sparkles,
  Sun,
  Trophy,
  Users,
  X,
} from "lucide-react";
import VerseFlowLogo from "@/components/shared/VerseFlowLogo";
import UserAvatar from "@/components/shared/UserAvatar";
import { useAppShell } from "@/components/shared/AppContext";
import { useAccount } from "@/components/shared/AccountSyncBridge";
import { useTheme } from "@/hooks/useTheme";

const FULL_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/moments", label: "Moments", icon: Layers },
  { href: "/read", label: "Chapters", icon: BookOpen },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/bookmarks", label: "Saved", icon: Bookmark },
  { href: "/reels", label: "Jesus Reels", icon: Play },
  { href: "/plans", label: "Plans", icon: CalendarDays },
];

const CORE_FIVE_NAV = FULL_NAV.slice(0, 5);

const MORE_MENU_LINKS = [
  { href: "/reels", label: "Jesus Reels (Vertical)", icon: Play },
  { href: "/competition", label: "Verse Competition (Jan)", icon: Trophy },
  { href: "/characters", label: "Bible Characters (96)", icon: Users },
  { href: "/study", label: "Study Library (66 Books)", icon: Library },
  { href: "/memorize", label: "Memorize & Quiz", icon: Brain },
  { href: "/prayers", label: "Prayer Journal", icon: HeartHandshake },
  { href: "/notes", label: "Personal Notes", icon: NotebookPen },
  { href: "/plans", label: "Reading Plans", icon: CalendarDays },
  { href: "/history", label: "Reading History", icon: History },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function Navbar() {
  const pathname = usePathname();
  const { openSearch, isDistractionFree, showToast } = useAppShell();
  const { user, isAuthenticated, signOutAccount } = useAccount();
  const { resolvedTheme, toggleTheme, resolvedSeason, toggleSeason, hydrated } = useTheme();
  const [moreOpen, setMoreOpen] = useState(false);
  const menuRef = useRef(null);
  const isChristmasMode = hydrated && resolvedSeason === "christmas";

  useEffect(() => {
    if (!moreOpen) return;
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMoreOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setMoreOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [moreOpen]);

  if (isDistractionFree) {
    return null;
  }

  const isActive = (href) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      {/* Single-Row Responsive Top Navigation (aligned cleanly across all devices) */}
      <header className="sticky top-0 z-40 vf-glass border-b border-[var(--vf-border)] transition-colors">
        <div className="vf-container grid h-14 md:h-16 grid-cols-[auto_1fr_auto] items-center gap-2 sm:gap-3">
          {/* Left: Brand */}
          <Link
            href="/"
            className="flex items-center gap-2 sm:gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--vf-gold)] rounded-lg py-1 pr-1 shrink-0"
          >
            <VerseFlowLogo size={28} />
            <div className="flex flex-col leading-none">
              <span className="font-serif-display text-base sm:text-lg md:text-xl font-medium tracking-tight text-[var(--vf-text)]">
                VerseBeliever
              </span>
              <span className="hidden sm:block text-[9px] uppercase tracking-[0.18em] text-[var(--vf-muted)] mt-0.5">
                {isChristmasMode ? "Advent & Christmas" : "Sacred Reading"}
              </span>
            </div>
          </Link>

          {/* Center Navigation: Core 5 on Tablet (md..lg), All 7 on Desktop (lg+) */}
          <div className="flex justify-center min-w-0">
            <nav
              aria-label="Tablet Primary"
              className="hidden md:flex lg:hidden items-center gap-0.5 rounded-full px-1 py-1 bg-[var(--vf-surface)]/75 border border-[var(--vf-border)]"
            >
              {CORE_FIVE_NAV.map((item) => {
                const active = isActive(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs whitespace-nowrap transition-all active:scale-[0.98] ${
                      active
                        ? item.href === "/moments"
                          ? "bg-[var(--vf-gold-soft)] text-[var(--vf-text)] border border-[var(--vf-gold)]/45 font-medium shadow-xs"
                          : "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] font-medium shadow-xs"
                        : "text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-forest-soft)]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" strokeWidth={1.9} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <nav
              aria-label="Primary"
              className="hidden lg:flex items-center gap-0.5 xl:gap-1 rounded-full px-1.5 py-1 bg-[var(--vf-surface)]/75 border border-[var(--vf-border)]"
            >
              {FULL_NAV.map((item) => {
                const active = isActive(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-1.5 rounded-full px-2.5 xl:px-3.5 py-1.5 text-xs xl:text-sm whitespace-nowrap transition-all active:scale-[0.98] ${
                      active
                        ? item.href === "/moments"
                          ? "bg-[var(--vf-gold-soft)] text-[var(--vf-text)] border border-[var(--vf-gold)]/45 font-medium shadow-xs"
                          : "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] font-medium shadow-xs"
                        : "text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-forest-soft)]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" strokeWidth={1.9} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right: Utility Controls */}
          <div className="flex items-center justify-end gap-1.5 shrink-0 relative" ref={menuRef}>
            <button
              type="button"
              onClick={openSearch}
              aria-label="Search Scripture"
              className="flex h-9 w-9 sm:w-auto items-center justify-center gap-1.5 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/90 sm:px-3 text-xs xl:text-sm text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-border-strong)] active:scale-95 transition-all"
            >
              <Search className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden xl:inline-block rounded bg-[var(--vf-surface)] px-1.5 py-0.5 text-[10px] font-mono text-[var(--vf-muted)]">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => {
                toggleSeason();
                showToast(
                  isChristmasMode
                    ? "Switched to Classic Sanctuary palette"
                    : "Candlelight Christmas theme active"
                );
              }}
              aria-label={
                isChristmasMode
                  ? "Switch to Classic Sanctuary theme"
                  : "Enable Candlelight Christmas theme"
              }
              aria-pressed={isChristmasMode}
              title={isChristmasMode ? "Candlelight Christmas active" : "Enable Christmas theme"}
              className={`hidden sm:flex h-9 w-9 items-center justify-center rounded-full border active:scale-95 transition-all ${
                isChristmasMode
                  ? "border-[var(--vf-gold)]/70 bg-[var(--vf-gold-soft)] text-[var(--vf-gold)]"
                  : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/80 text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-border-strong)]"
              }`}
            >
              <Sparkles className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                resolvedTheme === "dark" ? "Switch to light theme" : "Switch to dark theme"
              }
              title={resolvedTheme === "dark" ? "Light theme" : "Dark theme"}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/80 text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-border-strong)] active:scale-95 transition-all"
            >
              {resolvedTheme === "dark" ? (
                <Sun className="h-4 w-4 text-[var(--vf-gold)]" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <Link
              href="/competition"
              aria-label="Bible Verse Competition Prep"
              title="Verse Competition Prep"
              aria-current={isActive("/competition") ? "page" : undefined}
              className={`flex h-9 w-9 items-center justify-center rounded-full border active:scale-95 transition-all ${
                isActive("/competition")
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent"
                  : "border-[var(--vf-gold)]/55 bg-[var(--vf-gold-soft)]/55 text-[var(--vf-gold)] hover:border-[var(--vf-gold)]"
              }`}
            >
              <Trophy className="h-4 w-4" />
            </Link>

            <Link
              href="/characters"
              aria-label="Bible Characters Atlas"
              title="Bible Characters"
              aria-current={isActive("/characters") ? "page" : undefined}
              className={`hidden md:flex h-9 w-9 items-center justify-center rounded-full border active:scale-95 transition-all ${
                isActive("/characters")
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent"
                  : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/80 text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-border-strong)]"
              }`}
            >
              <Users className="h-4 w-4" />
            </Link>

            <Link
              href="/history"
              aria-label="Reading History"
              title="Reading History"
              aria-current={isActive("/history") ? "page" : undefined}
              className={`hidden sm:flex h-9 w-9 items-center justify-center rounded-full border active:scale-95 transition-all ${
                isActive("/history")
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent"
                  : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/80 text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-border-strong)]"
              }`}
            >
              <History className="h-4 w-4" />
            </Link>

            <Link
              href="/settings"
              aria-label="Reading Settings"
              title="Settings"
              aria-current={isActive("/settings") ? "page" : undefined}
              className={`hidden md:flex h-9 w-9 items-center justify-center rounded-full border active:scale-95 transition-all ${
                isActive("/settings")
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent"
                  : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/80 text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-border-strong)]"
              }`}
            >
              <Settings className="h-4 w-4" />
            </Link>

            {hydrated && isAuthenticated && user ? (
              <Link
                href="/settings#account"
                aria-label={`Account: ${user.name || user.email || "Signed in"}`}
                title={`${user.name || user.email} · Synced`}
                className="hidden sm:flex h-9 items-center gap-2 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)]/90 pl-1 pr-3 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
              >
                <UserAvatar user={user} sizeClass="h-7 w-7" textSizeClass="text-[11px]" />
                <span className="hidden xl:inline max-w-[96px] truncate">
                  {user.name?.split(" ")[0] || "Account"}
                </span>
              </Link>
            ) : process.env.NEXT_PUBLIC_ENABLE_GOOGLE_AUTH === "true" ? (
              <Link
                href="/login"
                aria-label="Sign in with Google"
                title="Sign in with Google"
                aria-current={isActive("/login") ? "page" : undefined}
                className={`hidden sm:inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium active:scale-95 transition-all ${
                  isActive("/login")
                    ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent"
                    : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/80 text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign in</span>
              </Link>
            ) : null}

            {/* More Sanctuary Pages & Mobile Navigation Drawer */}
            <button
              type="button"
              onClick={() => setMoreOpen((prev) => !prev)}
              aria-label="Study tools and more pages"
              aria-expanded={moreOpen}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/80 text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-border-strong)] active:scale-95 transition-all"
            >
              {moreOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>

            {moreOpen && (
              <div className="vf-animate-pop absolute right-0 top-12 w-64 max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-5.5rem)] overflow-y-auto rounded-2xl vf-card p-2 shadow-[var(--vf-shadow-float)] z-50 space-y-0.5">
                {hydrated && isAuthenticated && user ? (
                  <div className="mb-1 rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 p-2.5 flex items-center gap-2.5">
                    <UserAvatar user={user} sizeClass="h-8 w-8" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[var(--vf-text)] truncate">
                        {user.name || "Google Account"}
                      </p>
                      <p className="text-[11px] text-[var(--vf-muted)] truncate">
                        {user.email}
                      </p>
                    </div>
                  </div>
                ) : process.env.NEXT_PUBLIC_ENABLE_GOOGLE_AUTH === "true" ? (
                  <Link
                    href="/login"
                    onClick={() => setMoreOpen(false)}
                    className="mb-1 flex min-h-[44px] items-center gap-3 rounded-xl bg-[var(--vf-forest-soft)] px-3.5 py-2.5 text-sm font-medium text-[var(--vf-forest)] hover:bg-[var(--vf-gold-soft)] transition-colors"
                  >
                    <LogIn className="h-4 w-4 shrink-0" />
                    <span>Sign in with Google</span>
                  </Link>
                ) : (
                  <div
                    aria-disabled="true"
                    className="mb-1 flex min-h-[42px] items-center justify-between gap-2 rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/55 px-3.5 py-2 text-xs text-[var(--vf-muted)] opacity-75 cursor-not-allowed"
                  >
                    <span className="inline-flex items-center gap-2 font-medium">
                      <LogIn className="h-3.5 w-3.5 shrink-0" />
                      <span>Continue with Google</span>
                    </span>
                    <span className="rounded-full bg-[var(--vf-surface)] px-2 py-0.5 text-[10px]">
                      Soon
                    </span>
                  </div>
                )}

                {MORE_MENU_LINKS.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMoreOpen(false)}
                      className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                        active
                          ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                          : "text-[var(--vf-text)] hover:bg-[var(--vf-surface)]"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}

                <button
                  type="button"
                  onClick={() => {
                    toggleSeason();
                    showToast(
                      isChristmasMode
                        ? "Switched to Classic Sanctuary palette"
                        : "Candlelight Christmas theme active"
                    );
                  }}
                  className="sm:hidden w-full flex min-h-[44px] items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[var(--vf-text)] hover:bg-[var(--vf-surface)] border-t border-[var(--vf-border)] mt-1 pt-2 transition-colors"
                >
                  <span className="inline-flex items-center gap-3">
                    <Sparkles className="h-4 w-4 text-[var(--vf-gold)] shrink-0" />
                    <span>Christmas Accent</span>
                  </span>
                  <span className="text-[11px] font-semibold text-[var(--vf-gold)]">
                    {isChristmasMode ? "On" : "Off"}
                  </span>
                </button>

                {hydrated && isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      signOutAccount("/");
                    }}
                    className="w-full flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)] transition-colors border-t border-[var(--vf-border)] mt-1 pt-2"
                  >
                    <LogOut className="h-4 w-4 shrink-0" />
                    <span>Sign out</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Dock Navigation */}
      <nav
        aria-label="Mobile Quick Dock"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 vf-glass border-t border-[var(--vf-border)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="w-[90%] max-w-lg mx-auto grid grid-cols-5 h-16">
          {CORE_FIVE_NAV.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 px-0.5 text-[10px] sm:text-[11px] transition-colors active:scale-95 ${
                  active
                    ? item.href === "/moments"
                      ? "text-[var(--vf-text)] font-semibold"
                      : "text-[var(--vf-forest)] font-medium"
                    : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                <span
                  className={`flex h-7 w-10 items-center justify-center rounded-full transition-colors ${
                    active
                      ? item.href === "/moments"
                        ? "bg-[var(--vf-gold-soft)] ring-1 ring-[var(--vf-gold)]/45 text-[var(--vf-gold)]"
                        : "bg-[var(--vf-forest-soft)]"
                      : ""
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={active ? 2.1 : 1.75} />
                </span>
                <span className="truncate max-w-full">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
