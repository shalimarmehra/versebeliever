"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUp } from "lucide-react";

const RADIUS = 18;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const SHOW_AFTER_PX = 360;

export default function ScrollToTopButton({
  hidden = false,
  isDistractionFree = false,
}) {
  const pathname = usePathname();
  const [state, setState] = useState({ visible: false, progress: 0 });

  const isMoments =
    pathname === "/moments" || pathname?.startsWith("/moments/");
  const isReaderRoute = pathname?.startsWith("/read");

  useEffect(() => {
    if (typeof window === "undefined" || isMoments) return undefined;

    let rafId = 0;

    const measure = () => {
      rafId = 0;
      const doc = document.documentElement;
      const y = window.scrollY || doc.scrollTop || 0;
      const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
      const progress = maxScroll > 0 ? Math.min(1, Math.max(0, y / maxScroll)) : 0;
      const visible = y > SHOW_AFTER_PX && maxScroll > 400;

      setState((prev) => {
        const roundedPrev = Math.round(prev.progress * 100);
        const roundedNext = Math.round(progress * 100);
        if (prev.visible === visible && roundedPrev === roundedNext) {
          return prev;
        }
        return { visible, progress };
      });
    };

    const scheduleMeasure = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(measure);
    };

    scheduleMeasure();
    window.addEventListener("scroll", scheduleMeasure, { passive: true });
    window.addEventListener("resize", scheduleMeasure, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleMeasure);
      window.removeEventListener("resize", scheduleMeasure);
    };
  }, [isMoments, pathname]);

  if (isMoments) return null;

  const isShown = state.visible && !hidden;
  const dashOffset = CIRCUMFERENCE * (1 - state.progress);

  const mobileBottomClass = isReaderRoute
    ? isDistractionFree
      ? "bottom-[calc(1.25rem+env(safe-area-inset-bottom))]"
      : "bottom-[calc(8.25rem+env(safe-area-inset-bottom))]"
    : "bottom-[calc(4.85rem+env(safe-area-inset-bottom))]";

  const handleScrollTop = () => {
    if (typeof window === "undefined") return;
    const reduceMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: 0,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  return (
    <button
      type="button"
      onClick={handleScrollTop}
      aria-label="Scroll to top"
      aria-hidden={!isShown}
      tabIndex={isShown ? 0 : -1}
      title="Back to top"
      className={`no-print group fixed right-4 md:right-6 ${mobileBottomClass} md:bottom-6 z-30 flex h-10 w-10 md:h-11 md:w-11 items-center justify-center rounded-full vf-glass border border-[var(--vf-border-strong)] text-[var(--vf-text)] shadow-[var(--vf-shadow-float)] hover:border-[var(--vf-gold)] active:scale-95 transition-all duration-200 ${
        isShown
          ? "opacity-100 translate-y-0 scale-100 pointer-events-auto"
          : "opacity-0 translate-y-2 scale-95 pointer-events-none"
      }`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 40 40"
        className="absolute inset-0 h-full w-full -rotate-90 pointer-events-none"
      >
        <circle
          cx="20"
          cy="20"
          r={RADIUS}
          fill="none"
          stroke="var(--vf-border)"
          strokeWidth="1.75"
        />
        <circle
          cx="20"
          cy="20"
          r={RADIUS}
          fill="none"
          stroke="var(--vf-gold)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
          className="transition-[stroke-dashoffset] duration-150 ease-out"
        />
      </svg>
      <ArrowUp
        className="relative h-4 w-4 text-[var(--vf-forest)] group-hover:-translate-y-0.5 transition-transform"
        strokeWidth={2.2}
      />
    </button>
  );
}
