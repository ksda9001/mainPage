import { describe, expect, it } from "vitest";
import {
  clearSessionCookie,
  createSessionCookie,
  readSessionCookie,
  verifyAdminPassword
} from "./auth";

describe("admin password verification", () => {
  it("accepts a matching plain password secret", async () => {
    await expect(
      verifyAdminPassword("correct horse", { ADMIN_PASSWORD: "correct horse" })
    ).resolves.toBe(true);
  });

  it("rejects an incorrect password", async () => {
    await expect(
      verifyAdminPassword("wrong", { ADMIN_PASSWORD: "correct horse" })
    ).resolves.toBe(false);
  });
});

describe("session cookies", () => {
  const secret = "this-is-a-long-session-secret-for-tests";

  it("creates and verifies a signed HttpOnly session cookie", async () => {
    const cookie = await createSessionCookie("admin", secret, 60);
    const session = await readSessionCookie(cookie, secret, Date.now());

    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(session?.sub).toBe("admin");
  });

  it("rejects expired session cookies", async () => {
    const cookie = await createSessionCookie("admin", secret, -1);
    const session = await readSessionCookie(cookie, secret, Date.now());

    expect(session).toBeNull();
  });

  it("clears the session cookie", () => {
    expect(clearSessionCookie()).toContain("Max-Age=0");
  });
});

