"use client";

import { useCallback } from "react";
import { STORAGE_KEYS } from "@/lib/storage/localStorage";
import { useLocalStorageValue } from "@/hooks/useLocalStorageValue";
import { stampSyncFields } from "@/lib/storage/syncArchitecture";

export const PRAYER_CATEGORIES = [
  "personal",
  "intercession",
  "family",
  "guidance",
  "healing",
  "praise",
];

const EMPTY_PRAYERS = [];

function sanitizeCategory(category) {
  return PRAYER_CATEGORIES.includes(category) ? category : "personal";
}

function normalizePrayers(candidate, fallback) {
  if (!Array.isArray(candidate)) return fallback;
  return candidate
    .filter((p) => p && typeof p === "object" && p.id && p.title)
    .map((p) => ({
      ...p,
      category: sanitizeCategory(p.category),
      personName: typeof p.personName === "string" ? p.personName : "",
      pinned: Boolean(p.pinned),
      prayedCount: Math.max(0, Number(p.prayedCount) || 0),
      lastPrayedAt: p.lastPrayedAt || null,
      endVerse: Number(p.endVerse) || 0,
    }));
}

export function usePrayers() {
  const [prayers, setPrayers, { hydrated }] = useLocalStorageValue(
    STORAGE_KEYS.PRAYERS,
    EMPTY_PRAYERS,
    normalizePrayers
  );

  const addPrayer = useCallback(
    ({
      title,
      details = "",
      category = "personal",
      personName = "",
      lordNameId = "",
      anchorRef = "",
      bookId = "",
      chapter = 0,
      verse = 0,
      endVerse = 0,
      pinned = false,
    }) => {
      const cleanTitle = String(title || "").trim();
      if (!cleanTitle) return null;
      const cleanCategory = sanitizeCategory(category);
      const now = new Date().toISOString();
      const record = stampSyncFields({
        id: `prayer:${Date.now()}:${Math.random().toString(36).slice(2, 7)}`,
        title: cleanTitle,
        details: String(details || "").trim(),
        category: cleanCategory,
        personName: String(personName || "").trim(),
        lordNameId: lordNameId || "",
        anchorRef: String(anchorRef || "").trim(),
        bookId: bookId || "",
        chapter: Number(chapter) || 0,
        verse: Number(verse) || 0,
        endVerse: Number(endVerse) || 0,
        pinned: Boolean(pinned),
        prayedCount: 0,
        lastPrayedAt: null,
        status: cleanCategory === "praise" ? "answered" : "active",
        answerNote: "",
        createdAt: now,
        updatedAt: now,
        answeredAt: cleanCategory === "praise" ? now : null,
      });

      setPrayers((prev) => [record, ...prev]);
      return record;
    },
    [setPrayers]
  );

  const updatePrayer = useCallback(
    (id, updates) => {
      setPrayers((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          const nextCategory = updates.category
            ? sanitizeCategory(updates.category)
            : item.category;
          const nextTitle =
            updates.title !== undefined
              ? String(updates.title || "").trim() || item.title
              : item.title;
          return stampSyncFields({
            ...item,
            ...updates,
            title: nextTitle,
            category: nextCategory,
            personName:
              updates.personName !== undefined
                ? String(updates.personName || "").trim()
                : item.personName || "",
            details:
              updates.details !== undefined
                ? String(updates.details || "").trim()
                : item.details || "",
            updatedAt: new Date().toISOString(),
          });
        })
      );
    },
    [setPrayers]
  );

  const togglePinned = useCallback(
    (id) => {
      setPrayers((prev) =>
        prev.map((item) =>
          item.id === id
            ? stampSyncFields({
                ...item,
                pinned: !item.pinned,
                updatedAt: new Date().toISOString(),
              })
            : item
        )
      );
    },
    [setPrayers]
  );

  const logPrayed = useCallback(
    (id) => {
      const now = new Date().toISOString();
      setPrayers((prev) =>
        prev.map((item) =>
          item.id === id
            ? stampSyncFields({
                ...item,
                prayedCount: (Number(item.prayedCount) || 0) + 1,
                lastPrayedAt: now,
                updatedAt: now,
              })
            : item
        )
      );
    },
    [setPrayers]
  );

  const toggleAnswered = useCallback(
    (id, answerNote = "") => {
      const now = new Date().toISOString();
      setPrayers((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          const nextStatus = item.status === "answered" ? "active" : "answered";
          return stampSyncFields({
            ...item,
            status: nextStatus,
            answerNote:
              nextStatus === "answered"
                ? String(answerNote || item.answerNote || "").trim()
                : item.answerNote,
            answeredAt: nextStatus === "answered" ? now : null,
            updatedAt: now,
          });
        })
      );
    },
    [setPrayers]
  );

  const deletePrayer = useCallback(
    (id) => {
      setPrayers((prev) => prev.filter((item) => item.id !== id));
    },
    [setPrayers]
  );

  return {
    prayers,
    addPrayer,
    updatePrayer,
    togglePinned,
    logPrayed,
    toggleAnswered,
    deletePrayer,
    hydrated,
  };
}
