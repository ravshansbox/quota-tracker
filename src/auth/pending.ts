import type { Provider } from "../types";

const pending = new Map<Provider, string>();

export function setPendingVerifier(provider: Provider, verifier: string): void {
  pending.set(provider, verifier);
}

export function takePendingVerifier(provider: Provider): string | undefined {
  const v = pending.get(provider);
  pending.delete(provider);
  return v;
}

export function clearPendingVerifier(provider: Provider): void {
  pending.delete(provider);
}
