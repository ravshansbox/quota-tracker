import { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { Browser } from "@capacitor/browser";
import { App as CapacitorApp } from "@capacitor/app";
import { QuotaCard } from "../components/QuotaCard";
import { SignInCard } from "../components/SignInCard";
import { PasteCodeDialog } from "../components/PasteCodeDialog";
import { cardStates, pasteDialog, initialiseFromStorage } from "../state";
import { fetchQuota } from "../api";
import { generatePKCE } from "../auth/pkce";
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

async function handleSignIn(provider: Provider) {
  const { verifier, challenge } = await generatePKCE();
  setPendingVerifier(provider, verifier);
  const url =
    provider === "anthropic"
      ? buildAnthropicAuthorizeUrl(challenge, verifier)
      : buildCodexAuthorizeUrl(challenge, verifier);
  pasteDialog.value = { provider, verifier, authorizeUrl: url };
  await Browser.open({ url });
}

async function handlePasteSubmit(pastedValue: string) {
  const dialog = pasteDialog.value;
  if (!dialog) return;
  const expected = takePendingVerifier(dialog.provider);
  if (!expected) {
    throw new Error("Sign-in session expired. Please try again.");
  }
  const parsed = parsePastedRedirect(pastedValue, expected);
  if (!parsed) {
    throw new Error("Couldn't find a code in that. Paste the full address-bar URL or just the code.");
  }
  const creds =
    dialog.provider === "anthropic"
      ? await exchangeAnthropicCode(parsed.code, parsed.state, expected)
      : await exchangeCodexCode(parsed.code, expected);
  await saveCredentials(dialog.provider, creds);
  pasteDialog.value = null;
  await refreshProvider(dialog.provider);
}

function handlePasteCancel() {
  const dialog = pasteDialog.value;
  if (dialog) clearPendingVerifier(dialog.provider);
  pasteDialog.value = null;
}

async function handleLongPressTitle(provider: Provider) {
  await clearCredentials(provider);
  cardStates.value = { ...cardStates.value, [provider]: { kind: "not-connected" } };
}

export function HomeScreen(): JSX.Element {
  useEffect(() => {
    (async () => {
      await initialiseFromStorage();
      await Promise.all(PROVIDERS.map(refreshProvider));
    })();

    const resumeSub = CapacitorApp.addListener("resume", () => {
      Promise.all(PROVIDERS.map(refreshProvider));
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
              onSignIn={() => handleSignIn(provider)}
            />
          );
        }
        return (
          <QuotaCard
            key={provider}
            provider={provider}
            state={state}
            onRefresh={() => refreshProvider(provider)}
            onLongPressTitle={() => handleLongPressTitle(provider)}
          />
        );
      })}
      <button class="refresh-all" onClick={() => Promise.all(PROVIDERS.map(refreshProvider))}>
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
