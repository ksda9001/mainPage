export interface AuthSecrets {
  ADMIN_PASSWORD?: string;
  ADMIN_PASSWORD_HASH?: string;
}

export interface SessionPayload {
  sub: string;
  exp: number;
}

const encoder = new TextEncoder();
const cookieName = "mainpage_session";

export async function verifyAdminPassword(password: string, secrets: AuthSecrets): Promise<boolean> {
  if (secrets.ADMIN_PASSWORD_HASH) {
    const passwordHash = await sha256Hex(password);
    return timingSafeEqual(passwordHash, secrets.ADMIN_PASSWORD_HASH.trim().toLowerCase());
  }

  if (secrets.ADMIN_PASSWORD) {
    return timingSafeEqual(password, secrets.ADMIN_PASSWORD);
  }

  return false;
}

export async function createSessionCookie(
  subject: string,
  sessionSecret: string,
  maxAgeSeconds = 60 * 60 * 24 * 7
): Promise<string> {
  const payload: SessionPayload = {
    sub: subject,
    exp: Math.floor(Date.now() / 1000) + maxAgeSeconds
  };
  const encodedPayload = base64UrlEncode(encoder.encode(JSON.stringify(payload)));
  const signature = await sign(encodedPayload, sessionSecret);
  const secure = "Secure";

  return [
    `${cookieName}=${encodedPayload}.${signature}`,
    "Path=/",
    "HttpOnly",
    secure,
    "SameSite=Lax",
    `Max-Age=${Math.max(0, maxAgeSeconds)}`
  ].join("; ");
}

export function clearSessionCookie(): string {
  return `${cookieName}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

export async function readSessionCookie(
  cookieHeader: string | null | undefined,
  sessionSecret: string,
  nowMs = Date.now()
): Promise<SessionPayload | null> {
  const cookies = parseCookies(cookieHeader ?? "");
  const token = cookies.get(cookieName);
  if (!token) {
    return null;
  }

  const [encodedPayload, signature] = token.split(".");
  if (!encodedPayload || !signature) {
    return null;
  }

  const expectedSignature = await sign(encodedPayload, sessionSecret);
  if (!timingSafeEqual(signature, expectedSignature)) {
    return null;
  }

  try {
    const payload = JSON.parse(new TextDecoder().decode(base64UrlDecode(encodedPayload))) as SessionPayload;
    if (!payload.sub || typeof payload.exp !== "number") {
      return null;
    }

    if (payload.exp <= Math.floor(nowMs / 1000)) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export function parseCookies(cookieHeader: string): Map<string, string> {
  const cookies = new Map<string, string>();

  for (const part of cookieHeader.split(";")) {
    const [name, ...valueParts] = part.trim().split("=");
    if (!name || valueParts.length === 0) {
      continue;
    }
    cookies.set(name, valueParts.join("="));
  }

  return cookies;
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function sign(value: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return base64UrlEncode(new Uint8Array(signature));
}

function timingSafeEqual(left: string, right: string): boolean {
  const leftBytes = encoder.encode(left);
  const rightBytes = encoder.encode(right);
  const length = Math.max(leftBytes.length, rightBytes.length);
  let diff = leftBytes.length ^ rightBytes.length;

  for (let index = 0; index < length; index += 1) {
    diff |= (leftBytes[index] ?? 0) ^ (rightBytes[index] ?? 0);
  }

  return diff === 0;
}

function base64UrlEncode(bytes: Uint8Array): string {
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join("");
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function base64UrlDecode(value: string): Uint8Array {
  const base64 = value.replaceAll("-", "+").replaceAll("_", "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  return Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
}

