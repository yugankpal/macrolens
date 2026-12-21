"use client";

import { useEffect, useState } from "react";
import { Check, Database, RotateCcw, Trash2 } from "lucide-react";
import { useNutrition } from "@/components/NutritionProvider";
import {
  ACTIVITY_LEVELS,
  calculateDailyTargets,
  FITNESS_GOALS,
  kgToLbs,
  lbsToKg,
} from "@/lib/goals";
import type {
  ActivityLevel,
  BiologicalSex,
  FitnessGoal,
  UserProfile,
} from "@/types/nutrition";

export default function GoalsPage() {
  const {
    hydrated,
    profile,
    updateProfile,
    loadSampleData,
    clearAllData,
    liveAiConfigured,
    aiModelName,
  } = useNutrition();

  const [form, setForm] = useState<UserProfile>(profile);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  const recalc = (next: UserProfile): UserProfile => {
    if (next.customTargets) return next;
    return {
      ...next,
      dailyTargets: calculateDailyTargets(next),
    };
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile(form);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2500);
  };

  const handleResetCalculated = () => {
    const updated = {
      ...form,
      customTargets: false,
      dailyTargets: calculateDailyTargets(form),
    };
    setForm(updated);
    updateProfile(updated);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2500);
  };

  if (!hydrated) {
    return (
      <div className="h-64 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] animate-pulse" />
    );
  }

  return (
    <form onSubmit={handleSave} className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
            Athlete Profile &amp; Targets
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Automatically calculated using Mifflin-St Jeor TDEE + sport-specific
            macro splits.
          </p>
        </div>

        {savedBanner && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-lime-400 bg-lime-500/15 border border-lime-500/30 px-3 py-1.5 rounded-full self-start">
            <Check className="w-3.5 h-3.5" />
            Targets saved
          </span>
        )}
      </div>

      {/* Fitness Goal Presets */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-3">
        <h2 className="text-sm font-bold">Training Goal Preset</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(Object.keys(FITNESS_GOALS) as FitnessGoal[]).map((goalKey) => {
            const meta = FITNESS_GOALS[goalKey];
            const active = form.fitnessGoal === goalKey;
            return (
              <button
                key={goalKey}
                type="button"
                onClick={() =>
                  setForm((prev) =>
                    recalc({ ...prev, fitnessGoal: goalKey, customTargets: false })
                  )
                }
                className={`text-left rounded-xl border p-3.5 transition-colors ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent)]/10"
                    : "border-[var(--border)] bg-[var(--bg-soft)]/50 hover:border-[var(--text-muted)]/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm">{meta.label}</span>
                  <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                    {meta.proteinPerKg}g/kg P
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                  {meta.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Body Stats */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold">Body Stats &amp; Activity</h2>
          <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg-soft)] p-0.5 text-xs font-semibold">
            {(["metric", "imperial"] as const).map((unit) => (
              <button
                key={unit}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, unitSystem: unit }))}
                className={`px-2.5 py-1 rounded-md capitalize ${
                  form.unitSystem === unit
                    ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                    : "text-[var(--text-muted)]"
                }`}
              >
                {unit}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Field label="Age">
            <input
              type="number"
              min={13}
              max={100}
              value={form.age}
              onChange={(e) =>
                setForm((prev) =>
                  recalc({ ...prev, age: Number(e.target.value) || 25 })
                )
              }
              className={INPUT_CLASS}
            />
          </Field>

          <Field label="Sex">
            <select
              value={form.sex}
              onChange={(e) =>
                setForm((prev) =>
                  recalc({ ...prev, sex: e.target.value as BiologicalSex })
                )
              }
              className={INPUT_CLASS}
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </Field>

          <Field label="Height (cm)">
            <input
              type="number"
              min={120}
              max={230}
              value={form.heightCm}
              onChange={(e) =>
                setForm((prev) =>
                  recalc({ ...prev, heightCm: Number(e.target.value) || 170 })
                )
              }
              className={INPUT_CLASS}
            />
          </Field>

          <Field
            label={`Weight (${form.unitSystem === "metric" ? "kg" : "lbs"})`}
          >
            <input
              type="number"
              step="0.5"
              min={30}
              max={300}
              value={
                form.unitSystem === "metric"
                  ? form.weightKg
                  : kgToLbs(form.weightKg)
              }
              onChange={(e) => {
                const raw = Number(e.target.value) || 70;
                const kg =
                  form.unitSystem === "metric" ? raw : lbsToKg(raw);
                setForm((prev) => recalc({ ...prev, weightKg: kg }));
              }}
              className={INPUT_CLASS}
            />
          </Field>
        </div>

        <Field label="Weekly Training Volume">
          <select
            value={form.activityLevel}
            onChange={(e) =>
              setForm((prev) =>
                recalc({
                  ...prev,
                  activityLevel: e.target.value as ActivityLevel,
                })
              )
            }
            className={INPUT_CLASS}
          >
            {(Object.keys(ACTIVITY_LEVELS) as ActivityLevel[]).map((key) => (
              <option key={key} value={key}>
                {ACTIVITY_LEVELS[key].label} — {ACTIVITY_LEVELS[key].description}
              </option>
            ))}
          </select>
        </Field>
      </section>

      {/* Daily Macro Targets (Manual override supported) */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="text-sm font-bold">Daily Nutrition Targets</h2>
            <p className="text-xs text-[var(--text-muted)]">
              {form.customTargets
                ? "Using custom manual targets."
                : "Auto-calculated from your stats and training goal."}
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetCalculated}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--accent)]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Recalculate Auto
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <Field label="Calories (kcal)">
            <input
              type="number"
              value={form.dailyTargets.calories}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  customTargets: true,
                  dailyTargets: {
                    ...prev.dailyTargets,
                    calories: Number(e.target.value) || 0,
                  },
                }))
              }
              className={INPUT_CLASS}
            />
          </Field>
          <Field label="Protein (g)">
            <input
              type="number"
              value={form.dailyTargets.proteinG}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  customTargets: true,
                  dailyTargets: {
                    ...prev.dailyTargets,
                    proteinG: Number(e.target.value) || 0,
                  },
                }))
              }
              className={INPUT_CLASS}
            />
          </Field>
          <Field label="Carbs (g)">
            <input
              type="number"
              value={form.dailyTargets.carbsG}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  customTargets: true,
                  dailyTargets: {
                    ...prev.dailyTargets,
                    carbsG: Number(e.target.value) || 0,
                  },
                }))
              }
              className={INPUT_CLASS}
            />
          </Field>
          <Field label="Fat (g)">
            <input
              type="number"
              value={form.dailyTargets.fatG}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  customTargets: true,
                  dailyTargets: {
                    ...prev.dailyTargets,
                    fatG: Number(e.target.value) || 0,
                  },
                }))
              }
              className={INPUT_CLASS}
            />
          </Field>
          <Field label="Fiber (g)">
            <input
              type="number"
              value={form.dailyTargets.fiberG}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  customTargets: true,
                  dailyTargets: {
                    ...prev.dailyTargets,
                    fiberG: Number(e.target.value) || 0,
                  },
                }))
              }
              className={INPUT_CLASS}
            />
          </Field>
          <Field label="Water (ml)">
            <input
              type="number"
              step="100"
              value={form.dailyTargets.waterMl}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  customTargets: true,
                  dailyTargets: {
                    ...prev.dailyTargets,
                    waterMl: Number(e.target.value) || 0,
                  },
                }))
              }
              className={INPUT_CLASS}
            />
          </Field>
        </div>
      </section>

      <button
        type="submit"
        className="w-full rounded-2xl bg-[var(--accent)] hover:bg-[var(--accent-strong)] text-[var(--accent-ink)] font-bold py-3.5 text-sm transition-colors"
      >
        Save Profile &amp; Daily Targets
      </button>

      {/* AI Status & Local Storage Management */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-[var(--text-muted)]" />
          <h2 className="text-sm font-bold">AI Vision &amp; Local Storage</h2>
        </div>

        <div className="text-xs text-[var(--text-muted)] space-y-1.5 leading-relaxed">
          <p>
            <strong className="text-[var(--text)]">Vision Engine:</strong>{" "}
            {liveAiConfigured
              ? `Live Gemini configured (${aiModelName})`
              : `Demo Mode active. Copy .env.example to .env.local and add GEMINI_API_KEY to enable live ${aiModelName} analysis.`}
          </p>
          <p>
            <strong className="text-[var(--text)]">Privacy:</strong> All meal
            logs, hydration, and photos are stored locally in your browser
            (localStorage + IndexedDB).
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-1">
          <button
            type="button"
            onClick={loadSampleData}
            className="rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] hover:bg-[var(--border)] px-3.5 py-2 text-xs font-semibold transition-colors"
          >
            Load Sample Athlete Logs
          </button>
          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  "Delete all locally saved meals, photos, and hydration logs?"
                )
              ) {
                void clearAllData();
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 px-3.5 py-2 text-xs font-semibold transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear All Meal Data
          </button>
        </div>
      </section>
    </form>
  );
}

const INPUT_CLASS =
  "w-full rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] px-3 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/45";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
        {label}
      </span>
      {children}
    </label>
  );
}
