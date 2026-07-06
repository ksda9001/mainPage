import { describe, expect, it } from "vitest";
import {
  deriveDomain,
  filterAndSortSites,
  normalizeSiteInput,
  type Site
} from "./site";

describe("site validation", () => {
  it("normalizes valid site input for persistence", () => {
    const result = normalizeSiteInput({
      title: " Fluent 2 ",
      url: "https://fluent2.microsoft.design/",
      description: "Microsoft Fluent 2 design system documentation.",
      category: "Design",
      tags: [" design ", "UI", ""],
      logoUrl: "",
      screenshotUrl: "https://example.com/screen.png",
      status: "published",
      featured: true,
      sortOrder: 12
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.title).toBe("Fluent 2");
      expect(result.data.tags).toEqual(["design", "UI"]);
      expect(result.data.featured).toBe(true);
      expect(result.data.sortOrder).toBe(12);
    }
  });

  it("rejects non-http urls", () => {
    const result = normalizeSiteInput({
      title: "Bad URL",
      url: "javascript:alert(1)",
      description: "This should not be accepted by the portal.",
      category: "Security"
    });

    expect(result.success).toBe(false);
  });

  it("derives a clean display domain", () => {
    expect(deriveDomain("https://www.example.com/path?q=1")).toBe("example.com");
  });
});

describe("site filtering", () => {
  const sites: Site[] = [
    {
      id: "1",
      title: "Cloudflare Workers",
      url: "https://workers.cloudflare.com",
      domain: "workers.cloudflare.com",
      description: "Deploy serverless applications globally.",
      category: "Developer Tools",
      tags: ["edge", "serverless"],
      logoUrl: "",
      screenshotUrl: "",
      status: "published",
      featured: true,
      sortOrder: 20,
      createdAt: "2026-07-01T00:00:00.000Z",
      updatedAt: "2026-07-01T00:00:00.000Z"
    },
    {
      id: "2",
      title: "Fluent 2",
      url: "https://fluent2.microsoft.design",
      domain: "fluent2.microsoft.design",
      description: "Design language for Microsoft products.",
      category: "Design",
      tags: ["ui"],
      logoUrl: "",
      screenshotUrl: "",
      status: "published",
      featured: false,
      sortOrder: 10,
      createdAt: "2026-07-02T00:00:00.000Z",
      updatedAt: "2026-07-02T00:00:00.000Z"
    }
  ];

  it("filters by search and category while keeping featured entries first", () => {
    const result = filterAndSortSites(sites, { query: "deploy", category: "all" });

    expect(result.map((site) => site.id)).toEqual(["1"]);
  });

  it("sorts featured entries before lower sort order entries", () => {
    const result = filterAndSortSites(sites, { query: "", category: "all" });

    expect(result.map((site) => site.id)).toEqual(["1", "2"]);
  });
});

