import { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { AppLauncher } from "@capacitor/app-launcher";
import { App as CapacitorApp } from "@capacitor/app";
import { QuotaCard } from "../components/QuotaCard";
import { SignInCard } from "../components/SignInCard";
import { PasteCodeDialog } from "../components/PasteCodeDialog";
import { cardStates, pasteDialog, initialiseFromStorage } from "../state";
import { fetchQuota } from "../api";
import { generateOAuthState, generatePKCE } from "../auth/pkce";
import { buildAnthropicAuthorizeUrl, exchangeAnthropicCode } from "../auth/anthropic";
import { buildCodexAuthorizeUrl, exchangeCodexCode } from "../auth/codex";
import { parsePastedRedirect } from "../auth/parse-redirect";
import { setPendingVerifier, takePendingVerifier, clearPendingVerifier } from "../auth/pending";
import { saveCredentials, clearCredentials } from "../storage/credentials";
import { PROVIDERS, type Provider } from "../types";

function friendlyError(err: unknown): string {
  if (!(err instanceof Error)) return "Something went wrong";
  const msg = err.message;
  if (/network|fetch/i.test(msg)) return "Network error. Check your connection.";
  if (/401|invalid/i.test(msg)) return "Sign-in expired. Please sign in again.";
  if (/timeout/i.test(msg)) return "Request timed out.";
  return msg;
}

async function refreshProvider(provider: Provider) {
  cardStates.value = { ...cardStates.value, [provider]: { kind: "loading" } };
  try {
    const snapshot = await fetchQuota(provider);
    cardStates.value = { ...cardStates.value, [provider]: { kind: "loaded", snapshot } };
  } catch (err) {
    if (err instanceof Error && /not connected/i.test(err.message)) {
      cardStates.value = { ...cardStates.value, [provider]: { kind: "not-connected" } };
      return;
    }
    const previous = cardStates.value[provider];
    const snapshot = previous.kind === "loaded" ? previous.snapshot : null;
    cardStates.value = {
      ...cardStates.value,
      [provider]: { kind: "error", snapshot, message: friendlyError(err) },
    };
  }
}

async function openSignInUrl(url: string) {
  const result = await AppLauncher.openUrl({ url });
  if (!result.completed) {
    throw new Error("Couldn't open the external browser.");
  }
}

async function handleSignIn(provider: Provider) {
  const { verifier, challenge } = await generatePKCE();
  const state = generateOAuthState();
  setPendingVerifier(provider, { verifier, state });
  const url =
    provider === "anthropic"
      ? buildAnthropicAuthorizeUrl(challenge, state)
      : buildCodexAuthorizeUrl(challenge, state);
  pasteDialog.value = { provider, authorizeUrl: url };
  await openSignInUrl(url);
}

async function handlePasteSubmit(pastedValue: string) {
  const dialog = pasteDialog.value;
  if (!dialog) return;
  const expected = takePendingVerifier(dialog.provider);
  if (!expected) {
    throw new Error("Sign-in session expired. Please try again.");
  }
  const parsed = parsePastedRedirect(pastedValue, expected.state);
  if (!parsed) {
    throw new Error("Couldn't find a code in that. Paste the full address-bar URL or just the code.");
  }
  if (parsed.state !== expected.state) {
    throw new Error("Sign-in state didn't match. Please start sign-in again.");
  }
  const creds =
    dialog.provider === "anthropic"
      ? await exchangeAnthropicCode(parsed.code, parsed.state, expected.verifier)
      : await exchangeCodexCode(parsed.code, expected.verifier);
  await saveCredentials(dialog.provider, creds);
  pasteDialog.value = null;
  await refreshProvider(dialog.provider);
}

function handlePasteCancel() {
  const dialog = pasteDialog.value;
  if (dialog) clearPendingVerifier(dialog.provider);
  pasteDialog.value = null;
}

async function handleSignOut(provider: Provider) {
  if (!confirm(`Sign out of ${provider}?`)) return;
  await clearCredentials(provider);
  cardStates.value = { ...cardStates.value, [provider]: { kind: "not-connected" } };
}

export function HomeScreen(): JSX.Element {
  const [signInErrors, setSignInErrors] = useState<Record<Provider, string | null>>({
    anthropic: null,
    "openai-codex": null,
  });

  async function signIn(provider: Provider) {
    setSignInErrors((current) => ({ ...current, [provider]: null }));
    try {
      await handleSignIn(provider);
    } catch (err) {
      setSignInErrors((current) => ({ ...current, [provider]: friendlyError(err) }));
    }
  }

  async function refreshAll() {
    await Promise.all(PROVIDERS.map(refreshProvider));
  }

  useEffect(() => {
    (async () => {
      try {
        await initialiseFromStorage();
        await refreshAll();
      } catch (err) {
        const message = friendlyError(err);
        cardStates.value = {
          anthropic: { kind: "error", snapshot: null, message },
          "openai-codex": { kind: "error", snapshot: null, message },
        };
      }
    })();

    const resumeSub = CapacitorApp.addListener("resume", () => {
      refreshAll();
    });

    return () => {
      resumeSub.then((s) => s.remove());
    };
  }, []);

  return (
    <main>
      <h1 class="app-title">Quota Tracker</h1>
      {PROVIDERS.map((provider) => {
        const state = cardStates.value[provider];
        if (state.kind === "not-connected") {
          return (
            <SignInCard
              key={provider}
              provider={provider}
              error={signInErrors[provider]}
              onSignIn={() => signIn(provider)}
            />
          );
        }
        return (
          <QuotaCard
            key={provider}
            provider={provider}
            state={state}
            onRefresh={() => refreshProvider(provider)}
            onSignOut={() => handleSignOut(provider)}
          />
        );
      })}
      <button class="refresh-all" onClick={refreshAll}>
        Refresh all
      </button>
      {pasteDialog.value && (
        <PasteCodeDialog
          provider={pasteDialog.value.provider}
          onSubmit={handlePasteSubmit}
          onCancel={handlePasteCancel}
        />
      )}
    </main>
  );
}
