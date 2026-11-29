import { describe, expect, it } from "vitest";

import { stringifyContent } from "~/lib/ai/chat";

describe("stringifyContent", () => {
  it("returns a plain string unchanged", () => {
    expect(stringifyContent("hello")).toBe("hello");
  });

  it("joins text parts from a content-block array", () => {
    expect(
      stringifyContent([
        { type: "text", text: "Hello, " },
        { type: "text", text: "world." },
      ]),
    ).toBe("Hello, world.");
  });

  it("skips non-text parts in a content-block array", () => {
    expect(
      stringifyContent([
        { type: "text", text: "kept" },
        { type: "image", source: {} },
      ]),
    ).toBe("kept");
  });

  it("returns an empty string for unrecognized content shapes", () => {
    expect(stringifyContent(null)).toBe("");
    expect(stringifyContent(undefined)).toBe("");
    expect(stringifyContent(42)).toBe("");
  });
});
