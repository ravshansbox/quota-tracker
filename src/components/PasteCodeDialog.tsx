import { JSX } from "preact";
import { useState } from "preact/hooks";
import type { Provider } from "../types";
import { PROVIDER_LABELS } from "../types";

interface Props {
  provider: Provider;
  onSubmit: (pastedValue: string) => Promise<void>;
  onCancel: () => void;
}

export function PasteCodeDialog({ provider, onSubmit, onCancel }: Props): JSX.Element {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: Event) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit(value);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setSubmitting(false);
    }
  }

  return (
    <div class="modal-backdrop" onClick={onCancel}>
      <form class="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <h2>Sign in to {PROVIDER_LABELS[provider]}</h2>
        <p class="muted">
          A browser window opened. After signing in, your browser will show a page that didn't
          load. Copy the URL from the address bar and paste it below.
        </p>
        <textarea
          rows={4}
          value={value}
          onInput={(e) => setValue((e.currentTarget as HTMLTextAreaElement).value)}
          placeholder="http://localhost:53692/callback?code=..."
          autoFocus
          disabled={submitting}
        />
        {error && <p class="error">{error}</p>}
        <div class="modal-actions">
          <button type="button" onClick={onCancel} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" disabled={!value.trim() || submitting}>
            {submitting ? "Signing in…" : "Submit"}
          </button>
        </div>
      </form>
    </div>
  );
}
