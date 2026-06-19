import { JSX } from "preact";

interface Props {
  value: number;
  max?: number;
  label: string;
}

export function ProgressBar({ value, max = 100, label }: Props): JSX.Element {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div
      class="progress"
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-label={label}
    >
      <div class="progress-fill" style={{ width: `${pct}%` }} />
    </div>
  );
}
