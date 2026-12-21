"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type {
  DailyHydration,
  MealLog,
  MealType,
  UserProfile,
} from "@/types/nutrition";
import {
  DEFAULT_PROFILE,
  getLocalDateKey,
  sumMealTotals,
} from "@/lib/goals";
import {
  clearAllLocalData,
  createSeedMeals,
  deleteMealImageBlob,
  loadHydrationMap,
  loadMeals,
  loadProfile,
  loadTheme,
  saveHydrationMap,
  saveMealImageBlob,
  saveMeals,
  saveProfile,
  saveTheme,
} from "@/lib/storage";
import { dataUrlToBlob } from "@/lib/image";

interface NutritionContextValue {
  hydrated: boolean;
  profile: UserProfile;
  meals: MealLog[];
  hydrationMap: Record<string, DailyHydration>;
  selectedDateKey: string;
  setSelectedDateKey: (dateKey: string) => void;
  theme: "dark" | "light";
  toggleTheme: () => void;
  liveAiConfigured: boolean | null;
  aiModelName: string;
  requiresAccessCode: boolean;
  updateProfile: (next: UserProfile) => void;
  addMeal: (meal: MealLog, imageDataUrl?: string) => Promise<void>;
  deleteMeal: (mealId: string) => Promise<void>;
  relogMeal: (meal: MealLog, targetMealType?: MealType, dateKey?: string) => void;
  addWater: (dateKey: string, deltaMl: number) => void;
  setWater: (dateKey: string, waterMl: number) => void;
  loadSampleData: () => void;
  clearAllData: () => Promise<void>;
  getDayTotals: (dateKey: string) => ReturnType<typeof sumMealTotals>;
  getDayMeals: (dateKey: string) => MealLog[];
  getDayWater: (dateKey: string) => number;
}

const NutritionContext = createContext<NutritionContextValue | null>(null);

