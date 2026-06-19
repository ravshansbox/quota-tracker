import { describe, expect, it } from "vitest";
import { decodeJwtClaims } from "./parse-jwt";

function tokenWithPayload(payload: string): string {
  return `header.${payload}.signature`;
}

describe("decodeJwtClaims", () => {
  it("decodes base64url JWT payloads with URL-safe characters and without padding", () => {
    const claims = decodeJwtClaims(tokenWithPayload("eyJ2Ijoi4KC-In0"));

    expect(claims).toEqual({ v: "࠾" });
  });

  it("returns null for invalid tokens", () => {
    expect(decodeJwtClaims("not-a-jwt")).toBeNull();
  });
});
