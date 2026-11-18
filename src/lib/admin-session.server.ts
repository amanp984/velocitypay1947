// Server-only role lookup. The user identity comes from Supabase's verified
// bearer token plus a separately signed password session; neither is sufficient alone.
import type { Database } from "@/integrations/supabase/types";
import { createClient } from "@supabase/supabase-js";
import { getRequest, getRequestHeader } from "@tanstack/react-start/server";
import { isAdminAuthorized } from "./admin-access";

function createServerSupabase(token: string) {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Admin authorization is not configured");

  return createClient<Database>(url, key, {
    global: {
      fetch: (input, init) => {
        const headers = new Headers(
          typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
        );
        if (init?.headers) new Headers(init.headers).forEach((value, name) => headers.set(name, value));
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        headers.set("Authorization", `Bearer ${token}`);
        return fetch(input, { ...init, headers });
      },
    },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
}

async function getAdminUserId(): Promise<string | null> {
  const request = getRequest();
  const authorization = request?.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return null;

  const token = authorization.slice("Bearer ".length);
  if (!token || token.split(".").length !== 3) return null;

  const supabase = createServerSupabase(token);
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
  const userId = claimsData?.claims?.sub;
  if (claimsError || typeof userId !== "string") {
    console.warn("[admin-auth] bearer token was rejected by auth claim verification", claimsError?.code ?? "missing subject");
    return null;
  }

  const { data: role, error } = await supabase.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle();
  if (error) {
    console.error("[admin-auth] administrator role lookup failed", error.code, error.message);
    throw new Error("Unable to verify administrator access");
  }
  return isAdminAuthorized(role?.role === "admin") ? userId : null;
}

export async function isAdmin(): Promise<boolean> {
  return (await getAdminUserId()) !== null;
}

function base64UrlEncode(value: Uint8Array): string {
  let binary = "";
  for (const byte of value) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function base64UrlDecode(value: string): Uint8Array {
  const normalized = value.replaceAll("-", "+").replaceAll("_", "/");
  const binary = atob(normalized + "=".repeat((4 - (normalized.length % 4)) % 4));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function sessionKey(): Promise<CryptoKey> {
  const secret = process.env["SESSION_SECRET"];
  if (!secret || secret.length < 32) throw new Error("Admin session signing is not configured");
  return crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

async function signSession(userId: string): Promise<string> {
  const payload = base64UrlEncode(new TextEncoder().encode(JSON.stringify({ sub: userId, exp: Date.now() + 8 * 60 * 60 * 1000 })));
  const signature = await crypto.subtle.sign("HMAC", await sessionKey(), new TextEncoder().encode(payload));
  return `${payload}.${base64UrlEncode(new Uint8Array(signature))}`;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

export async function issueAdminSession(password: string): Promise<boolean> {
  const userId = await getAdminUserId();
  const expected = process.env["ADMIN_PASSWORD"];
  if (!userId || !expected || password.length > 256) return false;
  let mismatch = password.length ^ expected.length;
  const maxLength = Math.max(password.length, expected.length);
  for (let index = 0; index < maxLength; index += 1) {
    mismatch |= (password.charCodeAt(index) || 0) ^ (expected.charCodeAt(index) || 0);
  }
  if (mismatch !== 0) return false;
  const cookie = `payflow_admin_session=${await signSession(userId)}; Path=/; Max-Age=28800; HttpOnly; Secure; SameSite=Strict`;
  const { setResponseHeader } = await import("@tanstack/react-start/server");
  setResponseHeader("Set-Cookie", cookie);
  return true;
}

export async function hasValidAdminSession(): Promise<boolean> {
  const userId = await getAdminUserId();
  if (!userId) return false;
  const cookies = getRequestHeader("cookie") ?? "";
  const sessionToken = cookies.split(";").map((entry) => entry.trim()).find((entry) => entry.startsWith("payflow_admin_session="))?.slice("payflow_admin_session=".length);
  if (!sessionToken) return false;
  const [payload, signature, extra] = sessionToken.split(".");
  if (!payload || !signature || extra !== undefined) return false;
  try {
    const valid = await crypto.subtle.verify("HMAC", await sessionKey(), toArrayBuffer(base64UrlDecode(signature)), toArrayBuffer(new TextEncoder().encode(payload)));
    if (!valid) return false;
    const data = JSON.parse(new TextDecoder().decode(base64UrlDecode(payload))) as { sub?: unknown; exp?: unknown };
    return data.sub === userId && typeof data.exp === "number" && data.exp > Date.now();
  } catch {
    return false;
  }
}

export async function isSignedIn(): Promise<boolean> {
  return (await getAdminUserId()) !== null;
}

export async function clearAdminSession(): Promise<void> {
  const { setResponseHeader } = await import("@tanstack/react-start/server");
  setResponseHeader("Set-Cookie", "payflow_admin_session=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict");
}
