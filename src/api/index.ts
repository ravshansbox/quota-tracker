import type { Provider, QuotaSnapshot } from "../types";
import { loadCredentials, saveCredentials, clearCredentials } from "../storage/credentials";
import { fetchAnthropicQuota } from "./anthropic";
import { fetchCodexQuota } from "./codex";
import { refreshAnthropicToken } from "../auth/anthropic";
import { refreshCodexToken } from "../auth/codex";

async function getValidCredentials(
  provider: Provider,
): Promise<{ access: string; accountId?: string } | null> {
  let creds = await loadCredentials(provider);
  if (!creds) return null;

  if (Date.now() >= creds.expires - 60_000) {
    try {
      creds =
        provider === "anthropic"
          ? await refreshAnthropicToken(creds.refresh)
          : await refreshCodexToken(creds.refresh);
      await saveCredentials(provider, creds);
    } catch (error) {
      if (error instanceof Error && /401|invalid/i.test(error.message)) {
        await clearCredentials(provider);
        return null;
      }
      throw error;
    }
  }
  return { access: creds.access, accountId: creds.accountId };
}

export async function fetchQuota(provider: Provider): Promise<QuotaSnapshot> {
  const valid = await getValidCredentials(provider);
  if (!valid || !valid.access) {
    throw new Error("not connected");
  }
  const lastUpdated = new Date();
  if (provider === "anthropic") {
    const partial = await fetchAnthropicQuota(valid.access);
    return { provider, resetsAvailable: 0, lastUpdated, ...partial };
  }
  if (!valid.accountId) {
    throw new Error("missing accountId for Codex");
  }
  const partial = await fetchCodexQuota(valid.access, valid.accountId);
  return { provider, lastUpdated, ...partial };
}
