"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, RotateCcw, Search, Trash2 } from "lucide-react";
import { useNutrition } from "@/components/NutritionProvider";
import { MealThumbnail } from "@/components/MealThumbnail";
import { getLocalDateKey, MEAL_TYPE_META } from "@/lib/goals";
import type { MealType } from "@/types/nutrition";

export default function MealsHistoryPage() {
  const router = useRouter();
  const { hydrated, meals, relogMeal, deleteMeal, setSelectedDateKey } =
    useNutrition();
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<MealType | "all">("all");
  const [toast, setToast] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return meals.filter((m) => {
      if (typeFilter !== "all" && m.mealType !== typeFilter) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.items.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [meals, query, typeFilter]);

  const handleRelog = (mealId: string) => {
    const meal = meals.find((m) => m.id === mealId);
    if (!meal) return;
    const today = getLocalDateKey();
    relogMeal(meal, meal.mealType, today);
    setSelectedDateKey(today);
    setToast(`Added "${meal.title}" to Today.`);
    setTimeout(() => setToast(null), 2600);
  };

  if (!hydrated) {
    return (
      <div className="h-64 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] animate-pulse" />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
            Meal History &amp; Quick Re-Log
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Repeat staples like oats, whey shakes, or chicken bowls in one tap.
          </p>
        </div>

        <Link
          href="/scan"
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold px-4 py-2.5 text-sm self-start"
        >
          <Camera className="w-4 h-4" />
          New Scan
        </Link>
      </div>

      {toast && (
        <div className="rounded-xl border border-lime-500/40 bg-lime-500/15 px-4 py-2.5 text-xs font-semibold text-[var(--accent)] flex items-center justify-between">
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => router.push("/")}
            className="underline"
          >
            View Today
          </button>
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search paneer, chicken, oats, dal..."
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as MealType | "all")}
          className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm font-medium focus:outline-none"
        >
          <option value="all">All Meal Types</option>
          {(Object.keys(MEAL_TYPE_META) as MealType[]).map((mt) => (
            <option key={mt} value={mt}>
              {MEAL_TYPE_META[mt].label}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg-elevated)] p-10 text-center space-y-2">
          <p className="font-semibold">No matching meals found</p>
          <p className="text-xs text-[var(--text-muted)]">
            Try clearing your search filter or scan a new meal.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((meal) => (
            <article
              key={meal.id}
              className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 flex gap-3.5"
            >
              <MealThumbnail
                imageId={meal.imageId}
                alt={meal.title}
                className="w-16 h-16 rounded-xl"
              />

              <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] uppercase tracking-wider font-semibold text-[var(--text-muted)]">
                      {MEAL_TYPE_META[meal.mealType].label} · {meal.dateKey}
                    </span>
                    <span className="text-xs font-bold tabular-nums">
                      {meal.totals.calories} kcal
                    </span>
                  </div>
                  <h2 className="font-semibold text-sm truncate mt-0.5">
                    {meal.title}
                  </h2>
                  <div className="flex items-center gap-2.5 text-[11px] tabular-nums text-[var(--text-muted)] mt-0.5">
                    <span className="text-sky-400 font-semibold">
                      P {Math.round(meal.totals.proteinG)}g
                    </span>
                    <span className="text-amber-400">
                      C {Math.round(meal.totals.carbsG)}g
                    </span>
                    <span className="text-rose-400">
                      F {Math.round(meal.totals.fatG)}g
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleRelog(meal.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-soft)] hover:bg-[var(--accent)] hover:text-[var(--accent-ink)] px-2.5 py-1.5 text-[11px] font-semibold transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Log Again Today
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteMeal(meal.id)}
                    aria-label="Delete meal"
                    className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
