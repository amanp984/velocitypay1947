/**
 * Scheduled (demo / test) transaction RULES.
 *
 * A scheduled transaction is a *pre-configured payment rule*, not a record.
 * Creating one does NOT create any transaction. When the user later initiates
 * a payment whose destination matches the rule (account number + IFSC, or UPI
 * id), the resulting demo transaction is re-stamped with the rule's UTR, date,
 * time, status and remark.
 *
 * This is an application-local demo/simulation system. It never touches any
 * real bank, UPI network or payment provider, and no balance behaviour changes.
 *
 * The registry lives in `app_settings.extras.demoSchedule` so it persists
 * globally and survives refresh.
 */
import { adminPatchExtras } from "./admin.functions";
import { getSettings } from "./app-settings";
import { generateUniqueUtr, updateTransaction, type Transaction } from "./upi-store";

export type DemoTxnStatus = "success" | "pending" | "processing" | "failed";
export type ScheduleType = "once" | "reusable";

export type ScheduledTxn = {
  id: string;
  /** Rule enabled / disabled. */
  active: boolean;
  /** Legacy: id of a row created by the previous auto-create behaviour. */
  txnId: string | null;
  beneficiaryId: string;
  holderName: string;
  bankId: string;
  bankName: string;
  accountNumber: string;
  ifsc: string;
  upiId: string;
  amount: number;
  /** epoch ms of the demo transaction date+time */
  at: number;
  /** demo reference / UTR — blank means auto-generate on match */
  ref: string;
  status: DemoTxnStatus;
  /** Optional admin remark. Blank means the Remarks row stays empty. */
  remark: string;
  /** Require the payment amount to equal the rule amount. */
  matchAmount: boolean;
  scheduleType: ScheduleType;
  /** One-time rules are marked used after the first match. */
  used: boolean;
  usedAt: number | null;
};

export type DemoScheduleConfig = { items: ScheduledTxn[] };

export const DEFAULT_DEMO_SCHEDULE: DemoScheduleConfig = { items: [] };

function normalizeItem(raw: Partial<ScheduledTxn>): ScheduledTxn {
  return {
    id: String(raw.id ?? uid()),
    active: raw.active !== false,
    txnId: raw.txnId ?? null,
    beneficiaryId: raw.beneficiaryId ?? "",
    holderName: raw.holderName ?? "",
    bankId: raw.bankId ?? "",
    bankName: raw.bankName ?? "",
    accountNumber: raw.accountNumber ?? "",
    ifsc: raw.ifsc ?? "",
    upiId: raw.upiId ?? "",
    amount: Number(raw.amount ?? 0),
    at: Number(raw.at ?? Date.now()),
    ref: raw.ref ?? "",
    status: (raw.status ?? "success") as DemoTxnStatus,
    remark: raw.remark ?? "",
    matchAmount: raw.matchAmount !== false,
    scheduleType: raw.scheduleType === "reusable" ? "reusable" : "once",
    used: raw.used === true,
    usedAt: raw.usedAt ?? null,
  };
}

export function normalizeDemoSchedule(c?: Partial<DemoScheduleConfig>): DemoScheduleConfig {
  const list = Array.isArray(c?.items) ? (c!.items as Partial<ScheduledTxn>[]) : [];
  return { items: list.map(normalizeItem) };
}

export const STATUS_LABEL: Record<DemoTxnStatus, string> = {
  success: "Successful",
  pending: "Pending",
  processing: "Processing",
  failed: "Failed",
};

export const SCHEDULE_TYPE_LABEL: Record<ScheduleType, string> = {
  once: "One-time",
  reusable: "Reusable",
};

/** Clearly marked demo reference when the admin leaves the field empty. */
export function generateDemoRef(): string {
  return String(Math.floor(100000000000 + Math.random() * 900000000000));
}

