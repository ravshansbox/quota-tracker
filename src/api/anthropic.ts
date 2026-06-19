import type { QuotaSnapshot } from "../types";
import { clampRemaining } from "./format";
import { CapacitorHttp } from "@capacitor/core";

interface AnthropicWindow {
  utilization?: number;
  resets_at?: string;
}
interface AnthropicUsage {
  five_hour?: AnthropicWindow;
  seven_day?: AnthropicWindow;
}

export async function fetchAnthropicQuota(
  accessToken: string,
): Promise<Omit<QuotaSnapshot, "provider" | "resetsAvailable" | "lastUpdated">> {
  const response = await CapacitorHttp.request({
    method: "GET",
    url: "https://api.anthropic.com/api/oauth/usage",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "anthropic-beta": "claude-code-20250219,oauth-2025-04-20",
      accept: "application/json",
    },
  });
  if (response.status < 200 || response.status >= 300) {
    throw new Error(`Anthropic usage request failed: ${response.status}`);
  }
  const data = (
    typeof response.data === "string" ? JSON.parse(response.data) : response.data
  ) as AnthropicUsage;
  return {
    fiveHourRemaining: data.five_hour ? clampRemaining(100 - (data.five_hour.utilization ?? 0)) : null,
    fiveHourReset: data.five_hour?.resets_at ? new Date(data.five_hour.resets_at) : null,
    sevenDayRemaining: data.seven_day ? clampRemaining(100 - (data.seven_day.utilization ?? 0)) : null,
    sevenDayReset: data.seven_day?.resets_at ? new Date(data.seven_day.resets_at) : null,
  };
}
