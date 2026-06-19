import { CODEX, JWT_CHATGPT_ACCOUNT_ID_CLAIM } from "./constants";
import { decodeJwtClaims } from "./parse-jwt";
import { CapacitorHttp } from "@capacitor/core";
import type { Credentials } from "../types";

interface TokenResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
}

async function postForm(url: string, body: Record<string, string>): Promise<TokenResponse> {
  const response = await CapacitorHttp.request({
    method: "POST",
    url,
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    data: new URLSearchParams(body).toString(),
  });
  if (response.status < 200 || response.status >= 300) {
    throw new Error(`Codex token request failed: ${response.status} ${response.data}`);
  }
  return typeof response.data === "string" ? JSON.parse(response.data) : response.data;
}

function buildCredentials(data: TokenResponse): Credentials {
  if (!data.access_token || !data.refresh_token || !data.expires_in) {
    throw new Error(`Codex token response missing fields: ${JSON.stringify(data)}`);
  }
  const claims = decodeJwtClaims(data.access_token);
  const accountId = (claims?.[JWT_CHATGPT_ACCOUNT_ID_CLAIM] as { chatgpt_account_id?: string } | undefined)
    ?.chatgpt_account_id;
  return {
    access: data.access_token,
    refresh: data.refresh_token,
    expires: Date.now() + data.expires_in * 1000,
    accountId: typeof accountId === "string" ? accountId : undefined,
  };
}

export function buildCodexAuthorizeUrl(challenge: string, state: string): string {
  const url = new URL(CODEX.authorizeUrl);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", CODEX.clientId);
  url.searchParams.set("redirect_uri", CODEX.redirectUri);
  url.searchParams.set("scope", CODEX.scopes);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("state", state);
  for (const [k, v] of Object.entries(CODEX.extraAuthorizeParams)) {
    url.searchParams.set(k, v);
  }
  return url.toString();
}

export async function exchangeCodexCode(code: string, verifier: string): Promise<Credentials> {
  const data = await postForm(CODEX.tokenUrl, {
    grant_type: "authorization_code",
    client_id: CODEX.clientId,
    code,
    code_verifier: verifier,
    redirect_uri: CODEX.redirectUri,
  });
  return buildCredentials(data);
}

export async function refreshCodexToken(refreshToken: string): Promise<Credentials> {
  const data = await postForm(CODEX.tokenUrl, {
    grant_type: "refresh_token",
    client_id: CODEX.clientId,
    refresh_token: refreshToken,
  });
  return buildCredentials(data);
}
