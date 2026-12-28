"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Bookmark,
  Brain,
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
  Search,
  Settings,
  Sun,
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
  { href: "/characters", label: "Characters", icon: Users },
  { href: "/study", label: "Study", icon: Library },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/bookmarks", label: "Saved", icon: Bookmark },
];

const CORE_FIVE_NAV = [
  FULL_NAV[0],
  FULL_NAV[1],
  FULL_NAV[2],
  FULL_NAV[5],
  FULL_NAV[6],
];

const MENU_STUDY_ROUTES = [
  { href: "/read", label: "Chapters", icon: BookOpen },
  { href: "/moments", label: "Moments", icon: Layers },
  { href: "/characters", label: "Characters · 96", icon: Users },
  { href: "/study", label: "Study · 66 Books", icon: Library },
  { href: "/memorize", label: "Memorize & Quiz", icon: Brain },
  { href: "/discover", label: "Discover", icon: Compass },
];

const MENU_PERSONAL_ROUTES = [
  { href: "/prayers", label: "Prayer Journal", icon: HeartHandshake },
  { href: "/notes", label: "Personal Notes", icon: NotebookPen },
  { href: "/bookmarks", label: "Saved & Liked", icon: Bookmark },
  { href: "/history", label: "Reading History", icon: History },
  { href: "/", label: "Home Hub", icon: Home },
  { href: "/settings", label: "Settings", icon: Settings },
];

const ROUTE_TITLES = [
  { prefix: "/moments", label: "Scripture Moments" },
  { prefix: "/read", label: "Bible Reader" },
  { prefix: "/characters", label: "Bible Characters" },
  { prefix: "/study", label: "Study Library" },
  { prefix: "/memorize", label: "Memorize & Quiz" },
  { prefix: "/prayers", label: "Prayer Journal" },
  { prefix: "/notes", label: "Personal Notes" },
  { prefix: "/bookmarks", label: "Saved & Liked" },
  { prefix: "/history", label: "Reading History" },
  { prefix: "/discover", label: "Discover" },
  { prefix: "/settings", label: "Settings" },
  { prefix: "/login", label: "Account" },
];

function getRouteSubtitle(pathname) {
  if (!pathname || pathname === "/") return "Sacred Reading";
  const match = ROUTE_TITLES.find(
    (item) => pathname === item.prefix || pathname.startsWith(`${item.prefix}/`)
  );
  return match?.label || "Sacred Reading";
}

