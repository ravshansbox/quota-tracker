import { Preferences } from "@capacitor/preferences";
import type { Credentials, Provider } from "../types";

const KEY_PREFIX = "credentials.";

function key(provider: Provider): string {
  return `${KEY_PREFIX}${provider}`;
}

export async function loadCredentials(provider: Provider): Promise<Credentials | null> {
  const { value } = await Preferences.get({ key: key(provider) });
  if (!value) return null;
  try {
    return JSON.parse(value) as Credentials;
  } catch {
    return null;
  }
}

export async function saveCredentials(provider: Provider, creds: Credentials): Promise<void> {
  await Preferences.set({ key: key(provider), value: JSON.stringify(creds) });
}

export async function clearCredentials(provider: Provider): Promise<void> {
  await Preferences.remove({ key: key(provider) });
}

export async function loadAllCredentials(): Promise<Record<Provider, Credentials | null>> {
  const [anthropic, codex] = await Promise.all([
    loadCredentials("anthropic"),
    loadCredentials("openai-codex"),
  ]);
  return { anthropic, "openai-codex": codex };
}
