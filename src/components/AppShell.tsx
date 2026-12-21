"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Camera,
  Home,
  Moon,
  Sparkles,
  Sun,
  Target,
  UtensilsCrossed,
} from "lucide-react";
import { useNutrition } from "@/components/NutritionProvider";
import { FITNESS_GOALS } from "@/lib/goals";

const NAV_ITEMS = [
  { href: "/", label: "Today", icon: Home },
  { href: "/trends", label: "Trends", icon: BarChart3 },
  { href: "/meals", label: "Meals", icon: UtensilsCrossed },
  { href: "/goals", label: "Goals", icon: Target },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme, toggleTheme, profile, liveAiConfigured } = useNutrition();
  const goalMeta = FITNESS_GOALS[profile.fitnessGoal];

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <div className="min-h-screen flex bg-[var(--bg)] text-[var(--text)]">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-6 z-30">
        <Link href="/" className="flex items-center gap-3 px-2 mb-8">
          <div className="w-10 h-10 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] flex items-center justify-center shadow-sm">
            <Camera className="w-5 h-5" strokeWidth={2.5} />
          </div>
          <div>
            <div className="font-bold text-lg leading-tight tracking-tight">
              MacroLens
            </div>
            <div className="text-[11px] text-[var(--text-muted)] font-medium">
              Fitness Nutrition AI
            </div>
          </div>
        </Link>

        <Link
          href="/scan"
          className="mb-6 flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-strong)] text-[var(--accent-ink)] font-semibold py-3 px-4 transition-colors shadow-sm"
        >
          <Camera className="w-4 h-4" strokeWidth={2.5} />
          <span>Snap / Upload Meal</span>
        </Link>

        <nav className="flex-1 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[var(--bg-soft)] text-[var(--text)]"
                    : "text-[var(--text-muted)] hover:bg-[var(--bg-soft)]/60 hover:text-[var(--text)]"
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${active ? "text-[var(--accent)]" : ""}`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3 pt-4 border-t border-[var(--border)]">
          <div className="rounded-xl bg-[var(--bg-soft)] p-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--text-muted)] font-medium">
                Active Goal
              </span>
              <span className="font-semibold text-[var(--accent)]">
                {goalMeta.shortLabel}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
              <Sparkles className="w-3 h-3 shrink-0" />
              <span>
                {liveAiConfigured === null
                  ? "Checking AI status..."
                  : liveAiConfigured
                  ? "Live Gemini Vision Ready"
                  : "Demo Mode (add API key)"}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center justify-between rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--bg-soft)] transition-colors"
          >
            <span>{theme === "dark" ? "Dark Theme" : "Light Theme"}</span>
            {theme === "dark" ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-1 flex flex-col md:pl-64 min-w-0">
        {/* Mobile top header */}
        <header className="md:hidden sticky top-0 z-20 flex items-center justify-between px-4 py-3 bg-[var(--bg-elevated)]/90 backdrop-blur border-b border-[var(--border)]">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] flex items-center justify-center">
              <Camera className="w-4 h-4" strokeWidth={2.5} />
            </div>
            <span className="font-bold tracking-tight">MacroLens</span>
          </Link>
          <div className="flex items-center gap-2">
            <span
              className="text-[11px] font-medium px-2.5 py-1 rounded-full border border-[var(--border)] bg-[var(--bg-soft)] text-[var(--text-muted)]"
              title="AI Vision Mode"
            >
              {liveAiConfigured ? "Gemini Live" : "Demo Mode"}
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="w-8 h-8 rounded-lg border border-[var(--border)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)]"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-5 md:px-8 md:py-8 pb-28 md:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border)] bg-[var(--bg-elevated)]/95 backdrop-blur px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
        <div className="grid grid-cols-5 items-center max-w-md mx-auto">
          {NAV_ITEMS.slice(0, 2).map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-1 py-1 text-[11px] font-medium ${
                  active ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <div className="flex justify-center -mt-6">
            <Link
              href="/scan"
              aria-label="Scan or upload meal"
              className="w-14 h-14 rounded-2xl bg-[var(--accent)] text-[var(--accent-ink)] flex items-center justify-center shadow-lg border-4 border-[var(--bg)] active:scale-95 transition-transform"
            >
              <Camera className="w-6 h-6" strokeWidth={2.5} />
            </Link>
          </div>

          {NAV_ITEMS.slice(2).map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-1 py-1 text-[11px] font-medium ${
                  active ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