export default function Navbar() {
  const pathname = usePathname();
  const { openBookSelector, openSearch, isDistractionFree } = useAppShell();
  const { user, isAuthenticated, signOutAccount } = useAccount();
  const { resolvedTheme, toggleTheme, hydrated } = useTheme();
  const [moreOpen, setMoreOpen] = useState(false);
  const menuRef = useRef(null);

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

  const routeSubtitle = getRouteSubtitle(pathname);
  const isSubRoute = pathname && pathname !== "/";

  const renderMenuTiles = (items) =>
    items.map((item) => {
      const Icon = item.icon;
      const active = isActive(item.href);
      return (
        <Link
          key={item.href}
          href={item.href}
          aria-current={active ? "page" : undefined}
          onClick={() => setMoreOpen(false)}
          className={`flex min-h-[42px] items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors ${
            active
              ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] shadow-xs"
              : "bg-[var(--vf-bg)]/55 text-[var(--vf-text)] hover:bg-[var(--vf-surface)] border border-[var(--vf-border)]/70"
          }`}
        >
          <Icon className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{item.label}</span>
        </Link>
      );
    });

  return (
    <>
      {/* Single-Row Responsive Top Navigation (preserves h-14 md:h-16 geometry) */}
      <header className="sticky top-0 z-40 vf-glass border-b border-[var(--vf-border)] transition-colors">
        <div className="vf-container grid h-14 md:h-16 grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[auto_1fr_auto] items-center gap-2 sm:gap-3">
          {/* Left: Brand & Active Route Context */}
          <Link
            href="/"
            className="flex items-center gap-2 sm:gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--vf-gold)] rounded-lg py-1 pr-1 min-w-0 justify-self-start"
          >
            <VerseFlowLogo size={28} />
            <div className="flex flex-col leading-none min-w-0">
              <span className="font-serif-display text-base sm:text-lg md:text-xl font-medium tracking-tight text-[var(--vf-text)]">
                VerseBeliever
              </span>
              <span
                className={`text-[9px] uppercase tracking-[0.16em] mt-0.5 truncate ${
                  isSubRoute
                    ? "text-[var(--vf-gold)] font-semibold"
                    : "hidden sm:block text-[var(--vf-muted)]"
                }`}
              >
                {routeSubtitle}
              </span>
            </div>
          </Link>

          {/* Center Navigation: Core 5 on Tablet (md..lg), Full 7 on Desktop (lg+) */}
          <div className="hidden md:flex justify-center min-w-0">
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

          {/* Right: Utility Controls + Responsive Sanctuary Drawer */}
          <div className="flex items-center justify-end gap-1.5 shrink-0 relative" ref={menuRef}>
            <button
              type="button"
              onClick={openSearch}
              aria-label="Search Scripture"
              className="flex h-9 w-9 min-[400px]:w-auto min-[400px]:px-2.5 sm:px-3 items-center justify-center gap-1.5 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/90 text-xs xl:text-sm text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
            >
              <Search className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              <span className="hidden min-[400px]:inline">Search</span>
              <kbd className="hidden xl:inline-block rounded bg-[var(--vf-surface)] px-1.5 py-0.5 text-[10px] font-mono text-[var(--vf-muted)]">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                resolvedTheme === "dark" ? "Switch to light theme" : "Switch to dark theme"
              }
              title={resolvedTheme === "dark" ? "Light theme" : "Dark theme"}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/80 text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
            >
              {resolvedTheme === "dark" ? (
                <Sun className="h-4 w-4 text-[var(--vf-gold)]" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <Link
              href="/study"
              aria-label="Scripture Study Library"
              title="Study Library (66 Books)"
              aria-current={isActive("/study") ? "page" : undefined}
              className={`hidden md:flex lg:hidden h-9 w-9 items-center justify-center rounded-full border active:scale-95 transition-all ${
                isActive("/study")
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent"
                  : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/80 text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-border-strong)]"
              }`}
            >
              <Library className="h-4 w-4" />
            </Link>

            <Link
              href="/characters"
              aria-label="Bible Characters Atlas"
              title="Bible Characters"
              aria-current={isActive("/characters") ? "page" : undefined}
              className={`hidden md:flex lg:hidden h-9 w-9 items-center justify-center rounded-full border active:scale-95 transition-all ${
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
              className={`hidden xl:flex h-9 w-9 items-center justify-center rounded-full border active:scale-95 transition-all ${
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
              className={`hidden xl:flex h-9 w-9 items-center justify-center rounded-full border active:scale-95 transition-all ${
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

            {/* Menu Trigger */}
            <button
              type="button"
              onClick={() => setMoreOpen((prev) => !prev)}
              aria-label="Study tools and more pages"
              aria-expanded={moreOpen}
              className={`flex h-9 w-9 items-center justify-center rounded-full border active:scale-95 transition-all ${
                moreOpen
                  ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                  : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/80 text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-border-strong)]"
              }`}
            >
              {moreOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>

            {/* Mobile Scrim + Responsive Sanctuary Menu Sheet */}
            {moreOpen && (
              <>
                <div
                  aria-hidden="true"
                  onClick={() => setMoreOpen(false)}
                  className="md:hidden fixed inset-0 top-14 z-30 bg-black/30 backdrop-blur-[1.5px]"
                />

                <div
                  role="dialog"
                  aria-label="Sanctuary Navigation Menu"
                  className="vf-animate-pop fixed inset-x-0 top-14 z-50 mx-auto mt-2 w-[92%] max-w-md max-h-[calc(100dvh-6.5rem)] overflow-y-auto rounded-3xl vf-card p-3.5 shadow-[var(--vf-shadow-float)] space-y-3 md:absolute md:inset-x-auto md:right-0 md:top-12 md:mt-0 md:w-[340px] md:max-h-[calc(100dvh-5.5rem)] md:rounded-2xl md:p-3"
                >
                  {/* Quick Utilities */}
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        openBookSelector();
                      }}
                      className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[var(--vf-gold)]/45 bg-[var(--vf-gold-soft)] px-2 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-[var(--vf-gold)] shrink-0" />
                      <span className="truncate">Books</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        openSearch();
                      }}
                      className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/80 px-2 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
                    >
                      <Search className="h-3.5 w-3.5 text-[var(--vf-forest)] shrink-0" />
                      <span className="truncate">Search</span>
                    </button>

                    <button
                      type="button"
                      onClick={toggleTheme}
                      className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/80 px-2 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
                    >
                      {resolvedTheme === "dark" ? (
                        <Sun className="h-3.5 w-3.5 text-[var(--vf-gold)] shrink-0" />
                      ) : (
                        <Moon className="h-3.5 w-3.5 text-[var(--vf-forest)] shrink-0" />
                      )}
                      <span>{resolvedTheme === "dark" ? "Light" : "Dark"}</span>
                    </button>
                  </div>

                  {/* Account Card / Status */}
                  {hydrated && isAuthenticated && user ? (
                    <div className="rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 p-2.5 flex items-center gap-2.5">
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
                      className="flex min-h-[40px] items-center gap-2.5 rounded-xl bg-[var(--vf-forest-soft)] px-3 py-2 text-xs font-medium text-[var(--vf-forest)] hover:bg-[var(--vf-gold-soft)] transition-colors"
                    >
                      <LogIn className="h-4 w-4 shrink-0" />
                      <span>Sign in with Google</span>
                    </Link>
                  ) : (
                    <div
                      aria-disabled="true"
                      className="flex min-h-[38px] items-center justify-between gap-2 rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/55 px-3 py-1.5 text-xs text-[var(--vf-muted)] opacity-75 cursor-not-allowed"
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

                  {/* Grouped 2-Column Sanctuary Routes */}
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-muted)] px-1">
                      Scripture &amp; Study
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {renderMenuTiles(MENU_STUDY_ROUTES)}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-muted)] px-1">
                      Journal &amp; Sanctuary
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {renderMenuTiles(MENU_PERSONAL_ROUTES)}
                    </div>
                  </div>

                  {hydrated && isAuthenticated && (
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        signOutAccount("/");
                      }}
                      className="w-full flex min-h-[40px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)] transition-colors border-t border-[var(--vf-border)] pt-2"
                    >
                      <LogOut className="h-3.5 w-3.5 shrink-0" />
                      <span>Sign out</span>
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Dock Navigation (preserves exact h-16 + safe-area height) */}
      <nav
        aria-label="Mobile Quick Dock"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 vf-glass border-t border-[var(--vf-border)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="w-[90%] max-w-lg mx-auto grid grid-cols-5 h-16">
          {CORE_FIVE_NAV.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            const isMomentsTab = item.href === "/moments";
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 px-0.5 text-[10px] sm:text-[11px] transition-colors active:scale-95 ${
                  active
                    ? isMomentsTab
                      ? "text-[var(--vf-text)] font-semibold"
                      : "text-[var(--vf-forest)] font-semibold"
                    : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-0.5 h-0.5 w-6 rounded-full ${
                      isMomentsTab ? "bg-[var(--vf-gold)]" : "bg-[var(--vf-forest)]"
                    }`}
                  />
                )}
                <span
                  className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                    active
                      ? isMomentsTab
                        ? "bg-[var(--vf-gold-soft)] ring-1 ring-[var(--vf-gold)]/45 text-[var(--vf-gold)]"
                        : "bg-[var(--vf-forest-soft)] text-[var(--vf-forest)]"
                      : ""
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={active ? 2.15 : 1.75} />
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
