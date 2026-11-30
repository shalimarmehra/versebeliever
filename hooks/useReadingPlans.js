"use client";

import { useCallback } from "react";
import { STORAGE_KEYS } from "@/lib/storage/localStorage";
import { useLocalStorageValue } from "@/hooks/useLocalStorageValue";
import { getLocalDateStamp } from "@/lib/utils/verseKey";

const DEFAULT_PLANS = {
  activePlanId: null,
  plans: {},
};

const normalizePlans = (candidate, fallback) =>
  candidate && typeof candidate === "object" && !Array.isArray(candidate)
    ? {
        activePlanId: candidate.activePlanId || null,
        plans: candidate.plans || {},
      }
    : fallback;

export function useReadingPlans() {
  const [planState, setPlanState, { hydrated }] = useLocalStorageValue(
    STORAGE_KEYS.PLANS,
    DEFAULT_PLANS,
    normalizePlans
  );

  const startPlan = useCallback(
    (planId) => {
      const now = new Date().toISOString();
      setPlanState((prev) => {
        const existing = prev.plans?.[planId] || {
          startedAt: now,
          completedDays: [],
          completedDates: [],
        };
        return {
          activePlanId: planId,
          plans: {
            ...prev.plans,
            [planId]: {
              ...existing,
              lastOpenedAt: now,
            },
          },
        };
      });
    },
    [setPlanState]
  );

  const togglePlanDay = useCallback(
    (planId, dayNumber) => {
      const now = new Date().toISOString();
      const today = getLocalDateStamp();

      setPlanState((prev) => {
        const current = prev.plans?.[planId] || {
          startedAt: now,
          completedDays: [],
          completedDates: [],
        };
        const days = new Set(current.completedDays || []);
        if (days.has(dayNumber)) days.delete(dayNumber);
        else days.add(dayNumber);

        const dates = new Set(current.completedDates || []);
        dates.add(today);

        return {
          activePlanId: prev.activePlanId || planId,
          plans: {
            ...prev.plans,
            [planId]: {
              ...current,
              completedDays: Array.from(days).sort((a, b) => a - b),
              completedDates: Array.from(dates).sort(),
              lastOpenedAt: now,
            },
          },
        };
      });
    },
    [setPlanState]
  );

  const resetPlan = useCallback(
    (planId) => {
      setPlanState((prev) => {
        const nextPlans = { ...(prev.plans || {}) };
        delete nextPlans[planId];
        return {
          activePlanId: prev.activePlanId === planId ? null : prev.activePlanId,
          plans: nextPlans,
        };
      });
    },
    [setPlanState]
  );

  const getPlanProgress = useCallback(
    (planId, totalDays) => {
      const entry = planState.plans?.[planId];
      const completedDays = entry?.completedDays || [];
      const pct = totalDays > 0 ? Math.round((completedDays.length / totalDays) * 100) : 0;
      let nextDay = 1;
      for (let d = 1; d <= totalDays; d += 1) {
        if (!completedDays.includes(d)) {
          nextDay = d;
          break;
        }
      }
      if (completedDays.length >= totalDays && totalDays > 0) {
        nextDay = totalDays;
      }

      return {
        started: Boolean(entry),
        completedDays,
        completedCount: completedDays.length,
        percentage: pct,
        nextDay,
        isCompleted: totalDays > 0 && completedDays.length >= totalDays,
      };
    },
    [planState.plans]
  );

  return {
    activePlanId: planState.activePlanId,
    plansProgress: planState.plans,
    hydrated,
    startPlan,
    togglePlanDay,
    resetPlan,
    getPlanProgress,
  };
}
