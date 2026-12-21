import type {
  ActivityLevel,
  DailyTargets,
  FitnessGoal,
  MealItem,
  MealLog,
  MealType,
  NutritionTotals,
  UserProfile,
} from "@/types/nutrition";

export const FITNESS_GOALS: Record<
  FitnessGoal,
  {
    label: string;
    shortLabel: string;
    description: string;
    calorieDelta: number;
    proteinPerKg: number;
    fatRatio: number;
    badgeColor: string;
  }
> = {
  bulk: {
    label: "Muscle Gain / Bulk",
    shortLabel: "Muscle Gain",
    description: "Lean surplus with high protein to support hypertrophy and recovery.",
    calorieDelta: 300,
    proteinPerKg: 2.0,
    fatRatio: 0.25,
    badgeColor: "text-lime-400 bg-lime-500/15 border-lime-500/30",
  },
  cut: {
    label: "Fat Loss / Cut",
    shortLabel: "Fat Loss",
    description: "Sustainable deficit with extra protein to preserve lean muscle.",
    calorieDelta: -450,
    proteinPerKg: 2.2,
    fatRatio: 0.25,
    badgeColor: "text-sky-400 bg-sky-500/15 border-sky-500/30",
  },
  endurance: {
    label: "Running / Endurance",
    shortLabel: "Endurance",
    description: "Higher carb fueling for runs, glycogen recovery, and electrolyte balance.",
    calorieDelta: 150,
    proteinPerKg: 1.6,
    fatRatio: 0.22,
    badgeColor: "text-amber-400 bg-amber-500/15 border-amber-500/30",
  },
  maintain: {
    label: "Maintain / General Fitness",
    shortLabel: "Maintain",
    description: "Balanced macros to stay energized, strong, and consistent daily.",
    calorieDelta: 0,
    proteinPerKg: 1.8,
    fatRatio: 0.27,
    badgeColor: "text-emerald-400 bg-emerald-500/15 border-emerald-500/30",
  },
};

export const ACTIVITY_LEVELS: Record<
  ActivityLevel,
  { label: string; description: string; factor: number }
> = {
  sedentary: {
    label: "Sedentary",
    description: "Desk job, minimal exercise",
    factor: 1.2,
  },
  light: {
    label: "Lightly Active",
    description: "1–3 workouts/runs per week",
    factor: 1.375,
  },
  moderate: {
    label: "Moderately Active",
    description: "3–5 workouts/runs per week",
    factor: 1.55,
  },
  very_active: {
    label: "Very Active",
    description: "6–7 intense sessions per week",
    factor: 1.725,
  },
  athlete: {
    label: "Athlete / High Volume",
    description: "Double sessions or heavy endurance training",
    factor: 1.9,
  },
};

export const MEAL_TYPE_META: Record<MealType, { label: string; shortLabel: string }> = {
  breakfast: { label: "Breakfast", shortLabel: "Breakfast" },
  lunch: { label: "Lunch", shortLabel: "Lunch" },
  dinner: { label: "Dinner", shortLabel: "Dinner" },
  pre_workout: { label: "Pre-Workout", shortLabel: "Pre-WO" },
  post_workout: { label: "Post-Workout", shortLabel: "Post-WO" },
  snack: { label: "Snack", shortLabel: "Snack" },
};

export function calculateDailyTargets(
  profile: Pick<
    UserProfile,
    "age" | "sex" | "heightCm" | "weightKg" | "activityLevel" | "fitnessGoal"
  >
): DailyTargets {
  const baseBmr =
    10 * profile.weightKg +
    6.25 * profile.heightCm -
    5 * profile.age +
    (profile.sex === "male" ? 5 : -161);

  const tdee = baseBmr * ACTIVITY_LEVELS[profile.activityLevel].factor;
  const goal = FITNESS_GOALS[profile.fitnessGoal];
  const calories = Math.max(1200, Math.round((tdee + goal.calorieDelta) / 10) * 10);

  const proteinG = Math.round(profile.weightKg * goal.proteinPerKg);
  const fatG = Math.round((calories * goal.fatRatio) / 9);
  const remainingForCarbs = Math.max(0, calories - proteinG * 4 - fatG * 9);
  const carbsG = Math.round(remainingForCarbs / 4);

  const fiberG = Math.max(25, Math.round((calories / 1000) * 14));
  const waterBase = Math.round((profile.weightKg * 38) / 50) * 50;
  const waterMl =
    profile.fitnessGoal === "endurance" ||
    profile.activityLevel === "very_active" ||
    profile.activityLevel === "athlete"
      ? Math.max(3000, waterBase + 500)
      : Math.max(2500, waterBase);

  const sodiumMg = profile.fitnessGoal === "endurance" ? 2800 : 2300;

  return { calories, proteinG, carbsG, fatG, fiberG, waterMl, sodiumMg };
}

