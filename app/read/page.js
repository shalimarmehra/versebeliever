import { Suspense } from "react";
import ContinuousReader from "@/components/reader/ContinuousReader";

export const metadata = {
  title: "Read Chapters — VerseBeliever",
};

function ReaderFallback() {
  return (
    <div className="vf-container py-10 sm:py-16 animate-pulse">
      <div className="mx-auto w-full max-w-[650px] space-y-6">
        <div className="h-3 w-28 rounded-full bg-[var(--vf-surface)]" />
        <div className="h-9 w-44 rounded-lg bg-[var(--vf-surface)]" />
        <div className="h-px w-full bg-[var(--vf-border)]" />
        <div className="space-y-4 pt-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="space-y-2">
              <div className="h-4 w-full rounded bg-[var(--vf-surface)]/80" />
              <div className="h-4 w-4/5 rounded bg-[var(--vf-surface)]/60" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ReadPage() {
  return (
    <Suspense fallback={<ReaderFallback />}>
      <ContinuousReader />
    </Suspense>
  );
}
