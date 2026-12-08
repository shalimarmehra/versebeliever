"use client";

import { useCallback } from "react";
import { STORAGE_KEYS } from "@/lib/storage/localStorage";
import { useLocalStorageValue } from "@/hooks/useLocalStorageValue";

export const DEFAULT_MEMORIZE_STATE = {
  masteredIds: [],
  practiceCount: 0,
  quizRoundsCompleted: 0,
  quizCorrectTotal: 0,
  quizAnsweredTotal: 0,
};

function normalizeMemorizeState(candidate, fallback) {
  if (!candidate || typeof candidate !== "object") return fallback;
  return {
    masteredIds: Array.isArray(candidate.masteredIds) ? candidate.masteredIds : [],
    practiceCount: Number(candidate.practiceCount) || 0,
    quizRoundsCompleted: Number(candidate.quizRoundsCompleted) || 0,
    quizCorrectTotal: Number(candidate.quizCorrectTotal) || 0,
    quizAnsweredTotal: Number(candidate.quizAnsweredTotal) || 0,
  };
}

export function useMemorizeProgress() {
  const [state, setState, { hydrated }] = useLocalStorageValue(
    STORAGE_KEYS.MEMORIZE_PROGRESS,
    DEFAULT_MEMORIZE_STATE,
    normalizeMemorizeState
  );

  const isMastered = useCallback(
    (id) => state.masteredIds.includes(id),
    [state.masteredIds]
  );

  const toggleMastered = useCallback(
    (id) => {
      if (!id) return false;
      let added = false;
      setState((prev) => {
        const exists = prev.masteredIds.includes(id);
        added = !exists;
        return {
          ...prev,
          masteredIds: exists
            ? prev.masteredIds.filter((x) => x !== id)
            : [...prev.masteredIds, id],
          practiceCount: prev.practiceCount + (added ? 1 : 0),
        };
      });
      return added;
    },
    [setState]
  );

  const recordPractice = useCallback(() => {
    setState((prev) => ({
      ...prev,
      practiceCount: (prev.practiceCount || 0) + 1,
    }));
  }, [setState]);

  const recordQuizRound = useCallback(
    (correct, total) => {
      setState((prev) => ({
        ...prev,
        quizRoundsCompleted: (prev.quizRoundsCompleted || 0) + 1,
        quizCorrectTotal: (prev.quizCorrectTotal || 0) + Number(correct || 0),
        quizAnsweredTotal: (prev.quizAnsweredTotal || 0) + Number(total || 0),
      }));
    },
    [setState]
  );

  return {
    masteredIds: state.masteredIds,
    practiceCount: state.practiceCount,
    quizRoundsCompleted: state.quizRoundsCompleted,
    quizCorrectTotal: state.quizCorrectTotal,
    quizAnsweredTotal: state.quizAnsweredTotal,
    isMastered,
    toggleMastered,
    recordPractice,
    recordQuizRound,
    hydrated,
  };
}
