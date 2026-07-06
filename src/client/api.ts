import type { Site, SiteInput } from "../shared/site";

export interface SessionResponse {
  authenticated: boolean;
  user: { username: string } | null;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly details: string[] = []
  ) {
    super(message);
  }
}

export const api = {
  async listSites(): Promise<Site[]> {
    const body = await request<{ sites: Site[] }>("/api/sites");
    return body.sites;
  },

  async listAdminSites(): Promise<Site[]> {
    const body = await request<{ sites: Site[] }>("/api/admin/sites");
    return body.sites;
  },

  async session(): Promise<SessionResponse> {
    return request<SessionResponse>("/api/auth/session");
  },

  async login(username: string, password: string): Promise<SessionResponse> {
    const body = await request<{ user: { username: string } }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password })
    });
    return { authenticated: true, user: body.user };
  },

  async logout(): Promise<void> {
    await request("/api/auth/logout", { method: "POST" });
  },

  async createSite(input: SiteInput): Promise<Site> {
    const body = await request<{ site: Site }>("/api/admin/sites", {
      method: "POST",
      body: JSON.stringify(input)
    });
    return body.site;
  },

  async updateSite(id: string, input: SiteInput): Promise<Site> {
    const body = await request<{ site: Site }>(`/api/admin/sites/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(input)
    });
    return body.site;
  },

  async deleteSite(id: string): Promise<void> {
    await request(`/api/admin/sites/${encodeURIComponent(id)}`, { method: "DELETE" });
  }
};

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(path, {
    ...init,
    credentials: "same-origin",
    headers
  });

  const body = (await response.json().catch(() => null)) as
    | { error?: string; details?: string[] }
    | T
    | null;

  if (!response.ok) {
    const errorBody = isRecord(body) ? body : {};
    const message = typeof errorBody.error === "string" ? errorBody.error : "请求失败";
    const details = Array.isArray(errorBody.details) ? errorBody.details.filter(isString) : [];
    throw new ApiError(message, response.status, details);
  }

  return body as T;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}
