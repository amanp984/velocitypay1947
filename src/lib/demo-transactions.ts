/**
 * Admin utility: generate & clear demo transactions.
 * Demo rows have a NULL sender_account_id (real payments always set it) so they can be removed
 * later without touching real transactions.
 */
import { supabase } from "@/integrations/supabase/client";
import { BANKS } from "@/lib/banks";
import { listBanks, type Transaction } from "@/lib/upi-store";
import { findScheduledMatch } from "@/lib/demo-schedule";
import { findScheduledRule } from "@/lib/scheduled";
import {
  chooseDemoFinalOutcome,
  chooseDemoInitialStatus,
  isDemoFinalOutcome,
  type AdminDemoTransactionInput,
} from "@/lib/demo-transaction-lifecycle";

export const DEMO_TAG = "[DEMO]";

const SENDER_BANK_IDS = ["indian-bank", "north-east-small-finance-bank"];

const AMOUNTS = [10, 40, 85, 120, 300, 430, 550, 999, 1500, 2500, 4000, 5000, 7760, 8946, 9000];

const FIRST_NAMES = [
  "Rahul", "Priya", "Amit", "Sneha", "Vikas", "Neha", "Rohit", "Kavita",
  "Suresh", "Anjali", "Manish", "Pooja", "Deepak", "Ritu", "Arjun", "Divya",
  "Karan", "Meera", "Nikhil", "Shweta", "Aman", "Isha", "Rakesh", "Simran",
];
const LAST_NAMES = [
  "Sharma", "Verma", "Patel", "Singh", "Kumar", "Gupta", "Mehta", "Yadav",
  "Iyer", "Nair", "Reddy", "Joshi", "Bansal", "Chopra", "Kapoor", "Malhotra",
];

/** ~ offsets in days for realistic distribution */
const DAY_OFFSETS = [2, 3, 5, 7, 10, 12, 14, 16, 18, 30, 60, 90, 120, 150];

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function randInt(min: number, max: number) { return Math.floor(Math.random() * (max - min + 1)) + min; }

function randomName() { return `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`; }
function randomAccount() { return String(randInt(10, 99)) + String(randInt(10000000, 99999999)); }
function randomUtr() { return String(randInt(100000000000, 999999999999)); }

function randomTimestamp(): Date {
  const offset = pick(DAY_OFFSETS);
  const jitterMs = randInt(0, 23 * 3600 * 1000);
  return new Date(Date.now() - offset * 24 * 3600 * 1000 - jitterMs);
}

async function currentOwner(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  let user = data.session?.user ?? null;
  if (!user) {
    const { data: signIn, error } = await supabase.auth.signInAnonymously();
    if (error) throw error;
    user = signIn.user;
  }
  if (!user) throw new Error("Not authenticated");
  return user.id;
}

/**
 * Generate a demo batch for the current owner. New rows begin Pending or
 * Processing and carry a saved terminal outcome for the database scheduler.
 * Skips insertion of duplicate UTRs.
 */
/**
 * Generate demo transactions for the current owner. Each call appends a
 * fresh batch — never replaces previous rows. Pass `count` to force an
 * exact number (e.g. 100); omit to get 10–15 random.
 */
export async function generateDemoTransactions(
  count: number | undefined,
  insertBatch: (ownerId: string, rows: AdminDemoTransactionInput[]) => Promise<{ insertedCount: number }>,
): Promise<number> {
  const owner = await currentOwner();
  const n = count && count > 0 ? count : randInt(10, 15);

  const catalog = listBanks().length > 0
    ? listBanks().map((b) => ({ id: b.id, name: b.name }))
    : BANKS.map((b) => ({ id: b.id, name: b.name }));
  const receiverPool = catalog.filter((b) => !SENDER_BANK_IDS.includes(b.id) && b.id !== "upi");

  const senderMap: Record<string, string> = {
    "indian-bank": "Indian Bank",
    "north-east-small-finance-bank": "North East Small Finance Bank",
  };

  // Existing UTRs for this owner to avoid duplicates
  const { data: existing } = await supabase
    .from("transactions")
    .select("utr")
    .eq("owner_id", owner);
  const usedUtrs = new Set<string>((existing ?? []).map((r) => r.utr as string));

  // Realistic mix: ~60% debit / 40% credit, mostly successful with a
  // sprinkle of failed / pending / processing, and both UPI and bank rails.
  const TYPE_POOL = ["sent", "sent", "sent", "received", "received"] as const;

  const rows: AdminDemoTransactionInput[] = [];
  for (let i = 0; i < n; i++) {
    let utr = randomUtr();
    let attempts = 0;
    while (usedUtrs.has(utr) && attempts < 10) { utr = randomUtr(); attempts++; }
    usedUtrs.add(utr);

    const senderId = pick(SENDER_BANK_IDS);
    const receiver = pick(receiverPool);
    const acctNum = randomAccount();
    const type = pick([...TYPE_POOL]);
    const status = chooseDemoInitialStatus();
    const viaUpi = Math.random() < 0.45;
    const name = randomName();
    const upiId = viaUpi
      ? `${name.split(" ")[0].toLowerCase()}${randInt(10, 99)}@${pick(["okaxis", "ybl", "oksbi", "paytm", "ibl"])}`
      : null;

    const bankId = viaUpi ? "upi" : receiver.id;
    const bankName = viaUpi ? "UPI" : receiver.name;
    const accountNumber = viaUpi ? null : acctNum;
    const transactionForRules: Transaction = {
      id: "demo-generation-rule-match",
      amount: pick(AMOUNTS),
      type,
      status,
      beneficiaryName: name,
      ...(accountNumber ? { accountNumber } : {}),
      ...(upiId ? { upiId } : {}),
      paymentMethod: viaUpi ? "upi" : "bank_transfer",
      bankId,
      bankName,
      utr,
      txnId: "",
      createdAt: Date.now(),
    };
    const demoRule = findScheduledMatch({
      ...(accountNumber ? { accountNumber } : {}),
      bankId,
      ...(upiId ? { upiId } : {}),
      amount: transactionForRules.amount,
    });
    const scheduledRule = findScheduledRule(transactionForRules);
    const configuredOutcome = isDemoFinalOutcome(demoRule?.status)
      ? demoRule.status
      : isDemoFinalOutcome(scheduledRule?.outcome)
        ? scheduledRule.outcome
        : undefined;

    rows.push({
      sender_bank_id: senderId,
      sender_bank_name: senderMap[senderId],
      sender_account_masked: "xx" + String(randInt(1000, 9999)),
      receiver_name: name,
      receiver_bank_id: viaUpi ? null : receiver.id,
      receiver_bank: bankName,
      receiver_account: accountNumber,
      receiver_upi_id: upiId,
      payment_method: viaUpi ? "upi" : "bank_transfer",
      amount: transactionForRules.amount,
      utr,
      demo_final_outcome: chooseDemoFinalOutcome(configuredOutcome),
      status,
      type,
      note: null,
      created_at: randomTimestamp().toISOString(),
    });
  }

  const result = await insertBatch(owner, rows);
  return result.insertedCount;
}

/** Remove only demo transactions for the current owner. */
export async function clearDemoTransactions(): Promise<number> {
  const owner = await currentOwner();
  const { data, error } = await supabase
    .from("transactions")
    .delete()
    .eq("owner_id", owner)
    .is("sender_account_id", null)
    .select("id");
  if (error) throw error;
  return (data ?? []).length;
}
