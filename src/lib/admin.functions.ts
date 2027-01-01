import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { canAdminSetDemoFinalOutcome } from "@/lib/demo-transaction-lifecycle";
import type { AdminDemoTransactionInput } from "@/lib/demo-transaction-lifecycle";

async function assertAdmin() {
  const { hasValidAdminSession } = await import("./admin-session.server");
  if (!(await hasValidAdminSession())) throw new Error("Unauthorized");
}

const demoTransactionInputSchema = z.object({
  sender_bank_id: z.string().min(1).max(120),
  sender_bank_name: z.string().min(1).max(160),
  sender_account_masked: z.string().min(1).max(32),
  receiver_name: z.string().min(1).max(160),
  receiver_bank_id: z.string().max(120).nullable(),
  receiver_bank: z.string().min(1).max(160),
  receiver_account: z.string().max(64).nullable(),
  receiver_upi_id: z.string().max(160).nullable(),
  payment_method: z.enum(["upi", "bank_transfer"]),
  amount: z.number().finite().positive(),
  utr: z.string().regex(/^\d{12}$/),
  status: z.enum(["pending", "processing"]),
  type: z.enum(["sent", "received"]),
  note: z.null(),
  created_at: z.string().datetime({ offset: true }),
  demo_final_outcome: z.enum(["success", "failed"]),
});

/** Create Admin-owned demo rows through the protected server-held Admin session. */
export const adminCreateDemoTransactions = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({
    ownerId: z.string().uuid(),
    rows: z.array(demoTransactionInputSchema).min(1).max(100),
  }).parse(input))
  .handler(async ({ data }) => {
    await assertAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const rows = data.rows.map((row: AdminDemoTransactionInput) => ({ ...row, owner_id: data.ownerId }));
    const { data: inserted, error } = await supabaseAdmin
      .from("transactions")
      .insert(rows as never)
      .select("id");
    if (error) throw new Error("Could not create the demo transactions.");
    return { insertedCount: inserted?.length ?? 0 };
  });