export const DEFAULT_PROFILE: UserProfile = {
  name: "Athlete",
  unitSystem: "metric",
  age: 26,
  sex: "male",
  heightCm: 176,
  weightKg: 74,
  activityLevel: "moderate",
  fitnessGoal: "bulk",
  customTargets: false,
  onboarded: true,
  dailyTargets: {
    calories: 2950,
    proteinG: 148,
    carbsG: 405,
    fatG: 82,
    fiberG: 41,
    waterMl: 2800,
    sodiumMg: 2300,
  },
};

// Recompute exact default targets using formula
DEFAULT_PROFILE.dailyTargets = calculateDailyTargets(DEFAULT_PROFILE);

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function scaleItemValue(baseValue: number, multiplier: number): number {
  return Math.max(0, baseValue * multiplier);
}

export function calculateTotals(items: MealItem[]): NutritionTotals {
  let calories = 0;
  let proteinG = 0;
  let carbsG = 0;
  let fatG = 0;
  let fiberG = 0;
  let sugarG = 0;
  let sodiumMg = 0;
  let potassiumMg = 0;
  let ironMg = 0;
  let calciumMg = 0;
  let vitaminDMcg = 0;

  for (const item of items) {
    const m = item.multiplier;
    calories += item.calories * m;
    proteinG += item.proteinG * m;
    carbsG += item.carbsG * m;
    fatG += item.fatG * m;
    fiberG += item.fiberG * m;
    sugarG += item.sugarG * m;
    sodiumMg += item.sodiumMg * m;
    potassiumMg += item.potassiumMg * m;
    ironMg += item.ironMg * m;
    calciumMg += item.calciumMg * m;
    vitaminDMcg += item.vitaminDMcg * m;
  }

  return {
    calories: Math.round(calories),
    proteinG: round1(proteinG),
    carbsG: round1(carbsG),
    fatG: round1(fatG),
    micronutrients: {
      fiberG: round1(fiberG),
      sugarG: round1(sugarG),
      sodiumMg: Math.round(sodiumMg),
      potassiumMg: Math.round(potassiumMg),
      ironMg: round1(ironMg),
      calciumMg: Math.round(calciumMg),
      vitaminDMcg: round1(vitaminDMcg),
    },
  };
}

export function sumMealTotals(meals: MealLog[]): NutritionTotals {
  const acc: NutritionTotals = {
    calories: 0,
    proteinG: 0,
    carbsG: 0,
    fatG: 0,
    micronutrients: {
      fiberG: 0,
      sugarG: 0,
      sodiumMg: 0,
      potassiumMg: 0,
      ironMg: 0,
      calciumMg: 0,
      vitaminDMcg: 0,
    },
  };

  for (const meal of meals) {
    acc.calories += meal.totals.calories;
    acc.proteinG += meal.totals.proteinG;
    acc.carbsG += meal.totals.carbsG;
    acc.fatG += meal.totals.fatG;
    acc.micronutrients.fiberG += meal.totals.micronutrients.fiberG;
    acc.micronutrients.sugarG += meal.totals.micronutrients.sugarG;
    acc.micronutrients.sodiumMg += meal.totals.micronutrients.sodiumMg;
    acc.micronutrients.potassiumMg += meal.totals.micronutrients.potassiumMg;
    acc.micronutrients.ironMg += meal.totals.micronutrients.ironMg;
    acc.micronutrients.calciumMg += meal.totals.micronutrients.calciumMg;
    acc.micronutrients.vitaminDMcg += meal.totals.micronutrients.vitaminDMcg;
  }

  return {
    calories: Math.round(acc.calories),
    proteinG: round1(acc.proteinG),
    carbsG: round1(acc.carbsG),
    fatG: round1(acc.fatG),
    micronutrients: {
      fiberG: round1(acc.micronutrients.fiberG),
      sugarG: round1(acc.micronutrients.sugarG),
      sodiumMg: Math.round(acc.micronutrients.sodiumMg),
      potassiumMg: Math.round(acc.micronutrients.potassiumMg),
      ironMg: round1(acc.micronutrients.ironMg),
      calciumMg: Math.round(acc.micronutrients.calciumMg),
      vitaminDMcg: round1(acc.micronutrients.vitaminDMcg),
    },
  };
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return getLocalDateKey(dt);
}

