import { signal } from "@preact/signals";
import type { CardState, Provider, PasteDialogState } from "./types";
import { PROVIDERS } from "./types";
import { loadAllCredentials } from "./storage/credentials";

export const cardStates = signal<Record<Provider, CardState>>({
  anthropic: { kind: "not-connected" },
  "openai-codex": { kind: "not-connected" },
});

export const pasteDialog = signal<PasteDialogState | null>(null);

export async function initialiseFromStorage(): Promise<void> {
  const stored = await loadAllCredentials();
  for (const provider of PROVIDERS) {
    if (stored[provider]) {
      cardStates.value = {
        ...cardStates.value,
        [provider]: { kind: "loading" },
      };
    }
  }
}
