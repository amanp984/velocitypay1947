/**
 * Scheduled (demo / test) transactions.
 *
 * These are application-local demo records used to preview how a transaction
 * is represented across the app's UI (History → Details → Receipt). They never
 * touch the real payment flow: rows are inserted with `sender_account_id` NULL
 * (real payments always set it through the payment RPC) and no balance is
 * moved. They are NOT verified by any bank, UPI network or payment provider.
 *
 * Registry lives in `app_settings.extras.demoSchedule` so it persists globally
 * and survives refresh; the transaction row itself lives in `transactions`
 * so every screen reads exactly the same data.
 */
import { supabase } from "@/integrations/supabase/client";
import { adminPatchExtras } from "./admin.functions";
import { getSettings } from "./app-settings";
import { getPrimaryAccount, maskAccount } from "./upi-store";

export type DemoTxnStatus = "success" | "pending" | "processing" | "failed";

export type ScheduledTxn = {
  id: string;
  active: boolean;
  /** Row id in `transactions` while active. */
  txnId: string | null;
  beneficiaryId: string;
  holderName: string;
  bankId: string;
  bankName: string;
  accountNumber: string;
  upiId: string;
  amount: number;
  /** epoch ms of the demo transaction date+time */
  at: number;
  /** demo reference / UTR */
  ref: string;
  status: DemoTxnStatus;
  /** Optional admin remark. Blank means the Remarks row stays empty. */
  remark: string;
};

export type DemoScheduleConfig = { items: ScheduledTxn[] };

export const DEFAULT_DEMO_SCHEDULE: DemoScheduleConfig = { items: [] };

export function normalizeDemoSchedule(c?: Partial<DemoScheduleConfig>): DemoScheduleConfig {
  return { items: Array.isArray(c?.items) ? (c!.items as ScheduledTxn[]) : [] };
}

export const STATUS_LABEL: Record<DemoTxnStatus, string> = {
  success: "Successful",
  pending: "Pending",
  processing: "Processing",
  failed: "Failed",
};

/** Clearly marked demo reference when the admin leaves the field empty. */
export function generateDemoRef(): string {
  const n = String(Math.floor(100000000000 + Math.random() * 900000000000));
  return n;
}

function uid() {
  return `st_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

async function owner(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  let user = data.session?.user ?? null;
  if (!user) {
    const { data: si, error } = await supabase.auth.signInAnonymously();
    if (error) throw error;
    user = si.user;
  }
  if (!user) throw new Error("Not authenticated");
  return user.id;
}

function items(): ScheduledTxn[] {
  return normalizeDemoSchedule(getSettings().demoSchedule).items;
}

async function persist(next: ScheduledTxn[]) {
  await adminPatchExtras({ data: { demoSchedule: { items: next } } });
}

/** Insert (or re-insert) the demo transaction row for a record. */
async function insertRow(rec: ScheduledTxn): Promise<string> {
  const own = await owner();
  const p = getPrimaryAccount();
  const { data, error } = await supabase
    .from("transactions")
    .insert({
      owner_id: own,
      sender_account_id: null,
      beneficiary_id: null,
      sender_bank_id: p.bankId || null,
      sender_bank_name: p.bankName || null,
      sender_account_masked: maskAccount(p.accountNumber),
      receiver_name: rec.holderName,
      receiver_bank_id: rec.bankId || null,
      receiver_bank: rec.bankName || null,
      receiver_account: rec.accountNumber || null,
      receiver_upi_id: rec.upiId || null,
      amount: rec.amount,
      utr: rec.ref,
      transaction_id: rec.ref,
      status: rec.status,
      type: "sent",
      note: rec.remark ? rec.remark : null,
      created_at: new Date(rec.at).toISOString(),
    } as never)
    .select("id")
    .single();
  if (error || !data) throw error ?? new Error("Could not create demo transaction");
  return (data as { id: string }).id;
}

async function deleteRow(txnId: string | null) {
  if (!txnId) return;
  await supabase.from("transactions").delete().eq("id", txnId);
}

export async function createScheduledTxn(
  input: Omit<ScheduledTxn, "id" | "txnId" | "active">,
): Promise<ScheduledTxn> {
  const rec: ScheduledTxn = { ...input, id: uid(), txnId: null, active: true };
  rec.ref = rec.ref.trim() || generateDemoRef();
  rec.txnId = await insertRow(rec);
  await persist([rec, ...items()]);
  return rec;
}

export async function updateScheduledTxn(id: string, patch: Partial<ScheduledTxn>) {
  const list = items();
  const cur = list.find((i) => i.id === id);
  if (!cur) return;
  const next: ScheduledTxn = { ...cur, ...patch };
  next.ref = (next.ref || "").trim() || generateDemoRef();
  if (next.active) {
    // Recreate the row so every screen reads the same fresh data.
    await deleteRow(cur.txnId);
    next.txnId = await insertRow(next);
  } else {
    await deleteRow(cur.txnId);
    next.txnId = null;
  }
  await persist(list.map((i) => (i.id === id ? next : i)));
}

export async function setScheduledActive(id: string, active: boolean) {
  await updateScheduledTxn(id, { active });
}

export async function duplicateScheduledTxn(id: string) {
  const cur = items().find((i) => i.id === id);
  if (!cur) return;
  const copy: ScheduledTxn = { ...cur, id: uid(), txnId: null, ref: generateDemoRef() };
  if (copy.active) copy.txnId = await insertRow(copy);
  await persist([copy, ...items()]);
}

export async function deleteScheduledTxn(id: string) {
  const list = items();
  const cur = list.find((i) => i.id === id);
  if (!cur) return;
  await deleteRow(cur.txnId);
  await persist(list.filter((i) => i.id !== id));
}