export function formatShortDate(dateKey: string): string {
  const today = getLocalDateKey();
  if (dateKey === today) return "Today";
  if (dateKey === shiftDateKey(today, -1)) return "Yesterday";
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function formatWeekdayShort(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString("en-US", { weekday: "short" });
}

export function getSuggestedMealType(): MealType {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 11) return "breakfast";
  if (hour >= 11 && hour < 15) return "lunch";
  if (hour >= 15 && hour < 18) return "post_workout";
  if (hour >= 18 && hour < 22) return "dinner";
  return "snack";
}

export function calculateStreak(meals: MealLog[]): number {
  const loggedDates = new Set(meals.map((m) => m.dateKey));
  if (loggedDates.size === 0) return 0;

  let cursor = getLocalDateKey();
  if (!loggedDates.has(cursor)) {
    cursor = shiftDateKey(cursor, -1);
    if (!loggedDates.has(cursor)) return 0;
  }

  let streak = 0;
  while (loggedDates.has(cursor)) {
    streak += 1;
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}

export function generateCoachingInsight(
  totals: NutritionTotals,
  targets: DailyTargets,
  goal: FitnessGoal,
  waterMl: number,
  mealCount: number
): { title: string; message: string; tone: "good" | "focus" | "alert" } {
  if (mealCount === 0) {
    return {
      title: "Ready to fuel today",
      message:
        goal === "endurance"
          ? "Start with slow-digesting carbs + electrolytes so your glycogen stores stay topped off."
          : "Snap your first meal to unlock live macro tracking and protein pacing.",
      tone: "focus",
    };
  }

  const proteinLeft = Math.round(targets.proteinG - totals.proteinG);
  const calLeft = Math.round(targets.calories - totals.calories);
  const carbsLeft = Math.round(targets.carbsG - totals.carbsG);
  const fiberLeft = Math.round(targets.fiberG - totals.micronutrients.fiberG);

  if (totals.calories > targets.calories * 1.1) {
    return {
      title: "Above daily calorie target",
      message: `You are ${Math.abs(calLeft)} kcal over target. Keep any remaining snacks lean and protein-focused (e.g., egg whites, dahi, or whey).`,
      tone: "alert",
    };
  }

  if (proteinLeft > 40 && calLeft > 250) {
    return {
      title: `${proteinLeft}g protein still to hit`,
      message:
        goal === "cut"
          ? "High protein protects muscle while cutting. Try grilled chicken, paneer bhurji, Greek yogurt/hung curd, or a scoop of whey."
          : "Split the rest across 1–2 meals to maximize muscle protein synthesis (e.g., 4 eggs, chicken tikka, or dal + paneer).",
      tone: "focus",
    };
  }

  if (goal === "endurance" && carbsLeft > 90) {
    return {
      title: `${carbsLeft}g carbs left for endurance`,
      message:
        "Running performance thrives on topped-off glycogen. Pair rice, oats, roti, or banana with a pinch of salt.",
      tone: "focus",
    };
  }

  if (waterMl < targets.waterMl * 0.45) {
    return {
      title: "Hydration check",
      message: `You're at ${(waterMl / 1000).toFixed(1)}L of ${(targets.waterMl / 1000).toFixed(1)}L. Drink 500ml water now to keep recovery sharp.`,
      tone: "focus",
    };
  }

  if (fiberLeft > 15) {
    return {
      title: "Add a fiber boost",
      message: `You have ${fiberLeft}g fiber left today. Throw in sabzi, salad, chia seeds, oats, or a piece of fruit at your next meal.`,
      tone: "focus",
    };
  }

  if (proteinLeft <= 10 && Math.abs(calLeft) <= 250) {
    return {
      title: "Macros dialed in",
      message: `Strong day — protein and energy balance are right on target for ${FITNESS_GOALS[goal].shortLabel.toLowerCase()}.`,
      tone: "good",
    };
  }

  return {
    title: `${Math.max(0, calLeft)} kcal remaining today`,
    message: `Protein: ${Math.max(0, proteinLeft)}g left · Carbs: ${Math.max(0, carbsLeft)}g left. Keep logging oils, ghee, and snacks for true accuracy.`,
    tone: "good",
  };
}

export function kgToLbs(kg: number): number {
  return round1(kg * 2.20462);
}

export function lbsToKg(lbs: number): number {
  return round1(lbs / 2.20462);
}

export function cmToInches(cm: number): number {
  return round1(cm / 2.54);
}
