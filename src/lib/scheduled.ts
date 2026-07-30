/**
 * Scheduled transaction outcomes. An admin can predefine that the next
 * payment matching a rule (by receiver, UPI id, account or amount range)
 * settles as Success / Pending / Processing / Failed.
 *
 * Matching happens *after* the payment is created — the existing payment
 * pipeline is untouched; we only patch the resulting transaction row.
 */
import { getSettings } from "./app-settings";
import { updateTransaction, type Transaction } from "./upi-store";
import { adminPatchExtras } from "./admin.functions";
import type { ScheduledRule } from "./screen-config";

function matches(rule: ScheduledRule, txn: Transaction): boolean {
  if (!rule.enabled) return false;
  const norm = (v?: string) => (v ?? "").trim().toLowerCase();
  if (rule.matchName && !norm(txn.beneficiaryName).includes(norm(rule.matchName))) return false;
  if (rule.matchUpi && norm(txn.upiId) !== norm(rule.matchUpi)) return false;
  if (rule.matchAccount && !norm(txn.accountNumber).endsWith(norm(rule.matchAccount))) return false;
  if (rule.minAmount != null && txn.amount < rule.minAmount) return false;
  if (rule.maxAmount != null && txn.amount > rule.maxAmount) return false;
  return true;
}

export function findScheduledRule(txn: Transaction): ScheduledRule | undefined {
  const cfg = getSettings().scheduled;
  if (!cfg?.enabled) return undefined;
  return (cfg.rules ?? []).find((r) => matches(r, txn));
}

/**
 * Apply the first matching scheduled rule to a freshly created transaction.
 * Returns the outcome applied, or null when no rule matched.
 */
export async function applyScheduledOutcome(txn: Transaction): Promise<string | null> {
  const rule = findScheduledRule(txn);
  if (!rule) return null;
  try {
    await updateTransaction(txn.id, {
      status: rule.outcome,
      ...(rule.note ? { note: rule.note } : {}),
    });
    if (rule.once) {
      const cfg = getSettings().scheduled;
      const rules = (cfg.rules ?? []).map((r) => (r.id === rule.id ? { ...r, enabled: false } : r));
      await adminPatchExtras({ data: { scheduled: { ...cfg, rules } } }).catch(() => undefined);
    }
  } catch (e) {
    console.error("[scheduled] failed to apply rule", e);
    return null;
  }
  return rule.outcome;
}
