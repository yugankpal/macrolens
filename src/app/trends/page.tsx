"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Camera, Flame, Target, TrendingUp } from "lucide-react";
import { useNutrition } from "@/components/NutritionProvider";
import {
  calculateStreak,
  formatWeekdayShort,
  getLocalDateKey,
  shiftDateKey,
} from "@/lib/goals";

type RangeDays = 7 | 14 | 30;

export default function TrendsPage() {
  const { hydrated, profile, meals, getDayTotals, getDayWater, loadSampleData } =
    useNutrition();
  const [range, setRange] = useState<RangeDays>(7);

  const chartData = useMemo(() => {
    const today = getLocalDateKey();
    const rows = [];
    for (let i = range - 1; i >= 0; i -= 1) {
      const dateKey = shiftDateKey(today, -i);
      const totals = getDayTotals(dateKey);
      const waterMl = getDayWater(dateKey);
      const shortLabel =
        range <= 7
          ? formatWeekdayShort(dateKey)
          : dateKey.slice(5).replace("-", "/");
      rows.push({
        dateKey,
        label: shortLabel,
        calories: totals.calories,
        protein: Math.round(totals.proteinG),
        carbs: Math.round(totals.carbsG),
        fat: Math.round(totals.fatG),
        waterL: Number((waterMl / 1000).toFixed(2)),
      });
    }
    return rows;
  }, [range, getDayTotals, getDayWater]);

  const loggedDays = useMemo(
    () => chartData.filter((d) => d.calories > 0),
    [chartData]
  );

  const avgCalories = useMemo(() => {
    if (loggedDays.length === 0) return 0;
    return Math.round(
      loggedDays.reduce((acc, d) => acc + d.calories, 0) / loggedDays.length
    );
  }, [loggedDays]);

  const avgProtein = useMemo(() => {
    if (loggedDays.length === 0) return 0;
    return Math.round(
      loggedDays.reduce((acc, d) => acc + d.protein, 0) / loggedDays.length
    );
  }, [loggedDays]);

  const proteinHitDays = useMemo(
    () =>
      loggedDays.filter((d) => d.protein >= profile.dailyTargets.proteinG * 0.9)
        .length,
    [loggedDays, profile.dailyTargets.proteinG]
  );

  const streak = useMemo(() => calculateStreak(meals), [meals]);

  if (!hydrated) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-10 w-44 rounded-xl bg-[var(--bg-soft)]" />
        <div className="h-64 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
            Progress &amp; Trends
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Consistency beats perfection. Track calories &amp; protein adherence
            over time.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-1 self-start">
          {([7, 14, 30] as RangeDays[]).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setRange(d)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                range === d
                  ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              {d}D
            </button>
          ))}
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          icon={<Flame className="w-4 h-4 text-orange-400" />}
          label="Logging Streak"
          value={`${streak}d`}
          sub="consecutive days"
        />
        <StatCard
          icon={<TrendingUp className="w-4 h-4 text-[var(--accent)]" />}
          label="Avg Calories"
          value={avgCalories > 0 ? avgCalories.toLocaleString() : "—"}
          sub={`target ${profile.dailyTargets.calories.toLocaleString()} kcal`}
        />
        <StatCard
          icon={<Target className="w-4 h-4 text-sky-400" />}
          label="Avg Protein"
          value={avgProtein > 0 ? `${avgProtein}g` : "—"}
          sub={`target ${profile.dailyTargets.proteinG}g`}
        />
        <StatCard
          icon={<Target className="w-4 h-4 text-emerald-400" />}
          label="Protein Hits"
          value={`${proteinHitDays}/${loggedDays.length || 0}`}
          sub="days >= 90% goal"
        />
      </div>

      {meals.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg-elevated)] p-8 text-center space-y-4">
          <h2 className="font-bold text-base">No nutrition history yet</h2>
          <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto">
            Log meals over a few days — or load sample athlete logs — to see
            calorie and protein charts right here.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/scan"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold px-4 py-2.5 text-sm"
            >
              <Camera className="w-4 h-4" />
              Scan First Meal
            </Link>
            <button
              type="button"
              onClick={loadSampleData}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] px-4 py-2.5 text-sm font-semibold"
            >
              Load Sample Data
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Calories Chart */}
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm sm:text-base">
                Daily Calories vs Target
              </h2>
              <span className="text-xs text-[var(--text-muted)] tabular-nums">
                Goal: {profile.dailyTargets.calories.toLocaleString()} kcal
              </span>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--border)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={45}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--bg-elevated)",
                      border: "1px solid var(--border)",
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                  <ReferenceLine
                    y={profile.dailyTargets.calories}
                    stroke="#a3e635"
                    strokeDasharray="5 5"
                  />
                  <Bar
                    dataKey="calories"
                    name="Calories (kcal)"
                    fill="#a3e635"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Protein & Macro Trend Chart */}
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm sm:text-base">
                Protein, Carbs &amp; Fat Trend (g)
              </h2>
              <span className="text-xs text-sky-400 tabular-nums">
                Protein goal: {profile.dailyTargets.proteinG}g
              </span>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--border)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={40}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--bg-elevated)",
                      border: "1px solid var(--border)",
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                  <ReferenceLine
                    y={profile.dailyTargets.proteinG}
                    stroke="#38bdf8"
                    strokeDasharray="4 4"
                  />
                  <Line
                    type="monotone"
                    dataKey="protein"
                    name="Protein (g)"
                    stroke="#38bdf8"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="carbs"
                    name="Carbs (g)"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="fat"
                    name="Fat (g)"
                    stroke="#fb7185"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 space-y-1">
      <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] font-medium">
        {icon}
        <span>{label}</span>
      </div>
      <div className="text-2xl font-bold tabular-nums">{value}</div>
      <div className="text-[11px] text-[var(--text-muted)]">{sub}</div>
    </div>
  );
}
