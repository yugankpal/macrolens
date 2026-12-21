"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Flame,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { useNutrition } from "@/components/NutritionProvider";
import { CalorieRing, MacroBar } from "@/components/MacroRing";
import { MealThumbnail } from "@/components/MealThumbnail";
import {
  calculateStreak,
  FITNESS_GOALS,
  formatShortDate,
  generateCoachingInsight,
  getLocalDateKey,
  MEAL_TYPE_META,
  shiftDateKey,
} from "@/lib/goals";

export default function TodayDashboardPage() {
  const {
    hydrated,
    profile,
    meals,
    selectedDateKey,
    setSelectedDateKey,
    getDayMeals,
    getDayTotals,
    getDayWater,
    addWater,
    deleteMeal,
    relogMeal,
    loadSampleData,
  } = useNutrition();

  const [expandedMealId, setExpandedMealId] = useState<string | null>(null);

  const todayKey = getLocalDateKey();
  const dayMeals = useMemo(
    () => getDayMeals(selectedDateKey),
    [getDayMeals, selectedDateKey]
  );
  const totals = useMemo(
    () => getDayTotals(selectedDateKey),
    [getDayTotals, selectedDateKey]
  );
  const waterMl = getDayWater(selectedDateKey);
  const streak = useMemo(() => calculateStreak(meals), [meals]);

  const insight = useMemo(
    () =>
      generateCoachingInsight(
        totals,
        profile.dailyTargets,
        profile.fitnessGoal,
        waterMl,
        dayMeals.length
      ),
    [totals, profile.dailyTargets, profile.fitnessGoal, waterMl, dayMeals.length]
  );

  const waterPct = Math.min(
    100,
    Math.round((waterMl / Math.max(1, profile.dailyTargets.waterMl)) * 100)
  );
  const goalMeta = FITNESS_GOALS[profile.fitnessGoal];

  if (!hydrated) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-10 w-48 rounded-xl bg-[var(--bg-soft)]" />
        <div className="h-64 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)]" />
        <div className="h-40 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header & Date Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span
              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${goalMeta.badgeColor}`}
            >
              {goalMeta.shortLabel}
            </span>
            {streak > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border border-orange-500/30 bg-orange-500/15 text-orange-400">
                <Flame className="w-3 h-3" />
                {streak}d streak
              </span>
            )}
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
            {formatShortDate(selectedDateKey)}
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Track calories, protein &amp; recovery nutrients with one snap.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-1">
            <button
              type="button"
              onClick={() => setSelectedDateKey(shiftDateKey(selectedDateKey, -1))}
              aria-label="Previous day"
              className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--bg-soft)] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedDateKey(todayKey)}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg hover:bg-[var(--bg-soft)] transition-colors"
            >
              {selectedDateKey === todayKey ? "Today" : selectedDateKey}
            </button>
            <button
              type="button"
              onClick={() => setSelectedDateKey(shiftDateKey(selectedDateKey, 1))}
              disabled={selectedDateKey >= todayKey}
              aria-label="Next day"
              className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--bg-soft)] disabled:opacity-35 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <Link
            href="/scan"
            className="hidden sm:inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-strong)] text-[var(--accent-ink)] font-semibold px-4 py-2.5 text-sm transition-colors"
          >
            <Camera className="w-4 h-4" strokeWidth={2.5} />
            <span>Log Meal</span>
          </Link>
        </div>
      </div>

      {/* Main Energy & Macro Card */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 md:p-6">
        <div className="flex flex-col lg:flex-row items-center gap-6 lg:gap-8">
          <div className="flex flex-col items-center shrink-0">
            <CalorieRing
              consumed={totals.calories}
              target={profile.dailyTargets.calories}
            />
            <div className="flex items-center gap-4 mt-3 text-xs text-[var(--text-muted)]">
              <span>
                Eaten:{" "}
                <strong className="text-[var(--text)] tabular-nums">
                  {totals.calories.toLocaleString()}
                </strong>
              </span>
              <span>
                Meals:{" "}
                <strong className="text-[var(--text)] tabular-nums">
                  {dayMeals.length}
                </strong>
              </span>
            </div>
          </div>

          <div className="w-full flex-1 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <MacroBar
                label="Protein"
                value={totals.proteinG}
                target={profile.dailyTargets.proteinG}
                color="var(--protein)"
                highlight
              />
              <MacroBar
                label="Carbs"
                value={totals.carbsG}
                target={profile.dailyTargets.carbsG}
                color="var(--carbs)"
              />
              <MacroBar
                label="Fat"
                value={totals.fatG}
                target={profile.dailyTargets.fatG}
                color="var(--fat)"
              />
            </div>

            {/* Key Fitness Micronutrients Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1">
              <MiniNutrient
                label="Fiber"
                value={`${totals.micronutrients.fiberG}g`}
                sub={`/ ${profile.dailyTargets.fiberG}g`}
              />
              <MiniNutrient
                label="Sodium"
                value={`${totals.micronutrients.sodiumMg}mg`}
                sub={`/ ${profile.dailyTargets.sodiumMg}mg`}
              />
              <MiniNutrient
                label="Potassium"
                value={`${totals.micronutrients.potassiumMg}mg`}
                sub="electrolyte"
              />
              <MiniNutrient
                label="Iron"
                value={`${totals.micronutrients.ironMg}mg`}
                sub="oxygen"
              />
              <MiniNutrient
                label="Calcium"
                value={`${totals.micronutrients.calciumMg}mg`}
                sub="bone"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Coaching Insight + Hydration Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div
          className={`lg:col-span-2 rounded-2xl border p-5 flex items-start gap-4 ${
            insight.tone === "alert"
              ? "border-rose-500/35 bg-rose-500/10"
              : insight.tone === "good"
              ? "border-lime-500/30 bg-lime-500/10"
              : "border-[var(--border)] bg-[var(--bg-elevated)]"
          }`}
        >
          <div className="w-10 h-10 rounded-xl bg-[var(--bg-soft)] border border-[var(--border)] flex items-center justify-center shrink-0 text-[var(--accent)]">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Smart Athlete Insight
            </div>
            <h2 className="font-bold text-base leading-snug">{insight.title}</h2>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              {insight.message}
            </p>
          </div>
        </div>

        {/* Hydration Quick Log */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Droplets className="w-4 h-4 text-cyan-400" />
              <span className="text-sm font-semibold">Hydration</span>
            </div>
            <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
              {waterPct}%
            </span>
          </div>

          <div>
            <div className="text-2xl font-bold tabular-nums">
              {(waterMl / 1000).toFixed(2)}
              <span className="text-sm font-medium text-[var(--text-muted)] ml-1">
                / {(profile.dailyTargets.waterMl / 1000).toFixed(1)} L
              </span>
            </div>
            <div className="h-2 rounded-full bg-[var(--bg-soft)] overflow-hidden mt-2">
              <div
                className="h-full rounded-full bg-cyan-400 transition-all duration-300"
                style={{ width: `${waterPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => addWater(selectedDateKey, 250)}
              className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] hover:border-cyan-400/50 py-1.5 text-xs font-semibold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              250ml
            </button>
            <button
              type="button"
              onClick={() => addWater(selectedDateKey, 500)}
              className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] hover:border-cyan-400/50 py-1.5 text-xs font-semibold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              500ml
            </button>
            {waterMl > 0 && (
              <button
                type="button"
                onClick={() => addWater(selectedDateKey, -250)}
                aria-label="Remove 250ml"
                className="px-2.5 py-1.5 rounded-xl border border-[var(--border)] text-xs text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
              >
                -
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Meal Timeline */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold tracking-tight">Logged Meals</h2>
          <Link
            href="/trends"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors"
          >
            <TrendingUp className="w-3.5 h-3.5" />
            View 7-day trends
          </Link>
        </div>

        {dayMeals.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg-elevated)] p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[var(--bg-soft)] flex items-center justify-center mx-auto text-[var(--accent)]">
              <Camera className="w-6 h-6" />
            </div>
            <div className="max-w-md mx-auto space-y-1">
              <h3 className="font-bold text-base">
                No meals logged for {formatShortDate(selectedDateKey)}
              </h3>
              <p className="text-sm text-[var(--text-muted)]">
                Open your camera or upload a photo of your plate to break down
                calories, protein, carbs, fats, and micronutrients in seconds.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/scan"
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-strong)] text-[var(--accent-ink)] font-semibold px-5 py-2.5 text-sm transition-colors"
              >
                <Camera className="w-4 h-4" strokeWidth={2.5} />
                Snap / Upload Meal
              </Link>
              {meals.length === 0 && (
                <button
                  type="button"
                  onClick={loadSampleData}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] hover:bg-[var(--border)] px-4 py-2.5 text-sm font-semibold transition-colors"
                >
                  Load Sample Athlete Logs
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {dayMeals.map((meal) => {
              const expanded = expandedMealId === meal.id;
              const timeStr = new Date(meal.createdAt).toLocaleTimeString("en-US", {
                hour: "numeric",
                minute: "2-digit",
              });

              return (
                <article
                  key={meal.id}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] overflow-hidden transition-colors"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedMealId(expanded ? null : meal.id)
                    }
                    className="w-full p-4 flex items-center gap-4 text-left hover:bg-[var(--bg-soft)]/35 transition-colors"
                  >
                    <MealThumbnail imageId={meal.imageId} alt={meal.title} />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-0.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[var(--bg-soft)] text-[var(--text-muted)]">
                          {MEAL_TYPE_META[meal.mealType].label}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {timeStr}
                        </span>
                        {meal.source === "demo" && (
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400">
                            Demo
                          </span>
                        )}
                      </div>
                      <h3 className="font-semibold text-sm sm:text-base truncate">
                        {meal.title}
                      </h3>
                      <div className="flex items-center gap-3 mt-1 text-xs text-[var(--text-muted)] tabular-nums">
                        <span className="text-sky-400 font-semibold">
                          P {Math.round(meal.totals.proteinG)}g
                        </span>
                        <span className="text-amber-400 font-medium">
                          C {Math.round(meal.totals.carbsG)}g
                        </span>
                        <span className="text-rose-400 font-medium">
                          F {Math.round(meal.totals.fatG)}g
                        </span>
                        <span className="hidden sm:inline">
                          Fiber {meal.totals.micronutrients.fiberG}g
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-lg font-bold tabular-nums leading-none">
                        {meal.totals.calories}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        kcal
                      </div>
                    </div>
                  </button>

                  {expanded && (
                    <div className="border-t border-[var(--border)] bg-[var(--bg-soft)]/30 p-4 space-y-3">
                      <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                        <strong className="text-[var(--text)]">
                          Quality {meal.qualityScore}/10:
                        </strong>{" "}
                        {meal.fitnessNote}
                      </p>

                      <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] overflow-hidden">
                        {meal.items.map((item) => (
                          <div
                            key={item.id}
                            className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-medium truncate">
                                {item.name}
                              </div>
                              <div className="text-[var(--text-muted)]">
                                {item.portionLabel} × {item.multiplier}
                              </div>
                            </div>
                            <div className="text-right shrink-0 tabular-nums">
                              <div className="font-semibold">
                                {Math.round(item.calories * item.multiplier)} kcal
                              </div>
                              <div className="text-[var(--text-muted)]">
                                P {(item.proteinG * item.multiplier).toFixed(1)}g · C{" "}
                                {(item.carbsG * item.multiplier).toFixed(1)}g · F{" "}
                                {(item.fatG * item.multiplier).toFixed(1)}g
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => relogMeal(meal)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-soft)] px-3 py-1.5 text-xs font-semibold transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Log Again Today
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteMeal(meal.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 px-3 py-1.5 text-xs font-semibold transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <p className="text-[11px] text-[var(--text-muted)] text-center pt-2">
        Nutrition values are AI-assisted estimates for fitness habit tracking,
        not medical advice. Always tweak hidden oils/ghee and portions for best
        accuracy.
      </p>
    </div>
  );
}

function MiniNutrient({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-soft)]/35 px-3 py-2">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
        {label}
      </div>
      <div className="text-sm font-bold tabular-nums mt-0.5">{value}</div>
      <div className="text-[10px] text-[var(--text-muted)] truncate">{sub}</div>
    </div>
  );
}
