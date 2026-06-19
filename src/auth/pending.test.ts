import { describe, expect, it } from "vitest";
import { clearPendingVerifier, setPendingVerifier, takePendingVerifier } from "./pending";

describe("pending OAuth sessions", () => {
  it("stores verifier and state separately and consumes them once", () => {
    setPendingVerifier("anthropic", { verifier: "verifier-secret", state: "state-public" });

    expect(takePendingVerifier("anthropic")).toEqual({ verifier: "verifier-secret", state: "state-public" });
    expect(takePendingVerifier("anthropic")).toBeUndefined();
  });

  it("clears pending sessions", () => {
    setPendingVerifier("openai-codex", { verifier: "verifier", state: "state" });
    clearPendingVerifier("openai-codex");

    expect(takePendingVerifier("openai-codex")).toBeUndefined();
  });
});
