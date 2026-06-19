import { JSX } from "preact";
import type { CardState, Provider } from "../types";
import { PROVIDER_LABELS } from "../types";
import { ProgressBar } from "./ProgressBar";
import { formatRelativeReset } from "../api/format";

interface Props {
  provider: Provider;
  state: CardState;
  onRefresh: () => void;
  onSignOut: () => void;
}

function relative(date: Date | null): string {
  if (!date) return "unknown";
  return formatRelativeReset(date);
}

function percent(value: number | null): string {
  return value === null ? "unknown" : `${value}% left`;
}

function lastUpdated(date: Date): string {
  const diff = Math.floor((Date.now() - date.getTime()) / 60_000);
  if (diff < 1) return "just now";
  if (diff === 1) return "1 min ago";
  if (diff < 60) return `${diff} min ago`;
  const hours = Math.floor(diff / 60);
  if (hours === 1) return "1 hour ago";
  return `${hours} hours ago`;
}

export function QuotaCard({ provider, state, onRefresh, onSignOut }: Props): JSX.Element | null {
  if (state.kind === "not-connected") return null;
  const label = PROVIDER_LABELS[provider];

  return (
    <article class="card">
      <header class="card-header">
        <span class="card-title">{label}</span>
        <button class="sign-out" onClick={onSignOut}>Sign out</button>
      </header>

      {state.kind === "loading" && (
        <div class="card-body">
          <div class="skeleton" />
          <div class="skeleton" />
        </div>
      )}

      {(state.kind === "loaded" || state.kind === "error") && state.snapshot && (
        <div class="card-body">
          {state.kind === "error" && (
            <p class="error">Couldn't refresh: {state.message}</p>
          )}

          <div class="quota-row">
            <div class="quota-label">
              <span class="quota-window">5h</span>
              <span class="quota-percent">{percent(state.snapshot.fiveHourRemaining)}</span>
            </div>
            <ProgressBar value={state.snapshot.fiveHourRemaining ?? 0} label="5-hour window" />
            <p class="quota-reset">resets in {relative(state.snapshot.fiveHourReset)}</p>
          </div>

          <div class="quota-row">
            <div class="quota-label">
              <span class="quota-window">7d</span>
              <span class="quota-percent">{percent(state.snapshot.sevenDayRemaining)}</span>
            </div>
            <ProgressBar value={state.snapshot.sevenDayRemaining ?? 0} label="7-day window" />
            <p class="quota-reset">resets in {relative(state.snapshot.sevenDayReset)}</p>
          </div>

          {state.snapshot.resetsAvailable > 0 && (
            <p class="quota-resets">
              {state.snapshot.resetsAvailable} reset{state.snapshot.resetsAvailable === 1 ? "" : "s"} available
            </p>
          )}

          <footer class="card-footer">
            <span class="muted">Updated {lastUpdated(state.snapshot.lastUpdated)}</span>
            <button class="icon-btn" onClick={onRefresh} aria-label="Refresh">↻</button>
          </footer>
        </div>
      )}

      {state.kind === "error" && !state.snapshot && (
        <div class="card-body">
          <p class="error">{state.message}</p>
          <button onClick={onRefresh}>Retry</button>
        </div>
      )}
    </article>
  );
}
