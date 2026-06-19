import { SecureStoragePlugin } from "capacitor-secure-storage-plugin";
import type { Credentials, Provider } from "../types";

const KEY_PREFIX = "credentials.";

function key(provider: Provider): string {
  return `${KEY_PREFIX}${provider}`;
}

function isCredentials(value: unknown): value is Credentials {
  if (!value || typeof value !== "object") return false;
  const creds = value as Partial<Credentials>;
  return (
    typeof creds.access === "string" &&
    typeof creds.refresh === "string" &&
    typeof creds.expires === "number" &&
    (creds.accountId === undefined || typeof creds.accountId === "string")
  );
}

export async function loadCredentials(provider: Provider): Promise<Credentials | null> {
  let value: string;
  try {
    value = (await SecureStoragePlugin.get({ key: key(provider) })).value;
  } catch {
    return null;
  }
  try {
    const parsed = JSON.parse(value) as unknown;
    if (isCredentials(parsed)) return parsed;
  } catch {
    await clearCredentials(provider);
    return null;
  }
  await clearCredentials(provider);
  return null;
}

export async function saveCredentials(provider: Provider, creds: Credentials): Promise<void> {
  await SecureStoragePlugin.set({ key: key(provider), value: JSON.stringify(creds) });
}

export async function clearCredentials(provider: Provider): Promise<void> {
  await SecureStoragePlugin.remove({ key: key(provider) });
}

export async function loadAllCredentials(): Promise<Record<Provider, Credentials | null>> {
  const [anthropic, codex] = await Promise.all([
    loadCredentials("anthropic"),
    loadCredentials("openai-codex"),
  ]);
  return { anthropic, "openai-codex": codex };
}
