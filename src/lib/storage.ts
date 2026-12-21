import type {
  DailyHydration,
  MealLog,
  PendingMealDraft,
  UserProfile,
} from "@/types/nutrition";
import {
  calculateTotals,
  DEFAULT_PROFILE,
  getLocalDateKey,
  shiftDateKey,
} from "@/lib/goals";
import { DEMO_MEAL_TEMPLATES } from "@/lib/demo-meals";

const PROFILE_KEY = "macrolens_profile_v1";
const MEALS_KEY = "macrolens_meals_v1";
const HYDRATION_KEY = "macrolens_hydration_v1";
const THEME_KEY = "macrolens_theme_v1";
const DRAFT_KEY = "macrolens_pending_draft_v1";

const IDB_NAME = "macrolens_media_db";
const IDB_STORE = "meal_images";
const IDB_VERSION = 1;

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function safeReadJson<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadProfile(): UserProfile {
  return safeReadJson<UserProfile>(PROFILE_KEY, DEFAULT_PROFILE);
}

export function saveProfile(profile: UserProfile): void {
  safeWriteJson(PROFILE_KEY, profile);
}

export function loadMeals(): MealLog[] {
  return safeReadJson<MealLog[]>(MEALS_KEY, []);
}

export function saveMeals(meals: MealLog[]): void {
  safeWriteJson(MEALS_KEY, meals);
}

export function loadHydrationMap(): Record<string, DailyHydration> {
  return safeReadJson<Record<string, DailyHydration>>(HYDRATION_KEY, {});
}

export function saveHydrationMap(map: Record<string, DailyHydration>): void {
  safeWriteJson(HYDRATION_KEY, map);
}

export function loadTheme(): "dark" | "light" {
  if (!isBrowser()) return "dark";
  const value = window.localStorage.getItem(THEME_KEY);
  return value === "light" ? "light" : "dark";
}

export function saveTheme(theme: "dark" | "light"): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(THEME_KEY, theme);
}

// Keep pending draft in sessionStorage (with memory fallback if huge)
let inMemoryDraft: PendingMealDraft | null = null;

export function savePendingDraft(draft: PendingMealDraft | null): void {
  inMemoryDraft = draft;
  if (!isBrowser()) return;
  try {
    if (!draft) {
      window.sessionStorage.removeItem(DRAFT_KEY);
      return;
    }
    window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Large image draft stays in memory if sessionStorage quota is exceeded
  }
}

export function loadPendingDraft(): PendingMealDraft | null {
  if (inMemoryDraft) return inMemoryDraft;
  if (!isBrowser()) return null;
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingMealDraft;
    inMemoryDraft = parsed;
    return parsed;
  } catch {
    return null;
  }
}

export function createSeedMeals(): MealLog[] {
  const today = getLocalDateKey();
  const yesterday = shiftDateKey(today, -1);
  const twoDaysAgo = shiftDateKey(today, -2);

  const toMeal = (
    templateIndex: number,
    dateKey: string,
    mealType: MealLog["mealType"],
    hour: number,
    suffix: string
  ): MealLog => {
    const tpl = DEMO_MEAL_TEMPLATES[templateIndex];
    const items = tpl.items.map((item, idx) => ({
      id: `seed-${suffix}-${idx}`,
      name: item.name,
      portionLabel: item.portionLabel,
      baseGrams: item.estimatedGrams,
      multiplier: 1,
      calories: item.calories,
      proteinG: item.proteinG,
      carbsG: item.carbsG,
      fatG: item.fatG,
      fiberG: item.fiberG,
      sugarG: item.sugarG,
      sodiumMg: item.sodiumMg,
      potassiumMg: item.potassiumMg,
      ironMg: item.ironMg,
      calciumMg: item.calciumMg,
      vitaminDMcg: item.vitaminDMcg,
      confidence: item.confidence,
    }));
    const [y, m, d] = dateKey.split("-").map(Number);
    const createdAt = new Date(y, m - 1, d, hour, 15).toISOString();

    return {
      id: `seed-meal-${suffix}`,
      createdAt,
      dateKey,
      mealType,
      title: tpl.title,
      notes: "Sample log — delete or replace with your own meal scans anytime.",
      items,
      totals: calculateTotals(items),
      qualityScore: tpl.qualityScore,
      fitnessNote: tpl.fitnessNote,
      source: "demo",
    };
  };

  return [
    toMeal(2, today, "breakfast", 8, "t1"),
    toMeal(0, today, "lunch", 13, "t2"),
    toMeal(4, yesterday, "breakfast", 8, "y1"),
    toMeal(1, yesterday, "post_workout", 17, "y2"),
    toMeal(3, yesterday, "dinner", 20, "y3"),
    toMeal(2, twoDaysAgo, "breakfast", 9, "d21"),
    toMeal(1, twoDaysAgo, "lunch", 14, "d22"),
    toMeal(0, twoDaysAgo, "dinner", 20, "d23"),
  ];
}

// ---------- IndexedDB image blob persistence ----------

function openImageDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isBrowser() || !("indexedDB" in window)) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = window.indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Failed to open IndexedDB"));
  });
}

export async function saveMealImageBlob(id: string, blob: Blob): Promise<void> {
  const db = await openImageDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readwrite");
    tx.objectStore(IDB_STORE).put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Failed to store image"));
  });
  db.close();
}

export async function getMealImageBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openImageDb();
    const blob = await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).get(id);
      req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
      req.onerror = () => reject(req.error ?? new Error("Failed to read image"));
    });
    db.close();
    return blob;
  } catch {
    return null;
  }
}

export async function deleteMealImageBlob(id: string): Promise<void> {
  try {
    const db = await openImageDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Failed to delete image"));
    });
    db.close();
  } catch {
    // ignore cleanup failures
  }
}

export async function clearAllLocalData(): Promise<void> {
  if (!isBrowser()) return;
  window.localStorage.removeItem(MEALS_KEY);
  window.localStorage.removeItem(HYDRATION_KEY);
  window.localStorage.removeItem(DRAFT_KEY);
  try {
    const db = await openImageDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}
