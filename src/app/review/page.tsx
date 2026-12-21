"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useNutrition } from "@/components/NutritionProvider";
import {
  calculateTotals,
  MEAL_TYPE_META,
  round1,
} from "@/lib/goals";
import { HIDDEN_CALORIE_CHIPS } from "@/lib/demo-meals";
import { loadPendingDraft, savePendingDraft } from "@/lib/storage";
import type {
  MealItem,
  MealType,
  PendingMealDraft,
} from "@/types/nutrition";

const MULTIPLIER_PRESETS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export default function ReviewMealPage() {
  const router = useRouter();
  const { addMeal, setSelectedDateKey } = useNutrition();

  const [draft, setDraft] = useState<PendingMealDraft | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customPortion, setCustomPortion] = useState("1 serving");
  const [customCal, setCustomCal] = useState("150");
  const [customP, setCustomP] = useState("10");
  const [customC, setCustomC] = useState("15");
  const [customF, setCustomF] = useState("5");

  useEffect(() => {
    const existing = loadPendingDraft();
    setDraft(existing);
    setLoaded(true);
  }, []);

  const totals = useMemo(
    () => (draft ? calculateTotals(draft.items) : null),
    [draft]
  );

  const updateItemMultiplier = (itemId: string, multiplier: number) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next: PendingMealDraft = {
        ...prev,
        items: prev.items.map((item) =>
          item.id === itemId
            ? { ...item, multiplier: Math.max(0.25, Math.min(5, multiplier)) }
            : item
        ),
      };
      savePendingDraft(next);
      return next;
    });
  };

  const removeItem = (itemId: string) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next: PendingMealDraft = {
        ...prev,
        items: prev.items.filter((i) => i.id !== itemId),
      };
      savePendingDraft(next);
      return next;
    });
  };

  const addQuickChip = (chipIndex: number) => {
    const chip = HIDDEN_CALORIE_CHIPS[chipIndex];
    if (!chip) return;
    setDraft((prev) => {
      if (!prev) return prev;
      const newItem: MealItem = {
        ...chip.item,
        id: `chip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      };
      const next: PendingMealDraft = {
        ...prev,
        items: [...prev.items, newItem],
      };
      savePendingDraft(next);
      return next;
    });
  };

  const handleAddCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    const newItem: MealItem = {
      id: `custom-${Date.now()}`,
      name: customName.trim(),
      portionLabel: customPortion.trim() || "1 serving",
      baseGrams: 100,
      multiplier: 1,
      calories: Math.max(0, Number(customCal) || 0),
      proteinG: Math.max(0, Number(customP) || 0),
      carbsG: Math.max(0, Number(customC) || 0),
      fatG: Math.max(0, Number(customF) || 0),
      fiberG: 0,
      sugarG: 0,
      sodiumMg: 0,
      potassiumMg: 0,
      ironMg: 0,
      calciumMg: 0,
      vitaminDMcg: 0,
      confidence: "high",
    };

    setDraft((prev) => {
      if (!prev) return prev;
      const next: PendingMealDraft = {
        ...prev,
        items: [...prev.items, newItem],
      };
      savePendingDraft(next);
      return next;
    });

    setCustomName("");
    setShowAddForm(false);
  };

  const handleSave = async () => {
    if (!draft || !totals || draft.items.length === 0) return;
    setSaving(true);
    const mealId = `meal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    await addMeal(
      {
        id: mealId,
        createdAt: new Date().toISOString(),
        dateKey: draft.dateKey,
        mealType: draft.mealType,
        title: draft.title.trim() || "Logged Meal",
        notes: draft.notes || undefined,
        items: draft.items,
        totals,
        qualityScore: draft.qualityScore,
        fitnessNote: draft.fitnessNote,
        source: draft.source,
      },
      draft.imageDataUrl
    );

    setSelectedDateKey(draft.dateKey);
    savePendingDraft(null);
    router.push("/");
  };

  if (!loaded) {
    return (
      <div className="h-64 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] animate-pulse" />
    );
  }

  if (!draft || !totals) {
    return (
      <div className="max-w-lg mx-auto rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-8 text-center space-y-4">
        <h1 className="text-xl font-bold">No meal draft ready</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Snap or upload a meal photo first so we can break down its nutrition.
        </p>
        <Link
          href="/scan"
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold px-5 py-2.5 text-sm"
        >
          Go to Camera / Upload
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/scan"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Scan
        </Link>
        <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full border border-[var(--border)] bg-[var(--bg-soft)] text-[var(--text-muted)]">
          {draft.source === "ai" ? `AI: ${draft.modelUsed}` : "Demo Analysis"}
        </span>
      </div>

      {draft.warning && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-300 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{draft.warning}</span>
        </div>
      )}

      {/* Header Preview + Totals */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-5">
          {draft.imageDataUrl && (
            <div className="md:col-span-2 bg-black">
              <img
                src={draft.imageDataUrl}
                alt={draft.title}
                className="w-full h-56 md:h-full object-cover"
              />
            </div>
          )}

          <div
            className={`${
              draft.imageDataUrl ? "md:col-span-3" : "md:col-span-5"
            } p-5 space-y-4`}
          >
            <div className="space-y-2">
              <label className="text-[11px] uppercase tracking-wider font-semibold text-[var(--text-muted)]">
                Meal Title
              </label>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => {
                  const next = { ...draft, title: e.target.value };
                  setDraft(next);
                  savePendingDraft(next);
                }}
                className="w-full text-lg font-bold bg-[var(--bg-soft)] border border-[var(--border)] rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] uppercase tracking-wider font-semibold text-[var(--text-muted)] block mb-1">
                  Meal Type
                </label>
                <select
                  value={draft.mealType}
                  onChange={(e) => {
                    const next = {
                      ...draft,
                      mealType: e.target.value as MealType,
                    };
                    setDraft(next);
                    savePendingDraft(next);
                  }}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] px-3 py-2 text-sm font-medium focus:outline-none"
                >
                  {(Object.keys(MEAL_TYPE_META) as MealType[]).map((mt) => (
                    <option key={mt} value={mt}>
                      {MEAL_TYPE_META[mt].label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider font-semibold text-[var(--text-muted)] block mb-1">
                  Log Date
                </label>
                <input
                  type="date"
                  value={draft.dateKey}
                  onChange={(e) => {
                    const next = { ...draft, dateKey: e.target.value };
                    setDraft(next);
                    savePendingDraft(next);
                  }}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] px-3 py-2 text-sm font-medium focus:outline-none"
                />
              </div>
            </div>

            {/* Live Totals Grid */}
            <div className="grid grid-cols-4 gap-2 pt-1">
              <SummaryPill
                label="Calories"
                value={`${totals.calories}`}
                sub="kcal"
                accent="text-[var(--accent)]"
              />
              <SummaryPill
                label="Protein"
                value={`${totals.proteinG}g`}
                accent="text-sky-400"
              />
              <SummaryPill
                label="Carbs"
                value={`${totals.carbsG}g`}
                accent="text-amber-400"
              />
              <SummaryPill
                label="Fat"
                value={`${totals.fatG}g`}
                accent="text-rose-400"
              />
            </div>
          </div>
        </div>
      </section>

      {/* AI Coaching Note */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-[var(--bg-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
          <Sparkles className="w-4 h-4" />
        </div>
        <div className="space-y-0.5 text-sm">
          <div className="font-semibold">
            Nutrition Quality Score: {draft.qualityScore}/10
          </div>
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            {draft.fitnessNote}
          </p>
        </div>
      </div>

      {/* Hidden Calories Quick-Add Chips */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 space-y-2.5">
        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Quick-add hidden calories &amp; extras
        </div>
        <div className="flex flex-wrap gap-2">
          {HIDDEN_CALORIE_CHIPS.map((chip, idx) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => addQuickChip(idx)}
              className="text-xs font-medium px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-soft)] hover:border-[var(--accent)]/60 hover:text-[var(--accent)] transition-colors"
            >
              {chip.label}
            </button>
          ))}
        </div>
      </section>

      {/* Detected Food Items */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-base">
            Detected Items ({draft.items.length})
          </h2>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Custom Item
          </button>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleAddCustomItem}
            className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Food item name"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Serving (e.g., 1 bowl)"
                value={customPortion}
                onChange={(e) => setCustomPortion(e.target.value)}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-4 gap-2">
              <input
                type="number"
                placeholder="kcal"
                value={customCal}
                onChange={(e) => setCustomCal(e.target.value)}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 py-2 text-xs tabular-nums"
              />
              <input
                type="number"
                placeholder="Protein g"
                value={customP}
                onChange={(e) => setCustomP(e.target.value)}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 py-2 text-xs tabular-nums"
              />
              <input
                type="number"
                placeholder="Carbs g"
                value={customC}
                onChange={(e) => setCustomC(e.target.value)}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 py-2 text-xs tabular-nums"
              />
              <input
                type="number"
                placeholder="Fat g"
                value={customF}
                onChange={(e) => setCustomF(e.target.value)}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 py-2 text-xs tabular-nums"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-3 py-1.5 rounded-lg text-xs text-[var(--text-muted)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold"
              >
                Add Item
              </button>
            </div>
          </form>
        )}

        <div className="space-y-2.5">
          {draft.items.map((item) => {
            const confClass =
              item.confidence === "high"
                ? "text-emerald-400 bg-emerald-500/15"
                : item.confidence === "low"
                ? "text-rose-400 bg-rose-500/15"
                : "text-amber-400 bg-amber-500/15";

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-sm">{item.name}</h3>
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded capitalize ${confClass}`}
                      >
                        {item.confidence} conf.
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Base: {item.portionLabel} (~
                      {Math.round(item.baseGrams * item.multiplier)}g total)
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right tabular-nums">
                      <div className="font-bold text-sm">
                        {Math.round(item.calories * item.multiplier)} kcal
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        P {round1(item.proteinG * item.multiplier)} · C{" "}
                        {round1(item.carbsG * item.multiplier)} · F{" "}
                        {round1(item.fatG * item.multiplier)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Portion multiplier quick controls */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-[var(--text-muted)] mr-1">
                    Portion:
                  </span>
                  {MULTIPLIER_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => updateItemMultiplier(item.id, preset)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold tabular-nums border transition-colors ${
                        Math.abs(item.multiplier - preset) < 0.01
                          ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]"
                          : "border-[var(--border)] bg-[var(--bg-soft)] text-[var(--text-muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      {preset}×
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Micronutrient Summary */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-3">
          Estimated Micronutrients &amp; Fiber
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 text-center">
          <MicroBox label="Fiber" value={`${totals.micronutrients.fiberG}g`} />
          <MicroBox label="Sugar" value={`${totals.micronutrients.sugarG}g`} />
          <MicroBox label="Sodium" value={`${totals.micronutrients.sodiumMg}mg`} />
          <MicroBox
            label="Potassium"
            value={`${totals.micronutrients.potassiumMg}mg`}
          />
          <MicroBox label="Iron" value={`${totals.micronutrients.ironMg}mg`} />
          <MicroBox
            label="Calcium"
            value={`${totals.micronutrients.calciumMg}mg`}
          />
          <MicroBox
            label="Vit D"
            value={`${totals.micronutrients.vitaminDMcg}mcg`}
          />
        </div>
      </section>

      {/* Save Action */}
      <button
        type="button"
        disabled={saving || draft.items.length === 0}
        onClick={handleSave}
        className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] hover:bg-[var(--accent-strong)] text-[var(--accent-ink)] font-bold py-4 text-sm shadow-sm transition-colors disabled:opacity-45"
      >
        <Check className="w-5 h-5" strokeWidth={2.5} />
        <span>
          {saving ? "Saving Meal..." : `Save Meal (${totals.calories} kcal)`}
        </span>
      </button>
    </div>
  );
}

function SummaryPill({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string;
  sub?: string;
  accent: string;
}) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] p-2.5 text-center">
      <div className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">
        {label}
      </div>
      <div className={`text-base font-bold tabular-nums mt-0.5 ${accent}`}>
        {value}
      </div>
      {sub && <div className="text-[10px] text-[var(--text-muted)]">{sub}</div>}
    </div>
  );
}

function MicroBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[var(--bg-soft)] p-2 border border-[var(--border)]">
      <div className="text-[10px] text-[var(--text-muted)]">{label}</div>
      <div className="text-xs font-bold tabular-nums mt-0.5">{value}</div>
    </div>
  );
}
