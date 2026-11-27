import { describe, expect, it } from "vitest";

import { credentialsSchema } from "~/lib/validation/auth";

describe("credentialsSchema", () => {
  it("trims and lowercases a valid email, keeps the password as-is", () => {
    const result = credentialsSchema.safeParse({
      email: "  Test@Example.com ",
      password: "a-real-password",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        email: "test@example.com",
        password: "a-real-password",
      });
    }
  });

  it("rejects an invalid email", () => {
    const result = credentialsSchema.safeParse({
      email: "not-an-email",
      password: "a-real-password",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a password shorter than 8 characters", () => {
    const result = credentialsSchema.safeParse({
      email: "test@example.com",
      password: "short",
    });
    expect(result.success).toBe(false);
  });
});
