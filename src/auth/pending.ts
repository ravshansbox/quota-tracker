import type { Provider } from "../types";

export interface PendingOAuthSession {
  verifier: string;
  state: string;
}

const pending = new Map<Provider, PendingOAuthSession>();

export function setPendingVerifier(provider: Provider, session: PendingOAuthSession): void {
  pending.set(provider, session);
}

export function takePendingVerifier(provider: Provider): PendingOAuthSession | undefined {
  const session = pending.get(provider);
  pending.delete(provider);
  return session;
}

export function clearPendingVerifier(provider: Provider): void {
  pending.delete(provider);
}
