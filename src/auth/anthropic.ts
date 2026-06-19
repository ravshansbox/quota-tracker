import { ANTHROPIC } from "./constants";
import { CapacitorHttp } from "@capacitor/core";
import type { Credentials } from "../types";

interface TokenResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
}

async function postJson(url: string, body: Record<string, string>): Promise<TokenResponse> {
  const response = await CapacitorHttp.request({
    method: "POST",
    url,
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    data: body,
  });
  if (response.status < 200 || response.status >= 300) {
    throw new Error(`Anthropic token request failed: ${response.status} ${response.data}`);
  }
  return typeof response.data === "string" ? JSON.parse(response.data) : response.data;
}

export function buildAnthropicAuthorizeUrl(challenge: string, state: string): string {
  const params = new URLSearchParams({
    code: "true",
    client_id: ANTHROPIC.clientId,
    response_type: "code",
    redirect_uri: ANTHROPIC.redirectUri,
    scope: ANTHROPIC.scopes,
    code_challenge: challenge,
    code_challenge_method: "S256",
    state,
  });
  return `${ANTHROPIC.authorizeUrl}?${params.toString()}`;
}

export async function exchangeAnthropicCode(
  code: string,
  state: string,
  verifier: string,
): Promise<Credentials> {
  const data = await postJson(ANTHROPIC.tokenUrl, {
    grant_type: "authorization_code",
    client_id: ANTHROPIC.clientId,
    code,
    state,
    redirect_uri: ANTHROPIC.redirectUri,
    code_verifier: verifier,
  });
  if (!data.access_token || !data.refresh_token || !data.expires_in) {
    throw new Error(`Anthropic token exchange response missing fields: ${JSON.stringify(data)}`);
  }
  return {
    access: data.access_token,
    refresh: data.refresh_token,
    expires: Date.now() + data.expires_in * 1000,
  };
}

export async function refreshAnthropicToken(refreshToken: string): Promise<Credentials> {
  const data = await postJson(ANTHROPIC.tokenUrl, {
    grant_type: "refresh_token",
    client_id: ANTHROPIC.clientId,
    refresh_token: refreshToken,
  });
  if (!data.access_token || !data.refresh_token || !data.expires_in) {
    throw new Error(`Anthropic token refresh response missing fields: ${JSON.stringify(data)}`);
  }
  return {
    access: data.access_token,
    refresh: data.refresh_token,
    expires: Date.now() + data.expires_in * 1000,
  };
}
