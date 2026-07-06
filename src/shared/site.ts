import { z } from "zod";

export const siteStatuses = ["draft", "published"] as const;
export type SiteStatus = (typeof siteStatuses)[number];

export const defaultCategories = [
  "Developer Tools",
  "Design",
  "AI",
  "Business",
  "Learning",
  "Media",
  "Community",
  "Other"
] as const;

const safeUrlSchema = z
  .string()
  .trim()
  .url("请输入完整 URL，例如 https://example.com")
  .refine((value) => {
    try {
      const url = new URL(value);
      return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password;
    } catch {
      return false;
    }
  }, "只支持 http 或 https URL");

const optionalSafeUrlSchema = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  safeUrlSchema.optional()
);

const tagsSchema = z
  .preprocess((value) => {
    if (Array.isArray(value)) {
      return value;
    }
    if (typeof value === "string") {
      return value.split(",");
    }
    return [];
  }, z.array(z.string()).default([]))
  .transform((tags) =>
    Array.from(
      new Set(
        tags
          .map((tag) => tag.trim())
          .filter(Boolean)
          .slice(0, 8)
      )
    )
  );

export const siteInputSchema = z.object({
  title: z.string().trim().min(2, "标题至少需要 2 个字符").max(90, "标题不能超过 90 个字符"),
  url: safeUrlSchema,
  description: z
    .string()
    .trim()
    .min(12, "介绍至少需要 12 个字符")
    .max(520, "介绍不能超过 520 个字符"),
  category: z.string().trim().min(1, "请选择或输入分类").max(40, "分类不能超过 40 个字符"),
  tags: tagsSchema,
  logoUrl: optionalSafeUrlSchema.transform((value) => value ?? ""),
  screenshotUrl: optionalSafeUrlSchema.transform((value) => value ?? ""),
  status: z.enum(siteStatuses).default("published"),
  featured: z.boolean().default(false),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(100)
});

export type SiteInput = z.infer<typeof siteInputSchema>;

export interface Site extends SiteInput {
  id: string;
  domain: string;
  createdAt: string;
  updatedAt: string;
}

export interface SiteFilter {
  query: string;
  category: string;
}

export type NormalizeSiteResult =
  | { success: true; data: SiteInput }
  | { success: false; errors: string[] };

export function normalizeSiteInput(input: unknown): NormalizeSiteResult {
  const result = siteInputSchema.safeParse(input);

  if (!result.success) {
    return {
      success: false,
      errors: result.error.issues.map((issue) => issue.message)
    };
  }

  return { success: true, data: result.data };
}

export function deriveDomain(rawUrl: string): string {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return host.startsWith("www.") ? host.slice(4) : host;
  } catch {
    return rawUrl;
  }
}

export function faviconUrl(rawUrl: string): string {
  const domain = deriveDomain(rawUrl);
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
}

export function filterAndSortSites(sites: Site[], filter: SiteFilter): Site[] {
  const query = filter.query.trim().toLowerCase();
  const category = filter.category.trim().toLowerCase();

  return sites
    .filter((site) => {
      const matchesCategory = category === "" || category === "all" || site.category.toLowerCase() === category;
      if (!matchesCategory) {
        return false;
      }

      if (!query) {
        return true;
      }

      const searchable = [
        site.title,
        site.domain,
        site.url,
        site.description,
        site.category,
        ...site.tags
      ]
        .join(" ")
        .toLowerCase();

      return searchable.includes(query);
    })
    .sort((left, right) => {
      if (left.featured !== right.featured) {
        return left.featured ? -1 : 1;
      }

      if (left.sortOrder !== right.sortOrder) {
        return left.sortOrder - right.sortOrder;
      }

      return left.title.localeCompare(right.title, "zh-CN");
    });
}

