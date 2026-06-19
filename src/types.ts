export type Provider = "anthropic" | "openai-codex";

export const PROVIDERS: readonly Provider[] = ["anthropic", "openai-codex"] as const;

export const PROVIDER_LABELS: Record<Provider, string> = {
  anthropic: "Claude (Pro/Max)",
  "openai-codex": "Codex (Plus/Pro)",
};

export interface Credentials {
  access: string;
  refresh: string;
  expires: number;
  accountId?: string;
}

export interface QuotaSnapshot {
  provider: Provider;
  fiveHourRemaining: number | null;
  fiveHourReset: Date | null;
  sevenDayRemaining: number | null;
  sevenDayReset: Date | null;
  resetsAvailable: number;
  lastUpdated: Date;
}

export type CardState =
  | { kind: "not-connected" }
  | { kind: "loading" }
  | { kind: "loaded"; snapshot: QuotaSnapshot }
  | { kind: "error"; snapshot: QuotaSnapshot | null; message: string };

export interface PasteDialogState {
  provider: Provider;
  verifier: string;
  authorizeUrl: string;
}
