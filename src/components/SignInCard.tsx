import { JSX } from "preact";
import type { Provider } from "../types";
import { PROVIDER_LABELS } from "../types";

interface Props {
  provider: Provider;
  onSignIn: () => void;
}

export function SignInCard({ provider, onSignIn }: Props): JSX.Element {
  return (
    <article class="card">
      <header class="card-title">{PROVIDER_LABELS[provider]}</header>
      <div class="card-body">
        <p class="muted">Not connected</p>
        <button onClick={onSignIn}>Sign in</button>
      </div>
    </article>
  );
}
