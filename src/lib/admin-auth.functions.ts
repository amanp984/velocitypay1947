import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const adminCheck = createServerFn({ method: "GET" }).handler(async () => {
  const { hasValidAdminSession, isAdmin } = await import("./admin-session.server");
  const role = await isAdmin();
  return { role, admin: role && await hasValidAdminSession() };
});

export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ password: z.string().min(1).max(256) }).parse(input))
  .handler(async ({ data }) => {
    const { issueAdminSession } = await import("./admin-session.server");
    return { authenticated: await issueAdminSession(data.password) };
  });

export const adminLogout = createServerFn({ method: "POST" }).handler(async () => {
  const { clearAdminSession } = await import("./admin-session.server");
  await clearAdminSession();
  return { ok: true };
});
