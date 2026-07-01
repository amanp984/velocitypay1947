import { createServerFn } from "@tanstack/react-start";

/**
 * Admin login: compares the typed password against the ADMIN_PASSWORD secret
 * with a timing-safe check. The password never reaches the client. On success
 * an encrypted session cookie is set; every admin write re-verifies it.
 */
export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator((data: { password: string }) => data)
  .handler(async ({ data }) => {
    const expected = process.env.ADMIN_PASSWORD;
    if (!expected) throw new Error("ADMIN_PASSWORD is not configured");

    const { createHash, timingSafeEqual } = await import("node:crypto");
    const a = createHash("sha256").update(String(data.password ?? ""), "utf8").digest();
    const b = createHash("sha256").update(expected, "utf8").digest();
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return { ok: false as const };
    }

    const { getAdminSession } = await import("./admin-session.server");
    const session = await getAdminSession();
    await session.update({ admin: true });
    return { ok: true as const };
  });

export const adminLogout = createServerFn({ method: "POST" }).handler(async () => {
  const { getAdminSession } = await import("./admin-session.server");
  const session = await getAdminSession();
  await session.clear();
  return { ok: true as const };
});

export const adminCheck = createServerFn({ method: "GET" }).handler(async () => {
  const { isAdmin } = await import("./admin-session.server");
  return { admin: await isAdmin() };
});
