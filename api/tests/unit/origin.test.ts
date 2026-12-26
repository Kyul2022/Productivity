import { describe, expect, it } from "vitest";
import { isAllowedOrigin } from "../../src/origin.js";

const publicOrigin = "http://127.0.0.1:8080";

describe("origin checks", () => {
  it("accepts the public origin and the localhost counterpart", () => {
    expect(isAllowedOrigin("http://127.0.0.1:8080", publicOrigin)).toBe(true);
    expect(isAllowedOrigin("http://localhost:8080", publicOrigin)).toBe(true);
  });

  it("rejects a missing origin, a null origin and a foreign origin", () => {
    expect(isAllowedOrigin(undefined, publicOrigin)).toBe(false);
    expect(isAllowedOrigin("null", publicOrigin)).toBe(false);
    expect(isAllowedOrigin("http://evil.example", publicOrigin)).toBe(false);
    expect(isAllowedOrigin("http://localhost:8082", publicOrigin)).toBe(false);
  });
});
