"use client";

import { useState } from "react";
import { NotebookPen, Pin, Trash2, X } from "lucide-react";
import { useNotes } from "@/hooks/useNotes";
import { useAppShell } from "@/components/shared/AppContext";

const SUGGESTED_TAGS = ["promise", "prayer", "study", "peace", "sermon"];

export default function NoteEditorModal({ verse, existingNote = null, onClose }) {
  const { saveNote, deleteNote } = useNotes();
  const { showToast } = useAppShell();

  const [title, setTitle] = useState(existingNote?.title || "");
  const [content, setContent] = useState(existingNote?.content || "");
  const [tagsInput, setTagsInput] = useState(
    Array.isArray(existingNote?.tags) ? existingNote.tags.join(", ") : ""
  );
  const [pinned, setPinned] = useState(Boolean(existingNote?.pinned));
  const [confirmDelete, setConfirmDelete] = useState(false);

  const currentTagSet = new Set(
    tagsInput
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean)
  );

  const toggleSuggestedTag = (tag) => {
    const existing = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const lower = tag.toLowerCase();
    const has = existing.some((t) => t.toLowerCase() === lower);
    const next = has
      ? existing.filter((t) => t.toLowerCase() !== lower)
      : [...existing, tag];
    setTagsInput(next.join(", "));
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    const tags = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    saveNote(verse, {
      id: existingNote?.id || null,
      title,
      content,
      tags,
      pinned,
    });
    showToast(existingNote ? "Reflection updated" : `Saved note on ${verse.reference}`);
    onClose?.();
  };

  const handleDelete = () => {
    if (!existingNote?.id) return;
    deleteNote(existingNote.id);
    showToast("Note deleted");
    onClose?.();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/45 backdrop-blur-xs p-0 md:p-6 vf-animate-fade"
      role="dialog"
      aria-modal="true"
      aria-label="Verse Journal Note"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <form
        onSubmit={handleSave}
        className="w-full max-w-xl rounded-t-3xl md:rounded-3xl vf-card overflow-hidden flex flex-col max-h-[92dvh] vf-animate-sheet md:vf-animate-pop"
      >
        {/* Mobile sheet drag handle */}
        <div className="shrink-0 flex justify-center pt-2.5 pb-1 md:hidden bg-[var(--vf-surface)]/55">
          <span className="h-1 w-10 rounded-full bg-[var(--vf-border-strong)]" />
        </div>

        {/* Header */}
        <div className="shrink-0 flex items-center justify-between border-b border-[var(--vf-border)] px-4 sm:px-5 py-3.5 md:py-4 bg-[var(--vf-surface)]/55">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--vf-forest-soft)] text-[var(--vf-forest)]">
              <NotebookPen className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-serif-display text-lg font-medium text-[var(--vf-text)] truncate">
                {existingNote ? "Edit Reflection" : "Personal Reflection"}
              </h2>
              <p className="text-xs text-[var(--vf-muted)] truncate">{verse?.reference}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              aria-pressed={pinned}
              onClick={() => setPinned((p) => !p)}
              title={pinned ? "Pinned priority" : "Pin note"}
              aria-label={pinned ? "Unpin note" : "Pin note"}
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                pinned
                  ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-gold)]"
                  : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/60 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              }`}
            >
              <Pin className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close note editor"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/60 text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)] transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Passage Context */}
        <div className="min-h-0 flex-1 px-4 sm:px-5 pt-4 pb-3 overflow-y-auto space-y-4">
          {verse?.text && (
            <blockquote className="rounded-2xl border-l-2 border-[var(--vf-gold)] bg-[var(--vf-surface)]/45 px-4 py-3 font-scripture-newsreader text-sm leading-relaxed text-[var(--vf-text-soft)]">
              &ldquo;{verse.text}&rdquo;
            </blockquote>
          )}

          <div>
            <label
              htmlFor="vf-note-title"
              className="block text-xs font-medium text-[var(--vf-muted)] mb-1"
            >
              Title (optional)
            </label>
            <input
              id="vf-note-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="A brief heading for this thought..."
              className="w-full min-h-[42px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)] px-3.5 py-2 text-base sm:text-sm text-[var(--vf-text)] placeholder:text-[var(--vf-muted)] focus:outline-none focus:border-[var(--vf-gold)]"
            />
          </div>

          <div>
            <label
              htmlFor="vf-note-body"
              className="block text-xs font-medium text-[var(--vf-muted)] mb-1"
            >
              Journal Entry
            </label>
            <textarea
              id="vf-note-body"
              rows={5}
              required
              autoFocus
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What stands out in this passage? Write a quiet reflection, prayer, or observation..."
              className="w-full rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)] px-3.5 py-3 text-base sm:text-sm leading-relaxed text-[var(--vf-text)] placeholder:text-[var(--vf-muted)] focus:outline-none focus:border-[var(--vf-gold)] resize-y"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="vf-note-tags"
              className="block text-xs font-medium text-[var(--vf-muted)]"
            >
              Labels (comma separated)
            </label>
            <input
              id="vf-note-tags"
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="peace, morning prayer, study"
              className="w-full min-h-[40px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)] px-3.5 py-2 text-base sm:text-xs text-[var(--vf-text)] placeholder:text-[var(--vf-muted)] focus:outline-none focus:border-[var(--vf-gold)]"
            />
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_TAGS.map((tag) => {
                const active = currentTagSet.has(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleSuggestedTag(tag)}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                      active
                        ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)] text-[var(--vf-text)]"
                        : "border border-[var(--vf-border)] bg-[var(--vf-surface)]/55 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                    }`}
                  >
                    {active ? `✓ ${tag}` : `+ ${tag}`}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--vf-border)] px-4 sm:px-5 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] md:pb-3.5 bg-[var(--vf-bg)]/70">
          {existingNote ? (
            confirmDelete ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDelete}
                  className="min-h-[40px] rounded-full bg-red-600 text-white px-3.5 py-1.5 text-xs font-medium hover:bg-red-700"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[40px] px-2 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 text-xs text-[var(--vf-muted)] hover:text-red-600 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Note
              </button>
            )
          ) : (
            <span className="text-[11px] text-[var(--vf-muted)]">Saved privately on this device</span>
          )}

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-full px-4 py-2 text-xs font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!content.trim()}
              className="min-h-[40px] rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2 text-xs font-medium disabled:opacity-45 hover:opacity-95 transition-opacity"
            >
              Save Reflection
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
