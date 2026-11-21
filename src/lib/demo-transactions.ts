/**
 * Admin utility: generate & clear demo transactions.
 * Demo rows have a NULL sender_account_id (real payments always set it) so they can be removed
 * later without touching real transactions.
 */
import { supabase } from "@/integrations/supabase/client";
import { BANKS } from "@/lib/banks";
import { listBanks } from "@/lib/upi-store";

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
 * Generate 10–15 demo transactions for the current owner.
 * Skips insertion of duplicate UTRs.
 */
/**
 * Generate demo transactions for the current owner. Each call appends a
 * fresh batch — never replaces previous rows. Pass `count` to force an
 * exact number (e.g. 100); omit to get 10–15 random.
 */
export async function generateDemoTransactions(count?: number): Promise<number> {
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
  const STATUS_POOL = [
    "success", "success", "success", "success", "success", "success", "success",
    "failed", "failed", "pending", "processing",
  ] as const;
  const TYPE_POOL = ["sent", "sent", "sent", "received", "received"] as const;

  const rows: Record<string, unknown>[] = [];
  for (let i = 0; i < n; i++) {
    let utr = randomUtr();
    let attempts = 0;
    while (usedUtrs.has(utr) && attempts < 10) { utr = randomUtr(); attempts++; }
    usedUtrs.add(utr);

    const senderId = pick(SENDER_BANK_IDS);
    const receiver = pick(receiverPool);
    const acctNum = randomAccount();
    const status = pick([...STATUS_POOL]);
    const type = pick([...TYPE_POOL]);
    const viaUpi = Math.random() < 0.45;
    const name = randomName();
    const upiId = viaUpi
      ? `${name.split(" ")[0].toLowerCase()}${randInt(10, 99)}@${pick(["okaxis", "ybl", "oksbi", "paytm", "ibl"])}`
      : null;

    rows.push({
      owner_id: owner,
      sender_bank_id: senderId,
      sender_bank_name: senderMap[senderId],
      sender_account_masked: "xx" + String(randInt(1000, 9999)),
      receiver_name: name,
      receiver_bank_id: viaUpi ? null : receiver.id,
      receiver_bank: viaUpi ? "UPI" : receiver.name,
      receiver_account: viaUpi ? null : acctNum,
      receiver_upi_id: upiId,
      payment_method: viaUpi ? "upi" : "bank_transfer",
      amount: pick(AMOUNTS),
      utr,
      transaction_id: randomUtr(),
      status,
      type,
      note: null,
      created_at: randomTimestamp().toISOString(),
    });
  }

  const { error } = await supabase.from("transactions").insert(rows as never);
  if (error) throw error;
  return rows.length;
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
