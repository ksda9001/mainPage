import { deriveDomain, type Site, type SiteInput, type SiteStatus } from "../shared/site";

interface SiteRow {
  id: string;
  title: string;
  url: string;
  domain: string;
  description: string;
  category: string;
  tags: string;
  logo_url: string;
  screenshot_url: string;
  status: SiteStatus;
  featured: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export async function listSites(db: D1Database, options: { includeDrafts?: boolean } = {}): Promise<Site[]> {
  const statement = options.includeDrafts
    ? db.prepare(
        `SELECT id, title, url, domain, description, category, tags, logo_url, screenshot_url, status,
          featured, sort_order, created_at, updated_at
         FROM sites
         ORDER BY featured DESC, sort_order ASC, updated_at DESC`
      )
    : db
        .prepare(
          `SELECT id, title, url, domain, description, category, tags, logo_url, screenshot_url, status,
            featured, sort_order, created_at, updated_at
           FROM sites
           WHERE status = ?
           ORDER BY featured DESC, sort_order ASC, updated_at DESC`
        )
        .bind("published");

  const result = await statement.all<SiteRow>();
  return (result.results ?? []).map(rowToSite);
}

export async function getSite(db: D1Database, id: string): Promise<Site | null> {
  const row = await db
    .prepare(
      `SELECT id, title, url, domain, description, category, tags, logo_url, screenshot_url, status,
        featured, sort_order, created_at, updated_at
       FROM sites
       WHERE id = ?`
    )
    .bind(id)
    .first<SiteRow>();

  return row ? rowToSite(row) : null;
}

export async function createSite(db: D1Database, input: SiteInput): Promise<Site> {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const domain = deriveDomain(input.url);

  await db
    .prepare(
      `INSERT INTO sites (
        id, title, url, domain, description, category, tags, logo_url, screenshot_url,
        status, featured, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      input.title,
      input.url,
      domain,
      input.description,
      input.category,
      JSON.stringify(input.tags),
      input.logoUrl,
      input.screenshotUrl,
      input.status,
      input.featured ? 1 : 0,
      input.sortOrder,
      now,
      now
    )
    .run();

  const created = await getSite(db, id);
  if (!created) {
    throw new Error("Created site could not be loaded");
  }
  return created;
}

export async function updateSite(db: D1Database, id: string, input: SiteInput): Promise<Site | null> {
  const existing = await getSite(db, id);
  if (!existing) {
    return null;
  }

  const now = new Date().toISOString();
  await db
    .prepare(
      `UPDATE sites
       SET title = ?, url = ?, domain = ?, description = ?, category = ?, tags = ?, logo_url = ?,
         screenshot_url = ?, status = ?, featured = ?, sort_order = ?, updated_at = ?
       WHERE id = ?`
    )
    .bind(
      input.title,
      input.url,
      deriveDomain(input.url),
      input.description,
      input.category,
      JSON.stringify(input.tags),
      input.logoUrl,
      input.screenshotUrl,
      input.status,
      input.featured ? 1 : 0,
      input.sortOrder,
      now,
      id
    )
    .run();

  return getSite(db, id);
}

export async function deleteSite(db: D1Database, id: string): Promise<boolean> {
  const existing = await getSite(db, id);
  if (!existing) {
    return false;
  }

  await db.prepare("DELETE FROM sites WHERE id = ?").bind(id).run();
  return true;
}

export function rowToSite(row: SiteRow): Site {
  return {
    id: row.id,
    title: row.title,
    url: row.url,
    domain: row.domain,
    description: row.description,
    category: row.category,
    tags: parseTags(row.tags),
    logoUrl: row.logo_url ?? "",
    screenshotUrl: row.screenshot_url ?? "",
    status: row.status,
    featured: Boolean(row.featured),
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function parseTags(tags: string): string[] {
  try {
    const value = JSON.parse(tags);
    return Array.isArray(value) ? value.filter((tag): tag is string => typeof tag === "string") : [];
  } catch {
    return [];
  }
}

