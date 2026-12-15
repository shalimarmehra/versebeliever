"use client";

import { useMemo, useState } from "react";
import { Copy, Download, Printer } from "lucide-react";
import { COMPETITION_BUCKETS } from "@/data/competitionVerses";
import { copyToClipboard } from "@/lib/utils/share";

export default function CompetitionPrintTab({
  sheetVerses,
  coordinatorTranslation,
  competitorName = "",
  setCompetitorName,
  countdown,
  showHindi,
  showToast,
}) {
  const [groupByBucket, setGroupByBucket] = useState(true);
  const [includeCheckboxes, setIncludeCheckboxes] = useState(true);
  const [safeOnly, setSafeOnly] = useState(false);

  const printableVerses = useMemo(
    () => (safeOnly ? sheetVerses.filter((v) => v.tier === "safe") : sheetVerses),
    [safeOnly, sheetVerses]
  );

  const groupedSections = useMemo(() => {
    if (!groupByBucket) {
      return [
        {
          id: "all",
          title: "Complete Competition Verse List",
          verses: printableVerses,
        },
      ];
    }

    const sections = [];
    for (const bucket of COMPETITION_BUCKETS) {
      const items = printableVerses.filter((v) => v.bucket === bucket.id);
      if (items.length > 0) {
        sections.push({
          id: bucket.id,
          title: showHindi ? `${bucket.label} · ${bucket.hindiLabel}` : bucket.label,
          verses: items,
        });
      }
    }
    const unassigned = printableVerses.filter(
      (v) => !COMPETITION_BUCKETS.some((b) => b.id === v.bucket)
    );
    if (unassigned.length > 0) {
      sections.push({ id: "other", title: "Additional Verses", verses: unassigned });
    }
    return sections;
  }, [groupByBucket, printableVerses, showHindi]);

  const orderedForIndex = useMemo(
    () => groupedSections.flatMap((s) => s.verses),
    [groupedSections]
  );

  const buildPlainTextExport = () => {
    const lines = [
      "VERSEBELIEVER — BIBLE VERSE COMPETITION VERIFICATION SHEET",
      `Competitor: ${competitorName.trim() || "_______________________"}`,
      `Target Date: ${countdown.formattedDate} (Last Sunday of January)`,
      `Submitted Version: ${coordinatorTranslation} | Total Verses: ${printableVerses.length}`,
      "Rules: 6-Player Round-Robin | >3s Pause/Fumble = 1 Strike (Max 3) | No Repeats",
      "=".repeat(68),
      "",
    ];

    let num = 1;
    for (const sec of groupedSections) {
      lines.push(`[ ${sec.title.toUpperCase()} ] (${sec.verses.length})`);
      lines.push("-".repeat(48));
      for (const v of sec.verses) {
        const refLine =
          showHindi && v.hindiReference
            ? `${v.reference} / ${v.hindiReference}`
            : v.reference;
        lines.push(`${num}. ${refLine} (${v.translation || coordinatorTranslation})`);
        lines.push(`   "${v.text}"`);
        if (showHindi && v.hindiText) {
          lines.push(`   "${v.hindiText}"`);
        }
        if (includeCheckboxes) {
          lines.push("   [ ] Used cleanly   [ ] Pause >3s / Fumble");
        }
        lines.push("");
        num += 1;
      }
    }
    return lines.join("\n");
  };

  const handleCopySheet = async () => {
    const text = buildPlainTextExport();
    await copyToClipboard(text);
    showToast(`Copied ${printableVerses.length}-verse Volunteer Sheet`);
  };

  const handleDownloadTxt = () => {
    const text = buildPlainTextExport();
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `versebeliever-competition-sheet-${printableVerses.length}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast("Downloaded printable .txt verification sheet");
  };

  let runningIndex = 0;

  return (
    <div className="space-y-5">
      {/* Controls (hidden during Print) */}
      <div className="no-print rounded-3xl vf-card p-4 sm:p-5 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setGroupByBucket((p) => !p)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors ${
                groupByBucket
                  ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                  : "border-[var(--vf-border)] text-[var(--vf-muted)]"
              }`}
            >
              {groupByBucket ? "Grouped by Character / Book" : "Flat Numbered List"}
            </button>

            <button
              type="button"
              onClick={() => setIncludeCheckboxes((p) => !p)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors ${
                includeCheckboxes
                  ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                  : "border-[var(--vf-border)] text-[var(--vf-muted)]"
              }`}
            >
              {includeCheckboxes ? "Volunteer Checkboxes: On" : "Checkboxes: Off"}
            </button>

            <button
              type="button"
              onClick={() => setSafeOnly((p) => !p)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors ${
                safeOnly
                  ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                  : "border-[var(--vf-border)] text-[var(--vf-muted)]"
              }`}
            >
              {safeOnly ? "Safe Reserves Only" : `All Verses (${sheetVerses.length})`}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopySheet}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>Copy Sheet</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadTxt}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download .txt</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-1.5 text-xs font-medium hover:opacity-95"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Volunteer Sheet</span>
            </button>
          </div>
        </div>

        {setCompetitorName && (
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[var(--vf-border)]/70">
            <label
              htmlFor="vf-comp-name"
              className="text-xs font-medium text-[var(--vf-muted)]"
            >
              Competitor Name on Sheet:
            </label>
            <input
              id="vf-comp-name"
              type="text"
              value={competitorName}
              onChange={(e) => setCompetitorName(e.target.value)}
              placeholder="Enter your name for the church judge sheet..."
              className="w-full sm:w-72 rounded-full border border-[var(--vf-border)] bg-[var(--vf-bg)] px-3.5 py-1.5 text-xs text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
            />
          </div>
        )}
      </div>

      {/* Printable Volunteer Verification Document */}
      <div className="rounded-3xl vf-card print:shadow-none print:border-neutral-300 print:bg-white p-5 sm:p-8 space-y-6">
        <div className="border-b border-[var(--vf-border)] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--vf-gold)] print:text-neutral-600">
              Volunteer Judge Verification Sheet
            </p>
            <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)] print:text-black">
              Bible Verse Competition — Word-for-Word Script
            </h2>
            <p className="text-xs text-[var(--vf-muted)] print:text-neutral-700 mt-0.5">
              {countdown.formattedDate} · Translation: <strong>{coordinatorTranslation}</strong> ·{" "}
              {printableVerses.length} submitted verses
            </p>
          </div>
          <div className="text-xs text-[var(--vf-muted)] print:text-neutral-700">
            Competitor: <strong className="text-[var(--vf-text)] print:text-black">{competitorName.trim() || "_______________________"}</strong>
          </div>
        </div>

        {orderedForIndex.length > 0 && (
          <div className="rounded-2xl border border-[var(--vf-border)] print:border-neutral-300 bg-[var(--vf-surface)]/45 print:bg-neutral-50 p-3.5 space-y-2 break-inside-avoid">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--vf-muted)] print:text-neutral-700">
              Judge Quick-Locate Reference Index
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-1.5 text-[11px] text-[var(--vf-text-soft)] print:text-neutral-800">
              {orderedForIndex.map((v, idx) => (
                <span key={v.id} className="truncate tabular-nums">
                  <strong>#{idx + 1}</strong> {v.reference}
                </span>
              ))}
            </div>
          </div>
        )}

        {printableVerses.length === 0 ? (
          <p className="text-sm text-[var(--vf-muted)] py-6 text-center">
            No verses currently match this printout view. Add verses from the Verse Bank tab first.
          </p>
        ) : (
          <div className="space-y-6">
            {groupedSections.map((sec) => (
              <section key={sec.id} className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--vf-forest)] print:text-black border-b border-[var(--vf-border)]/70 pb-1.5">
                  {sec.title} ({sec.verses.length})
                </h3>

                <div className="divide-y divide-[var(--vf-border)]/60">
                  {sec.verses.map((v) => {
                    runningIndex += 1;
                    return (
                      <div
                        key={v.id}
                        className="py-2.5 flex flex-col sm:flex-row sm:items-start justify-between gap-2 break-inside-avoid"
                      >
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="text-xs font-bold text-[var(--vf-gold)] print:text-black tabular-nums">
                              #{runningIndex}
                            </span>
                            <span className="text-sm font-semibold text-[var(--vf-forest)] print:text-black">
                              {v.reference}
                            </span>
                            {showHindi && v.hindiReference && (
                              <span
                                lang="hi"
                                className="font-scripture-hindi text-xs font-medium text-[var(--vf-muted)] print:text-neutral-700"
                              >
                                ({v.hindiReference})
                              </span>
                            )}
                          </div>
                          <p className="font-scripture-newsreader text-sm text-[var(--vf-text)] print:text-black leading-relaxed">
                            {v.text}
                          </p>
                          {showHindi && v.hindiText && (
                            <p
                              lang="hi"
                              className="font-scripture-hindi text-xs text-[var(--vf-text-soft)] print:text-neutral-800"
                            >
                              {v.hindiText}
                            </p>
                          )}
                        </div>

                        {includeCheckboxes && (
                          <div className="flex items-center gap-3 shrink-0 text-[11px] text-[var(--vf-muted)] print:text-neutral-700 pt-0.5">
                            <span>[ ] Spoken</span>
                            <span>[ ] Strike</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
