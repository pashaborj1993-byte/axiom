import type { ReactNode } from "react";
import { CheckCircle2, X, XCircle } from "lucide-react";
import { cn } from "@/lib/cn";

export type LabGameProps = {
  onExit: () => void;
  onFinish: (scores: number[]) => void;
};

export function LabFrame({
  title,
  round,
  total,
  onExit,
  children,
  footer,
}: {
  title: string;
  round: number;
  total: number;
  onExit: () => void;
  children: ReactNode;
  footer: ReactNode;
}) {
  const pct = total === 0 ? 0 : (round / total) * 100;
  return (
    <div className="phone-screen mx-auto flex h-dvh w-full max-w-lg flex-col bg-paper">
      <header className="flex shrink-0 items-center gap-3 px-4 py-3">
        <button
          type="button"
          onClick={onExit}
          aria-label="Leave the lab"
          className="press flex size-11 items-center justify-center rounded-full"
        >
          <X className="size-5" />
        </button>
        <div
          className="h-3 flex-1 overflow-hidden rounded-full bg-paper-deep"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={round}
          aria-label="Lab progress"
        >
          <div className="h-full rounded-full bg-pine transition-[width]" style={{ width: `${pct}%` }} />
        </div>
        <span className="text-sm font-semibold text-muted tabular-nums">
          {Math.min(round + 1, total)}/{total}
        </span>
      </header>
      <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-5 pb-6">
        <p className="text-xs font-semibold tracking-widest text-copper uppercase">{title}</p>
        {children}
      </div>
      <div className="pad-safe shrink-0 border-t border-line bg-surface px-5 pt-3">{footer}</div>
    </div>
  );
}

export function LabFooter({
  checked,
  good,
  verdict,
  explain,
  canCheck,
  checkLabel = "Check",
  onCheck,
  onNext,
  last,
}: {
  checked: boolean;
  good: boolean;
  verdict: string;
  explain: ReactNode;
  canCheck: boolean;
  checkLabel?: string;
  onCheck: () => void;
  onNext: () => void;
  last: boolean;
}) {
  if (!checked) {
    return (
      <button
        type="button"
        disabled={!canCheck}
        onClick={onCheck}
        className="press h-12 w-full rounded-xl bg-pine font-semibold text-paper disabled:opacity-40"
      >
        {checkLabel}
      </button>
    );
  }
  return (
    <div role="status" aria-live="polite">
      <div className={cn("flex items-start gap-2 rounded-xl p-3", good ? "bg-pine-soft" : "bg-copper-soft")}>
        {good ? (
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-pine" aria-hidden />
        ) : (
          <XCircle className="mt-0.5 size-5 shrink-0 text-copper" aria-hidden />
        )}
        <div className="min-w-0 text-sm">
          <p className={cn("font-semibold", good ? "text-pine-deep" : "text-copper")}>{verdict}</p>
          <div className="mt-0.5 text-pretty">{explain}</div>
        </div>
      </div>
      <button
        type="button"
        onClick={onNext}
        className="press mt-3 h-12 w-full rounded-xl bg-pine font-semibold text-paper"
      >
        {last ? "See results" : "Next round"}
      </button>
    </div>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  disabled,
  format = (v) => v.toFixed(2),
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  format?: (value: number) => string;
}) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between text-sm">
        <span className="font-semibold">{label}</span>
        <span className="text-muted tabular-nums">{format(value)}</span>
      </span>
      <input
        type="range"
        className="lab-range mt-1 w-full"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}
