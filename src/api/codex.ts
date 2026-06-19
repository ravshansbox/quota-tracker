import type { QuotaSnapshot } from "../types";
import { clampRemaining } from "./format";
import { CapacitorHttp } from "@capacitor/core";

interface CodexWindow {
  used_percent?: number;
  reset_at?: number;
}
interface CodexUsage {
  rate_limit?: {
    primary_window?: CodexWindow;
    secondary_window?: CodexWindow;
  };
  rate_limit_reset_credits?: { available_count?: number };
}

export async function fetchCodexQuota(
  accessToken: string,
  accountId: string,
): Promise<Omit<QuotaSnapshot, "provider" | "lastUpdated">> {
  const response = await CapacitorHttp.request({
    method: "GET",
    url: "https://chatgpt.com/backend-api/wham/usage",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "User-Agent": "quota-tracker/0.1.0",
      accept: "application/json",
      "chatgpt-account-id": accountId,
    },
  });
  if (response.status < 200 || response.status >= 300) {
    throw new Error(`Codex usage request failed: ${response.status}`);
  }
  const data = (
    typeof response.data === "string" ? JSON.parse(response.data) : response.data
  ) as CodexUsage;
  const primary = data.rate_limit?.primary_window;
  const secondary = data.rate_limit?.secondary_window;
  return {
    fiveHourRemaining: primary ? clampRemaining(100 - (primary.used_percent ?? 0)) : null,
    fiveHourReset: primary?.reset_at ? new Date(primary.reset_at * 1000) : null,
    sevenDayRemaining: secondary ? clampRemaining(100 - (secondary.used_percent ?? 0)) : null,
    sevenDayReset: secondary?.reset_at ? new Date(secondary.reset_at * 1000) : null,
    resetsAvailable: Math.max(0, Math.trunc(data.rate_limit_reset_credits?.available_count ?? 0)),
  };
}
