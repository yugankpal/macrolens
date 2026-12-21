import { z } from "zod";

export type FitnessGoal = "bulk" | "cut" | "endurance" | "maintain";
export type ActivityLevel =
  | "sedentary"
  | "light"
  | "moderate"
  | "very_active"
  | "athlete";
export type BiologicalSex = "male" | "female";
export type UnitSystem = "metric" | "imperial";
export type MealType =
  | "breakfast"
  | "lunch"
  | "dinner"
  | "pre_workout"
  | "post_workout"
  | "snack";
export type ConfidenceLevel = "high" | "medium" | "low";
export type MealSource = "ai" | "demo" | "manual" | "relog";

export interface Micronutrients {
  fiberG: number;
  sugarG: number;
  sodiumMg: number;
  potassiumMg: number;
  ironMg: number;
  calciumMg: number;
  vitaminDMcg: number;
}

export interface NutritionTotals {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  micronutrients: Micronutrients;
}

export interface DailyTargets {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  waterMl: number;
  sodiumMg: number;
}

export interface UserProfile {
  name: string;
  unitSystem: UnitSystem;
  age: number;
  sex: BiologicalSex;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  fitnessGoal: FitnessGoal;
  dailyTargets: DailyTargets;
  customTargets: boolean;
  onboarded: boolean;
}

export interface MealItem {
  id: string;
  name: string;
  portionLabel: string;
  baseGrams: number;
  multiplier: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  sugarG: number;
  sodiumMg: number;
  potassiumMg: number;
  ironMg: number;
  calciumMg: number;
  vitaminDMcg: number;
  confidence: ConfidenceLevel;
}

export interface MealLog {
  id: string;
  createdAt: string;
  dateKey: string; // YYYY-MM-DD in local time
  mealType: MealType;
  title: string;
  imageId?: string; // IndexedDB key
  notes?: string;
  items: MealItem[];
  totals: NutritionTotals;
  qualityScore: number; // 1-10
  fitnessNote: string;
  source: MealSource;
}

export interface DailyHydration {
  dateKey: string;
  waterMl: number;
  updatedAt: string;
}

export interface PendingMealDraft {
  id: string;
  imageDataUrl?: string;
  imageMimeType?: string;
  notes: string;
  mealType: MealType;
  dateKey: string;
  title: string;
  items: MealItem[];
  qualityScore: number;
  fitnessNote: string;
  source: MealSource;
  modelUsed?: string;
  warning?: string;
}

export const confidenceSchema = z.enum(["high", "medium", "low"]);

export const analyzedItemSchema = z.object({
  name: z.string().min(1),
  portionLabel: z.string().min(1),
  estimatedGrams: z.number().nonnegative(),
  calories: z.number().nonnegative(),
  proteinG: z.number().nonnegative(),
  carbsG: z.number().nonnegative(),
  fatG: z.number().nonnegative(),
  fiberG: z.number().nonnegative().default(0),
  sugarG: z.number().nonnegative().default(0),
  sodiumMg: z.number().nonnegative().default(0),
  potassiumMg: z.number().nonnegative().default(0),
  ironMg: z.number().nonnegative().default(0),
  calciumMg: z.number().nonnegative().default(0),
  vitaminDMcg: z.number().nonnegative().default(0),
  confidence: confidenceSchema.default("medium"),
});

export const analyzeMealResultSchema = z.object({
  title: z.string().min(1),
  detectedCuisine: z.string().optional().default("Global"),
  items: z.array(analyzedItemSchema).min(1),
  qualityScore: z.number().min(1).max(10).default(7),
  fitnessNote: z.string().min(1),
  suggestedMealType: z
    .enum(["breakfast", "lunch", "dinner", "pre_workout", "post_workout", "snack"])
    .optional(),
});

export type AnalyzeMealResult = z.infer<typeof analyzeMealResultSchema>;

export interface AnalyzeMealApiResponse {
  mode: "ai" | "demo";
  model: string;
  result: AnalyzeMealResult;
  warning?: string;
}
