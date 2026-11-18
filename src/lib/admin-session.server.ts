// Password-only Admin login uses one server-encrypted session tied to the
// existing, uniquely assigned administrator. No new user identity is created.
import { useSession } from "@tanstack/react-start/server";

type AdminSession = { unlocked?: boolean; ownerId?: string };

function sessionConfig() {
  const secret = process.env["SESSION_SECRET"];
  if (!secret || secret.length < 32) throw new Error("Admin session encryption is not configured");
  return {
    password: secret,
    name: "payflow_admin_session",
    maxAge: 60 * 60 * 8,
    cookie: { httpOnly: true, secure: true, sameSite: "strict" as const, path: "/" },
  };
}

async function hashPassword(password: string): Promise<ArrayBuffer> {
  return crypto.subtle.digest("SHA-256", toArrayBuffer(new TextEncoder().encode(password)));
}

function hashesMatch(input: ArrayBuffer, expected: ArrayBuffer): boolean {
  const left = new Uint8Array(input);
  const right = new Uint8Array(expected);
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) difference |= left[index] ^ right[index];
  return difference === 0;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

export async function issueAdminSession(password: string): Promise<boolean> {
  if (password.length > 256) return false;
  const expected = process.env["ADMIN_PASSWORD"];
  if (!expected) throw new Error("Admin password is not configured");
  const inputHash = await hashPassword(password);
  const expectedHash = await hashPassword(expected);
  const matches = hashesMatch(inputHash, expectedHash);
  if (!matches) return false;
  const ownerId = await lookupConfiguredAdminId();
  if (!ownerId) return false;
  const session = await useSession<AdminSession>(sessionConfig());
  await session.update({ unlocked: true, ownerId });
  return true;
}

async function lookupConfiguredAdminId(): Promise<string | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("user_roles").select("user_id").eq("role", "admin").limit(2);
  if (error) throw new Error("Unable to verify administrator access");
  if (!data || data.length !== 1) return null;
  return data[0]?.user_id ?? null;
}

async function isAssignedAdmin(userId: string): Promise<boolean> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle();
  if (error) throw new Error("Unable to verify administrator access");
  return data?.role === "admin";
}

export async function hasValidAdminSession(): Promise<boolean> {
  const session = await useSession<AdminSession>(sessionConfig());
  if (session.data.unlocked !== true || typeof session.data.ownerId !== "string") return false;
  return await isAssignedAdmin(session.data.ownerId);
}

export async function isSignedIn(): Promise<boolean> {
  return await hasValidAdminSession();
}

export async function clearAdminSession(): Promise<void> {
  const session = await useSession<AdminSession>(sessionConfig());
  await session.clear();
}
