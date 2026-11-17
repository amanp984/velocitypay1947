import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Ensures a bank row exists in the database for a bank id that is present in
 * the app's static catalog. Safe to call from the client: the id is validated
 * against the catalog, so arbitrary rows cannot be created.
 */
export const syncBank = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    const { getBank } = await import("@/lib/banks");
    const bank = getBank(data.id);
    if (!bank) throw new Error(`Unknown bank id: ${data.id}`);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("banks").upsert(
      {
        id: bank.id,
        bank_name: bank.name,
        short: bank.short,
        color: bank.color,
        category: bank.category,
        is_active: true,
      } as never,
      { onConflict: "id" },
    );
    if (error) throw error;
    return { id: bank.id };
  });