export function NutritionProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [meals, setMeals] = useState<MealLog[]>([]);
  const [hydrationMap, setHydrationMap] = useState<Record<string, DailyHydration>>({});
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => getLocalDateKey());
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [liveAiConfigured, setLiveAiConfigured] = useState<boolean | null>(null);
  const [aiModelName, setAiModelName] = useState<string>("gemini-3.5-flash-lite");
  const [requiresAccessCode, setRequiresAccessCode] = useState<boolean>(false);

  useEffect(() => {
    const storedProfile = loadProfile();
    const storedMeals = loadMeals();
    const storedHydration = loadHydrationMap();
    const storedTheme = loadTheme();

    setProfile(storedProfile);
    setMeals(storedMeals);
    setHydrationMap(storedHydration);
    setTheme(storedTheme);
    setHydrated(true);

    document.documentElement.classList.toggle("light", storedTheme === "light");
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/analyze-meal", { method: "GET" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            liveAiConfigured?: boolean;
            model?: string;
            requiresAccessCode?: boolean;
          } | null
        ) => {
          if (!active || !data) return;
          setLiveAiConfigured(Boolean(data.liveAiConfigured));
          if (data.model) setAiModelName(data.model);
          setRequiresAccessCode(Boolean(data.requiresAccessCode));
        }
      )
      .catch(() => {
        if (active) setLiveAiConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      saveTheme(next);
      document.documentElement.classList.toggle("light", next === "light");
      return next;
    });
  }, []);

  const updateProfile = useCallback((next: UserProfile) => {
    setProfile(next);
    saveProfile(next);
  }, []);

  const addMeal = useCallback(async (meal: MealLog, imageDataUrl?: string) => {
    let imageId = meal.imageId;
    if (imageDataUrl) {
      try {
        imageId = imageId ?? `img-${meal.id}`;
        await saveMealImageBlob(imageId, dataUrlToBlob(imageDataUrl));
      } catch {
        imageId = undefined;
      }
    }
    const storedMeal: MealLog = { ...meal, imageId };
    setMeals((prev) => {
      const next = [storedMeal, ...prev].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
      saveMeals(next);
      return next;
    });
  }, []);

  const deleteMeal = useCallback(async (mealId: string) => {
    let imageIdToDelete: string | undefined;
    setMeals((prev) => {
      const found = prev.find((m) => m.id === mealId);
      imageIdToDelete = found?.imageId;
      const next = prev.filter((m) => m.id !== mealId);
      saveMeals(next);
      return next;
    });
    if (imageIdToDelete) {
      await deleteMealImageBlob(imageIdToDelete);
    }
  }, []);

  const relogMeal = useCallback(
    (meal: MealLog, targetMealType?: MealType, dateKey?: string) => {
      const targetDate = dateKey ?? selectedDateKey;
      const id = `meal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const cloned: MealLog = {
        ...meal,
        id,
        dateKey: targetDate,
        createdAt: new Date().toISOString(),
        mealType: targetMealType ?? meal.mealType,
        source: "relog",
      };
      setMeals((prev) => {
        const next = [cloned, ...prev].sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt)
        );
        saveMeals(next);
        return next;
      });
    },
    [selectedDateKey]
  );

  const setWater = useCallback((dateKey: string, waterMl: number) => {
    const clamped = Math.max(0, Math.min(10000, Math.round(waterMl)));
    setHydrationMap((prev) => {
      const next = {
        ...prev,
        [dateKey]: {
          dateKey,
          waterMl: clamped,
          updatedAt: new Date().toISOString(),
        },
      };
      saveHydrationMap(next);
      return next;
    });
  }, []);

  const addWater = useCallback((dateKey: string, deltaMl: number) => {
    setHydrationMap((prev) => {
      const current = prev[dateKey]?.waterMl ?? 0;
      const nextMl = Math.max(0, Math.min(10000, current + deltaMl));
      const next = {
        ...prev,
        [dateKey]: {
          dateKey,
          waterMl: nextMl,
          updatedAt: new Date().toISOString(),
        },
      };
      saveHydrationMap(next);
      return next;
    });
  }, []);

  const loadSampleData = useCallback(() => {
    const seeds = createSeedMeals();
    setMeals((prev) => {
      const nonSeed = prev.filter((m) => !m.id.startsWith("seed-"));
      const next = [...seeds, ...nonSeed].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
      saveMeals(next);
      return next;
    });
    const today = getLocalDateKey();
    setHydrationMap((prev) => {
      const next = {
        ...prev,
        [today]: {
          dateKey: today,
          waterMl: Math.max(prev[today]?.waterMl ?? 0, 1500),
          updatedAt: new Date().toISOString(),
        },
      };
      saveHydrationMap(next);
      return next;
    });
  }, []);

  const clearAllData = useCallback(async () => {
    await clearAllLocalData();
    setMeals([]);
    setHydrationMap({});
  }, []);

  const getDayMeals = useCallback(
    (dateKey: string) => meals.filter((m) => m.dateKey === dateKey),
    [meals]
  );

  const getDayTotals = useCallback(
    (dateKey: string) => sumMealTotals(meals.filter((m) => m.dateKey === dateKey)),
    [meals]
  );

  const getDayWater = useCallback(
    (dateKey: string) => hydrationMap[dateKey]?.waterMl ?? 0,
    [hydrationMap]
  );

  const value = useMemo<NutritionContextValue>(
    () => ({
      hydrated,
      profile,
      meals,
      hydrationMap,
      selectedDateKey,
      setSelectedDateKey,
      theme,
      toggleTheme,
      liveAiConfigured,
      aiModelName,
      requiresAccessCode,
      updateProfile,
      addMeal,
      deleteMeal,
      relogMeal,
      addWater,
      setWater,
      loadSampleData,
      clearAllData,
      getDayTotals,
      getDayMeals,
      getDayWater,
    }),
    [
      hydrated,
      profile,
      meals,
      hydrationMap,
      selectedDateKey,
      theme,
      toggleTheme,
      liveAiConfigured,
      aiModelName,
      requiresAccessCode,
      updateProfile,
      addMeal,
      deleteMeal,
      relogMeal,
      addWater,
      setWater,
      loadSampleData,
      clearAllData,
      getDayTotals,
      getDayMeals,
      getDayWater,
    ]
  );

  return (
    <NutritionContext.Provider value={value}>
      {children}
    </NutritionContext.Provider>
  );
}

export function useNutrition() {
  const ctx = useContext(NutritionContext);
  if (!ctx) {
    throw new Error("useNutrition must be used inside NutritionProvider");
  }
  return ctx;
}
