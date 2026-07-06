import { describe, expect, it } from "vitest";
import { handleRequest, type Env } from "./index";

describe("worker api", () => {
  it("returns only published sites from the public listing", async () => {
    const response = await handleRequest(new Request("https://mainpage.test/api/sites"), createEnv());
    const body = (await response.json()) as { sites: Array<{ title: string }> };

    expect(response.status).toBe(200);
    expect(body.sites.map((site) => site.title)).toEqual(["Published Site"]);
  });

  it("rejects admin writes without a valid session", async () => {
    const response = await handleRequest(
      new Request("https://mainpage.test/api/admin/sites", {
        method: "POST",
        body: JSON.stringify({ title: "Nope" })
      }),
      createEnv()
    );

    expect(response.status).toBe(401);
  });

  it("sets a signed session cookie for valid admin credentials", async () => {
    const response = await handleRequest(
      new Request("https://mainpage.test/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username: "admin", password: "passw0rd" })
      }),
      createEnv()
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Set-Cookie")).toContain("mainpage_session=");
  });
});

function createEnv(): Env {
  const now = "2026-07-06T00:00:00.000Z";
  const rows = [
    {
      id: "published",
      title: "Published Site",
      url: "https://published.example",
      domain: "published.example",
      description: "A published website entry for tests.",
      category: "Design",
      tags: '["ui"]',
      logo_url: "",
      screenshot_url: "",
      status: "published",
      featured: 1,
      sort_order: 10,
      created_at: now,
      updated_at: now
    },
    {
      id: "draft",
      title: "Draft Site",
      url: "https://draft.example",
      domain: "draft.example",
      description: "A draft website entry for tests.",
      category: "Design",
      tags: "[]",
      logo_url: "",
      screenshot_url: "",
      status: "draft",
      featured: 0,
      sort_order: 20,
      created_at: now,
      updated_at: now
    }
  ];

  return {
    DB: createFakeD1(rows),
    ASSETS: {
      fetch: async () => new Response("asset")
    },
    ADMIN_USERNAME: "admin",
    ADMIN_PASSWORD: "passw0rd",
    SESSION_SECRET: "this-is-a-long-session-secret-for-worker-tests"
  } as unknown as Env;
}

function createFakeD1(rows: Array<Record<string, unknown>>): D1Database {
  return {
    prepare(sql: string) {
      let bindings: unknown[] = [];
      const statement = {
        bind(...values: unknown[]) {
          bindings = values;
          return statement;
        },
        async all() {
          if (sql.includes("FROM sites") && bindings.includes("published")) {
            return { results: rows.filter((row) => row.status === "published") };
          }
          return { results: rows };
        },
        async first() {
          return rows[0] ?? null;
        },
        async run() {
          return { success: true, meta: {} };
        }
      };
      return statement;
    }
  } as unknown as D1Database;
}
