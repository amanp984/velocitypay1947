import { supabase } from "@/integrations/supabase/client";

export async function persistDisplayName(userId: string, displayName: string) {
  const name = displayName.trim().slice(0, 80);
  if (!name) return;
  const { error } = await supabase.from("profiles").upsert({ id: userId, display_name: name }, { onConflict: "id" });
  if (error) throw error;
}