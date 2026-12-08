"use client";

import { useCallback } from "react";
import { STORAGE_KEYS } from "@/lib/storage/localStorage";
import { useLocalStorageValue } from "@/hooks/useLocalStorageValue";
import { stampSyncFields } from "@/lib/storage/syncArchitecture";

const EMPTY_PRAYERS = [];

function normalizePrayers(candidate, fallback) {
  if (!Array.isArray(candidate)) return fallback;
  return candidate.filter((p) => p && typeof p === "object" && p.id && p.title);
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
      lordNameId = "",
      anchorRef = "",
      bookId = "",
      chapter = 0,
      verse = 0,
    }) => {
      const cleanTitle = String(title || "").trim();
      if (!cleanTitle) return null;
      const now = new Date().toISOString();
      const record = stampSyncFields({
        id: `prayer:${Date.now()}:${Math.random().toString(36).slice(2, 7)}`,
        title: cleanTitle,
        details: String(details || "").trim(),
        category: ["personal", "intercession", "praise"].includes(category)
          ? category
          : "personal",
        lordNameId: lordNameId || "",
        anchorRef: String(anchorRef || "").trim(),
        bookId: bookId || "",
        chapter: Number(chapter) || 0,
        verse: Number(verse) || 0,
        status: category === "praise" ? "answered" : "active",
        answerNote: "",
        createdAt: now,
        updatedAt: now,
        answeredAt: category === "praise" ? now : null,
      });

      setPrayers((prev) => [record, ...prev]);
      return record;
    },
    [setPrayers]
  );

  const updatePrayer = useCallback(
    (id, updates) => {
      setPrayers((prev) =>
        prev.map((item) =>
          item.id === id
            ? stampSyncFields({
                ...item,
                ...updates,
                updatedAt: new Date().toISOString(),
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
            answerNote: nextStatus === "answered" ? String(answerNote || item.answerNote || "").trim() : item.answerNote,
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
    toggleAnswered,
    deletePrayer,
    hydrated,
  };
}
