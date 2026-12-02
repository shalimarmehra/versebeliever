"use client";

const ADVENT_CANDLES = [
  { week: 1, label: "Hope", minDay: 1, tone: "advent" },
  { week: 2, label: "Peace", minDay: 7, tone: "advent" },
  { week: 3, label: "Joy", minDay: 14, tone: "joy" },
  { week: 4, label: "Love", minDay: 21, tone: "advent" },
  { week: 5, label: "Christ", minDay: 25, tone: "christ" },
];

export default function AdventWreath({ dayOfMonth = 1 }) {
  const activeCount = ADVENT_CANDLES.filter((c) => dayOfMonth >= c.minDay).length;
  const currentCandle =
    [...ADVENT_CANDLES].reverse().find((c) => dayOfMonth >= c.minDay) ||
    ADVENT_CANDLES[0];

  return (
    <div className="flex flex-col items-start lg:items-end gap-2">
      <div
        className="inline-flex items-end gap-2.5 rounded-2xl border border-[var(--vf-gold)]/35 bg-[var(--vf-surface-elevated)]/80 px-3.5 py-2.5 shadow-xs"
        aria-label={`Advent candles: ${activeCount} of 5 lit (${currentCandle.label})`}
      >
        {ADVENT_CANDLES.map((candle) => {
          const lit = dayOfMonth >= candle.minDay;
          const isChrist = candle.tone === "christ";
          const isJoy = candle.tone === "joy";
          const heightClass = isChrist ? "h-9" : candle.week % 2 === 0 ? "h-6" : "h-7";
          const bodyColor = isChrist
            ? "bg-[#FDFBF5] border-[var(--vf-gold)]/70"
            : isJoy
            ? "bg-[var(--vf-crimson-soft)] border-[var(--vf-crimson)]/45"
            : "bg-[var(--vf-forest-soft)] border-[var(--vf-forest)]/30";

          return (
            <div key={candle.week} className="flex flex-col items-center gap-1">
              <div className="relative flex h-4 w-4 items-center justify-center">
                {lit ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-amber-400/35 blur-[4px]"
                    />
                    <span
                      aria-hidden="true"
                      className="vf-candle-flame relative h-2.5 w-1.5 rounded-full bg-gradient-to-t from-amber-500 via-amber-300 to-amber-100 shadow-[0_0_8px_rgba(245,158,11,0.75)]"
                    />
                  </>
                ) : (
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-[1.5px] rounded-full bg-[var(--vf-muted-light)]/50 mt-2"
                  />
                )}
              </div>

              <div
                className={`w-3.5 ${heightClass} rounded-t-sm rounded-b-[2px] border transition-colors ${bodyColor} ${
                  lit ? "opacity-100" : "opacity-55"
                }`}
              />

              <span
                className={`text-[9px] font-medium tracking-wide ${
                  lit ? "text-[var(--vf-text)]" : "text-[var(--vf-muted)] opacity-75"
                }`}
              >
                {candle.label}
              </span>
            </div>
          );
        })}
      </div>

      <span className="text-[11px] text-[var(--vf-muted)]">
        {dayOfMonth >= 25
          ? "Christ Candle Lit — Emmanuel, God With Us"
          : `Week ${currentCandle.week}: Candle of ${currentCandle.label}`}
      </span>
    </div>
  );
}
