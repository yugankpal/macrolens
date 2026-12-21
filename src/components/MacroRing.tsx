"use client";

interface CalorieRingProps {
  consumed: number;
  target: number;
}

export function CalorieRing({ consumed, target }: CalorieRingProps) {
  const safeTarget = Math.max(1, target);
  const ratio = Math.min(1, consumed / safeTarget);
  const remaining = Math.round(target - consumed);
  const isOver = consumed > target;

  const size = 168;
  const stroke = 14;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--bg-soft)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={isOver ? "#fb7185" : "var(--accent)"}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
        <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
          {isOver ? "Over Goal" : "Remaining"}
        </span>
        <span className="text-3xl font-bold tabular-nums leading-tight mt-0.5">
          {Math.abs(remaining).toLocaleString()}
        </span>
        <span className="text-xs text-[var(--text-muted)] tabular-nums mt-0.5">
          kcal of {target.toLocaleString()}
        </span>
      </div>
    </div>
  );
}

interface MacroBarProps {
  label: string;
  value: number;
  target: number;
  unit?: string;
  color: string;
  highlight?: boolean;
}

export function MacroBar({
  label,
  value,
  target,
  unit = "g",
  color,
  highlight = false,
}: MacroBarProps) {
  const safeTarget = Math.max(1, target);
  const pct = Math.min(100, Math.round((value / safeTarget) * 100));
  const left = Math.max(0, Math.round(target - value));

  return (
    <div
      className={`rounded-xl p-3 border ${
        highlight
          ? "border-sky-500/35 bg-sky-500/5"
          : "border-[var(--border)] bg-[var(--bg-soft)]/50"
      }`}
    >
      <div className="flex items-baseline justify-between gap-2 mb-1.5">
        <span className="text-xs font-semibold tracking-wide text-[var(--text-muted)] uppercase">
          {label}
        </span>
        <span className="text-xs tabular-nums font-medium text-[var(--text-muted)]">
          {left}
          {unit} left
        </span>
      </div>
      <div className="flex items-baseline gap-1 mb-2">
        <span className="text-xl font-bold tabular-nums leading-none">
          {Math.round(value)}
          {unit}
        </span>
        <span className="text-xs text-[var(--text-muted)] tabular-nums">
          / {Math.round(target)}
          {unit}
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-[var(--bg-soft)] overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
