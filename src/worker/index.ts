import { normalizeSiteInput } from "../shared/site";
import {
  clearSessionCookie,
  createSessionCookie,
  readSessionCookie,
  verifyAdminPassword
} from "./auth";
import { createSite, deleteSite, listSites, updateSite } from "./site-repository";

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  ADMIN_USERNAME?: string;
  ADMIN_PASSWORD?: string;
  ADMIN_PASSWORD_HASH?: string;
  SESSION_SECRET?: string;
}

const worker: ExportedHandler<Env> = {
  async fetch(request, env) {
    return handleRequest(request, env);
  }
};

export default worker;

export async function handleRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);

  try {
    if (url.pathname.startsWith("/api/")) {
      return withSecurityHeaders(await handleApi(request, env, url));
    }

    return withSecurityHeaders(await env.ASSETS.fetch(request));
  } catch (error) {
    console.error(error);
    return json({ error: "服务器暂时无法处理请求" }, 500);
  }
}

async function handleApi(request: Request, env: Env, url: URL): Promise<Response> {
  const path = url.pathname;

  if (path === "/api/sites" && request.method === "GET") {
    const sites = await listSites(env.DB);
    return json({ sites });
  }

  if (path === "/api/auth/login" && request.method === "POST") {
    return handleLogin(request, env);
  }

  if (path === "/api/auth/logout" && request.method === "POST") {
    return json({ ok: true }, 200, { "Set-Cookie": clearSessionCookie() });
  }

  if (path === "/api/auth/session" && request.method === "GET") {
    const session = await getSession(request, env);
    return json({
      authenticated: Boolean(session),
      user: session ? { username: session.sub } : null
    });
  }

  if (path === "/api/admin/sites" && request.method === "GET") {
    const denied = await requireAdmin(request, env);
    if (denied) {
      return denied;
    }
    const sites = await listSites(env.DB, { includeDrafts: true });
    return json({ sites });
  }

  if (path === "/api/admin/sites" && request.method === "POST") {
    const denied = await requireAdmin(request, env);
    if (denied) {
      return denied;
    }
    const input = await parseAndValidateSite(request);
    if (!input.success) {
      return json({ error: "表单内容无效", details: input.errors }, 400);
    }
    const site = await createSite(env.DB, input.data);
    return json({ site }, 201);
  }

  const adminSiteMatch = path.match(/^\/api\/admin\/sites\/([^/]+)$/);
  if (adminSiteMatch && request.method === "PUT") {
    const denied = await requireAdmin(request, env);
    if (denied) {
      return denied;
    }
    const input = await parseAndValidateSite(request);
    if (!input.success) {
      return json({ error: "表单内容无效", details: input.errors }, 400);
    }
    const site = await updateSite(env.DB, decodeURIComponent(adminSiteMatch[1]), input.data);
    return site ? json({ site }) : json({ error: "网站条目不存在" }, 404);
  }

  if (adminSiteMatch && request.method === "DELETE") {
    const denied = await requireAdmin(request, env);
    if (denied) {
      return denied;
    }
    const deleted = await deleteSite(env.DB, decodeURIComponent(adminSiteMatch[1]));
    return deleted ? json({ ok: true }) : json({ error: "网站条目不存在" }, 404);
  }

  return json({ error: "接口不存在" }, 404);
}

async function handleLogin(request: Request, env: Env): Promise<Response> {
  if (!env.SESSION_SECRET) {
    return json({ error: "SESSION_SECRET 尚未配置" }, 500);
  }

  const body = await readJson(request);
  const username = typeof body?.username === "string" ? body.username.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const expectedUsername = env.ADMIN_USERNAME || "admin";

  if (username !== expectedUsername || !(await verifyAdminPassword(password, env))) {
    return json({ error: "用户名或密码不正确" }, 401);
  }

  const cookie = await createSessionCookie(expectedUsername, env.SESSION_SECRET);
  return json({ ok: true, user: { username: expectedUsername } }, 200, { "Set-Cookie": cookie });
}

async function parseAndValidateSite(request: Request) {
  const body = await readJson(request);
  return normalizeSiteInput(body);
}

async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json();
    return typeof body === "object" && body !== null ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

async function requireAdmin(request: Request, env: Env): Promise<Response | null> {
  const session = await getSession(request, env);
  return session ? null : json({ error: "需要登录后操作" }, 401);
}

async function getSession(request: Request, env: Env) {
  if (!env.SESSION_SECRET) {
    return null;
  }

  const session = await readSessionCookie(request.headers.get("Cookie"), env.SESSION_SECRET);
  if (!session || session.sub !== (env.ADMIN_USERNAME || "admin")) {
    return null;
  }

  return session;
}

function json(body: unknown, status = 200, initHeaders: HeadersInit = {}): Response {
  const headers = new Headers(initHeaders);
  headers.set("Content-Type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(body), { status, headers });
}

function withSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

