export interface ParsedRedirect {
  code: string;
  state: string;
}

export function parsePastedRedirect(input: string, expectedState: string): ParsedRedirect | null {
  const value = input.trim();
  if (!value) return null;

  try {
    const url = new URL(value);
    const code = url.searchParams.get("code") ?? undefined;
    if (code) {
      return { code, state: url.searchParams.get("state") ?? expectedState };
    }
  } catch {
    // not a URL
  }

  if (value.includes("#")) {
    const [code, state] = value.split("#", 2);
    if (code) return { code, state: state || expectedState };
  }

  if (value.includes("code=")) {
    const params = new URLSearchParams(value);
    const code = params.get("code") ?? undefined;
    if (code) return { code, state: params.get("state") ?? expectedState };
  }

  if (/^[A-Za-z0-9_\-]+$/.test(value)) {
    return { code: value, state: expectedState };
  }

  return null;
}