function uid() {
  return `st_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

function items(): ScheduledTxn[] {
  return normalizeDemoSchedule(getSettings().demoSchedule).items;
}

async function persist(next: ScheduledTxn[]) {
  await adminPatchExtras({ data: { demoSchedule: { items: next } } });
}

/* -------------------- CRUD (no transaction is ever created here) -------------------- */

export async function createScheduledTxn(
  input: Omit<ScheduledTxn, "id" | "txnId" | "active" | "used" | "usedAt">,
): Promise<ScheduledTxn> {
  const rec = normalizeItem({ ...input, id: uid(), txnId: null, active: true, used: false, usedAt: null });
  await persist([rec, ...items()]);
  return rec;
}

export async function updateScheduledTxn(id: string, patch: Partial<ScheduledTxn>) {
  const list = items();
  const cur = list.find((i) => i.id === id);
  if (!cur) return;
  const next = normalizeItem({ ...cur, ...patch });
  await persist(list.map((i) => (i.id === id ? next : i)));
}

export async function setScheduledActive(id: string, active: boolean) {
  await updateScheduledTxn(id, { active });
}

export async function duplicateScheduledTxn(id: string) {
  const cur = items().find((i) => i.id === id);
  if (!cur) return;
  const copy = normalizeItem({ ...cur, id: uid(), txnId: null, used: false, usedAt: null });
  await persist([copy, ...items()]);
}

export async function deleteScheduledTxn(id: string) {
  await persist(items().filter((i) => i.id !== id));
}

export async function resetScheduledUsed(id: string) {
  await updateScheduledTxn(id, { used: false, usedAt: null });
}

/* -------------------- Matching -------------------- */

const digits = (v?: string) => (v ?? "").replace(/\D/g, "");
const norm = (v?: string) => (v ?? "").trim().toLowerCase();

export type MatchTarget = {
  accountNumber?: string;
  ifsc?: string;
  upiId?: string;
  bankId?: string;
  amount?: number;
};

/** Does the rule apply to this payment destination? */
export function ruleMatches(rule: ScheduledTxn, t: MatchTarget): boolean {
  if (!rule.active) return false;
  if (rule.scheduleType === "once" && rule.used) return false;

  const ruleAcc = digits(rule.accountNumber);
  const payAcc = digits(t.accountNumber);
  const ruleUpi = norm(rule.upiId);
  const payUpi = norm(t.upiId);

  if (ruleAcc) {
    // Primary key: account number (+ IFSC when both sides have one).
    if (!payAcc || payAcc !== ruleAcc) return false;
    const ruleIfsc = norm(rule.ifsc);
    const payIfsc = norm(t.ifsc);
    if (ruleIfsc && payIfsc && ruleIfsc !== payIfsc) return false;
    if (rule.bankId && t.bankId && rule.bankId !== t.bankId && rule.bankId !== "upi") return false;
  } else if (ruleUpi) {
    if (!payUpi || payUpi !== ruleUpi) return false;
  } else {
    // Never match on name alone.
    return false;
  }

  if (rule.matchAmount) {
    if (t.amount == null) return false;
    if (Number(t.amount) !== Number(rule.amount)) return false;
  }
  return true;
}

export function findScheduledMatch(t: MatchTarget): ScheduledTxn | undefined {
  return items().find((r) => ruleMatches(r, t));
}

/**
 * Re-stamp a freshly created transaction with the matching rule's configured
 * UTR / date / time / status / remark. Returns the rule applied, or null.
 */
export async function applyScheduledRule(
  txn: Transaction,
  target: MatchTarget,
): Promise<ScheduledTxn | null> {
  const rule = findScheduledMatch({ ...target, amount: target.amount ?? txn.amount });
  if (!rule) return null;
  const utr = rule.ref.trim() || (await generateUniqueUtr());
  await updateTransaction(txn.id, {
    status: rule.status,
    utr,
    txnId: utr,
    createdAt: rule.at,
    ...(rule.remark ? { note: rule.remark } : {}),
  });
  if (rule.scheduleType === "once") {
    await updateScheduledTxn(rule.id, { used: true, usedAt: Date.now() }).catch(() => undefined);
  }
  return { ...rule, ref: utr };
}