/** Create a one-use upload token for Admin-managed app-branding images and video. */
export const adminCreateBrandAssetUpload = createServerFn({ method: "POST" })
  .inputValidator((data: { kind: "logo" | "favicon" | "paytm-logo" | "phonepe-powered-by" | "phonepe-home-icon" | "home-video" | "home-video-poster"; contentType: string; size?: number }) => data)
  .handler(async ({ data }) => {
    await assertAdmin();
    if (data.kind !== "logo" && data.kind !== "favicon" && data.kind !== "paytm-logo" && data.kind !== "phonepe-powered-by" && data.kind !== "phonepe-home-icon" && data.kind !== "home-video" && data.kind !== "home-video-poster") throw new Error("Unsupported branding asset.");
    if (data.kind === "phonepe-powered-by" && (!Number.isFinite(data.size) || !data.size || data.size > 2 * 1024 * 1024)) {
      throw new Error("Choose an image smaller than 2 MB.");
    }
    if (data.kind === "phonepe-home-icon" && (!Number.isFinite(data.size) || !data.size || data.size > 8 * 1024 * 1024)) {
      throw new Error("Choose a cropped image smaller than 8 MB.");
    }
    if (data.kind === "home-video" && (!Number.isFinite(data.size) || !data.size || data.size > 20 * 1024 * 1024)) {
      throw new Error("Choose a compressed MP4 or WebM video smaller than 20 MB.");
    }
    if (data.kind === "home-video-poster" && (!Number.isFinite(data.size) || !data.size || data.size > 2 * 1024 * 1024)) {
      throw new Error("Choose a poster image smaller than 2 MB.");
    }
    const extensions: Record<string, string> = {
      "image/png": "png",
      "image/jpeg": "jpg",
      "image/webp": "webp",
      "image/x-icon": "ico",
      "image/vnd.microsoft.icon": "ico",
      "video/mp4": "mp4",
      "video/webm": "webm",
    };
    const extension = extensions[data.contentType];
    const imageContentTypes = ["image/png", "image/jpeg", "image/webp"];
    const videoContentTypes = ["video/mp4", "video/webm"];
    if (!extension || (data.kind === "home-video" && !videoContentTypes.includes(data.contentType)) || ((data.kind === "phonepe-powered-by" || data.kind === "phonepe-home-icon" || data.kind === "home-video-poster") && !imageContentTypes.includes(data.contentType))) {
      throw new Error(data.kind === "home-video" ? "Choose an MP4 or WebM video." : data.kind === "phonepe-powered-by" || data.kind === "phonepe-home-icon" || data.kind === "home-video-poster" ? "Choose a PNG, JPEG, or WebP image." : "Choose a PNG, JPEG, WebP, or ICO image.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const path = `branding/${data.kind}-${crypto.randomUUID()}.${extension}`;
    const { data: signed, error } = await supabaseAdmin.storage
      .from("app-branding")
      .createSignedUploadUrl(path, { upsert: false });
    if (error || !signed) throw new Error("Could not prepare the branding upload.");
    return { path, token: signed.token };
  });

/** Remove only a replaced or cleared Home video or poster from private storage. */
export const adminDeleteHomeVideoAsset = createServerFn({ method: "POST" })
  .inputValidator((data: { path: string }) => data)
  .handler(async ({ data }) => {
    await assertAdmin();
    if (!/^branding\/home-video-(?:poster-)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(mp4|webm|png|jpg|webp)$/i.test(data.path)) {
      throw new Error("Unsupported Home video asset path.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.storage.from("app-branding").remove([data.path]);
    if (error) throw new Error("Could not remove the Home video asset.");
    return { ok: true as const };
  });

/** Remove a replaced or cleared PHONE PE Home icon from the existing private branding bucket. */
export const adminDeletePhonePeHomeIcon = createServerFn({ method: "POST" })
  .inputValidator((data: { path: string }) => data)
  .handler(async ({ data }) => {
    await assertAdmin();
    if (!/^branding\/phonepe-home-icon-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$/i.test(data.path)) {
      throw new Error("Unsupported PHONE PE Home icon path.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.storage.from("app-branding").remove([data.path]);
    if (error) throw new Error("Could not remove the saved PHONE PE Home icon.");
    return { ok: true as const };
  });

/** Remove only a PHONE PE powered-by image after its setting has been replaced or cleared. */
export const adminDeletePhonePePoweredByImage = createServerFn({ method: "POST" })
  .inputValidator((data: { path: string }) => data)
  .handler(async ({ data }) => {
    await assertAdmin();
    if (!/^branding\/phonepe-powered-by-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$/i.test(data.path)) {
      throw new Error("Unsupported PHONE PE image path.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.storage.from("app-branding").remove([data.path]);
    if (error) throw new Error("Could not remove the saved PHONE PE image.");
    return { ok: true as const };
  });

const BANK_FIELDS = ["logo_url", "bank_name", "short", "color", "category", "is_active"];

/** Admin-only update of a bank row (logo, name, active state, etc.). */
export const adminUpdateBank = createServerFn({ method: "POST" })
  .inputValidator((data: { id: string; patch: Record<string, unknown> }) => data)
  .handler(async ({ data }) => {
    await assertAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const patch: Record<string, unknown> = {};
    for (const k of BANK_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(data.patch, k)) patch[k] = data.patch[k];
    }
    const { data: row, error } = await supabaseAdmin
      .from("banks")
      .update(patch as never)
      .eq("id", data.id)
      .select()
      .single();
    if (error) throw error;
    return row;
  });

/** Admin-only insert of a new bank row. */
export const adminCreateBank = createServerFn({ method: "POST" })
  .inputValidator((data: {
    id: string;
    bank_name: string;
    short: string;
    category: string;
    color?: string;
    logo_url?: string;
    is_active?: boolean;
  }) => data)
  .handler(async ({ data }) => {
    await assertAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const row = {
      id: data.id,
      bank_name: data.bank_name,
      short: data.short,
      category: data.category,
      color: data.color || "#1f6e57",
      logo_url: data.logo_url || null,
      is_active: data.is_active ?? true,
    };
    const { data: inserted, error } = await supabaseAdmin
      .from("banks")
      .upsert(row as never, { onConflict: "id" })
      .select()
      .single();
    if (error) {
      console.error("[adminCreateBank]", error, row);
      throw error;
    }
    return inserted;
  });

/** Admin-only deletion of a bank row. */
export const adminDeleteBank = createServerFn({ method: "POST" })
  .inputValidator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    await assertAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("banks").delete().eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

const SETTINGS_FIELDS = [
  "theme_mode",
  "accent",
  "receipt_powered_by",
  "receipt_footer",
  "receipt_bank_name",
  "receipt_theme",
  "success_message",
  "extras",
];

/** Admin-only update of the global app settings (theme + receipt + extras). */
export const adminUpdateSettings = createServerFn({ method: "POST" })
  .inputValidator((data: Record<string, unknown>) => data)
  .handler(async ({ data }) => {
    await assertAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const patch: Record<string, unknown> = { id: "global", updated_at: new Date().toISOString() };
    for (const k of SETTINGS_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(data, k)) patch[k] = data[k];
    }
    if (Object.prototype.hasOwnProperty.call(data, "extras")) {
      const { data: current, error: readError } = await supabaseAdmin
        .from("app_settings")
        .select("extras")
        .eq("id", "global")
        .maybeSingle();
      if (readError) throw readError;
      const currentExtras = ((current as { extras: Record<string, unknown> } | null)?.extras ?? {}) as Record<string, unknown>;
      patch.extras = deepMerge(currentExtras, (data.extras as Record<string, unknown>) ?? {});
    }
    const { data: row, error } = await supabaseAdmin
      .from("app_settings")
      .upsert(patch as never, { onConflict: "id" })
      .select()
      .single();
    if (error) {
      console.error("[adminUpdateSettings]", error, patch);
      throw error;
    }
    return row;
  });

/**
 * Merge a partial patch into the JSONB `extras` column server-side so admins
 * can update a single sub-key without clobbering the whole object.
 */
export const adminPatchExtras = createServerFn({ method: "POST" })
  .inputValidator((data: Record<string, unknown>) => data)
  .handler(async ({ data }) => {
    await assertAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Ensure exactly one settings row exists.
    const { data: row, error: readError } = await supabaseAdmin
      .from("app_settings")
      .select("extras")
      .eq("id", "global")
      .maybeSingle();
    if (readError) throw readError;
    const current = ((row as { extras: Record<string, unknown> } | null)?.extras ?? {}) as Record<string, unknown>;
    const merged = deepMerge(current, data);
    const { data: updated, error } = await supabaseAdmin
      .from("app_settings")
      .upsert(
        { id: "global", extras: merged, updated_at: new Date().toISOString() } as never,
        { onConflict: "id" },
      )
      .select()
      .single();
    if (error) {
      console.error("[adminPatchExtras]", error, data);
      throw error;
    }
    return updated;
  });

/** Batch save changed settings columns and merge changed extras without replacing sibling settings. */
export const adminSaveAllSettings = createServerFn({ method: "POST" })
  .inputValidator((data: { core: Record<string, unknown>; extras: Record<string, unknown> }) => data)
  .handler(async ({ data }) => {
    await assertAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const patch: Record<string, unknown> = { id: "global", updated_at: new Date().toISOString() };
    for (const k of SETTINGS_FIELDS) {
      if (k === "extras") continue;
      if (Object.prototype.hasOwnProperty.call(data.core, k)) patch[k] = data.core[k];
    }
    if (Object.keys(data.extras).length > 0) {
      const { data: current, error: readError } = await supabaseAdmin
        .from("app_settings")
        .select("extras")
        .eq("id", "global")
        .maybeSingle();
      if (readError) throw readError;
      const currentExtras = ((current as { extras: Record<string, unknown> } | null)?.extras ?? {}) as Record<string, unknown>;
      patch.extras = deepMerge(currentExtras, data.extras);
    }
    const { data: updated, error } = await supabaseAdmin
      .from("app_settings")
      .upsert(patch as never, { onConflict: "id" })
      .select()
      .single();
    if (error) {
      console.error("[adminSaveAllSettings]", error, patch);
      throw error;
    }
    return updated;
  });

function deepMerge(base: Record<string, unknown>, patch: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(patch)) {
    const bv = out[k];
    if (v && typeof v === "object" && !Array.isArray(v) && bv && typeof bv === "object" && !Array.isArray(bv)) {
      out[k] = deepMerge(bv as Record<string, unknown>, v as Record<string, unknown>);
    } else {
      out[k] = v;
    }
  }
  return out;
}


const ACCOUNT_FIELDS = [
  "bank_id",
  "holder_name",
  "account_number",
  "ifsc",
  "branch_name",
  "available_balance",
  "account_type",
  "is_active",
  "is_primary",
];

/**
 * Admin-only update of an account row (balance, holder, bank, etc.).
 *
 * The database blocks these column changes for the app's own (user) role, so
 * balance/account edits are only possible through this admin-gated function.
 */
export const adminUpdateAccount = createServerFn({ method: "POST" })
  .inputValidator((data: { id: string; ownerId?: string; patch: Record<string, unknown> }) => data)
  .handler(async ({ data }) => {
    await assertAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const patch: Record<string, unknown> = {};
    for (const k of ACCOUNT_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(data.patch, k)) patch[k] = data.patch[k];
    }
    if (patch.is_primary === true && data.ownerId) {
      await supabaseAdmin.from("accounts").update({ is_primary: false } as never).eq("owner_id", data.ownerId);
    }
    const { error } = await supabaseAdmin.from("accounts").update(patch as never).eq("id", data.id);
    if (error) {
      console.error("[adminUpdateAccount]", error, patch);
      throw error;
    }
    return { ok: true };
  });

type AccountDraftInput = {
  id?: string;
  bankId: string;
  holderName: string;
  accountNumber: string;
  ifsc?: string;
  branchName?: string;
  balance: number;
  accountType: string;
  isActive: boolean;
  isPrimary: boolean;
};

/** Saves the complete Accounts draft after the administrator presses Save Changes. */
export const adminSaveAccounts = createServerFn({ method: "POST" })
  .inputValidator((data: { ownerId: string; accounts: AccountDraftInput[]; deletedIds: string[] }) => data)
  .handler(async ({ data }) => {
    await assertAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    if (!data.ownerId) throw new Error("Account owner is missing");
    if (data.accounts.length > 0 && data.accounts.filter((account) => account.isPrimary).length !== 1) {
      throw new Error("Select exactly one primary account");
    }

    const bankIds = [...new Set(data.accounts.map((account) => account.bankId))];
    if (bankIds.length > 0) {
      const { data: banks, error: bankError } = await supabaseAdmin
        .from("banks")
        .select("id")
        .in("id", bankIds);
      if (bankError) throw bankError;
      const available = new Set((banks ?? []).map((bank) => bank.id));
      const missing = bankIds.find((id) => !available.has(id));
      if (missing) throw new Error(`Selected bank is unavailable: ${missing}`);
    }

    const deletedIds = data.deletedIds.filter(Boolean);
    if (deletedIds.length > 0) {
      const { error } = await supabaseAdmin
        .from("accounts")
        .delete()
        .eq("owner_id", data.ownerId)
        .in("id", deletedIds);
      if (error) throw error;
    }

    await supabaseAdmin
      .from("accounts")
      .update({ is_primary: false } as never)
      .eq("owner_id", data.ownerId);

    for (const account of data.accounts) {
      const row = {
        owner_id: data.ownerId,
        bank_id: account.bankId,
        holder_name: account.holderName.trim(),
        account_number: account.accountNumber.trim(),
        ifsc: account.ifsc?.trim() || null,
        branch_name: account.branchName?.trim() || null,
        available_balance: Math.max(0, Number(account.balance) || 0),
        account_type: account.accountType,
        is_active: account.isActive,
        is_primary: account.isPrimary,
      };
      if (account.id) {
        const { error } = await supabaseAdmin
          .from("accounts")
          .update(row as never)
          .eq("id", account.id)
          .eq("owner_id", data.ownerId);
        if (error) throw error;
      } else {
        const { error } = await supabaseAdmin.from("accounts").insert(row as never);
        if (error) throw error;
      }
    }

    const { data: rows, error } = await supabaseAdmin
      .from("accounts")
      .select("*")
      .eq("owner_id", data.ownerId)
      .order("created_at", { ascending: true });
    if (error) throw error;
    return rows ?? [];
  });

const TRANSACTION_FIELDS = [
  "amount",
  "type",
  "status",
  "utr",
  "transaction_id",
  "created_at",
  "sender_bank_id",
  "sender_bank_name",
  "receiver_bank_id",
  "receiver_bank",
  "sender_account_masked",
  "receiver_account",
  "receiver_upi_id",
  "receiver_name",
  "note",
];

/** Admin-only update of an existing transaction. */
export const adminUpdateTransaction = createServerFn({ method: "POST" })
  .inputValidator((data: { id: string; patch: Record<string, unknown> }) => data)
  .handler(async ({ data }) => {
    await assertAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existing, error: existingError } = await supabaseAdmin
      .from("transactions")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    if (existingError) throw existingError;
    if (!existing) throw new Error("Transaction not found.");
    const patch: Record<string, unknown> = {};
    for (const field of TRANSACTION_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(data.patch, field)) patch[field] = data.patch[field];
    }
    if (Object.keys(patch).length === 0) throw new Error("No transaction fields to update");
    const currentDemoState = existing as unknown as {
      sender_account_id: string | null;
      demo_created_at?: string | null;
      demo_finalize_at?: string | null;
      demo_finalized_at?: string | null;
      demo_review_required?: boolean | null;
    };
    if ((patch.status === "success" || patch.status === "failed")
      && currentDemoState.sender_account_id === null
      && (currentDemoState.demo_created_at || currentDemoState.demo_review_required === true)) {
      const scheduledAt = currentDemoState.demo_finalize_at ? Date.parse(currentDemoState.demo_finalize_at) : null;
      const finalizedAt = currentDemoState.demo_finalized_at ? Date.parse(currentDemoState.demo_finalized_at) : null;
      if (!canAdminSetDemoFinalOutcome({
        now: Date.now(),
        scheduledAt,
        finalizedAt,
        reviewRequired: currentDemoState.demo_review_required === true,
      })) {
        throw new Error("This demo transaction is still before its saved finalization time.");
      }
      patch.demo_final_outcome = patch.status;
      patch.demo_finalized_at = new Date().toISOString();
      patch.demo_review_required = false;
    }
    const { data: updated, error } = await supabaseAdmin
      .from("transactions")
      .update(patch as never)
      .eq("id", data.id)
      .select()
      .single();
    if (error) throw error;
    return updated;
  });

/** Admin-only deletion of an existing transaction. */
export const adminDeleteTransaction = createServerFn({ method: "POST" })
  .inputValidator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    await assertAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("transactions").delete().eq("id", data.id);
    if (error) throw error;
    return { ok: true as const };
  });
