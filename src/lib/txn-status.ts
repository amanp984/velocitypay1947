/**
 * Shared status + direction presentation helpers for the demo/simulation
 * transaction system. Every screen (history, details, receipt, payment
 * result, statement) reads from here so a transaction can never look
 * successful on one screen and failed on another.
 *
 * Presentation only — no payment logic.
 */
import type { Transaction } from "@/lib/upi-store";

export type TxnStatus = "success" | "pending" | "processing" | "failed" | "incomplete";

export const TXN_STATUSES: TxnStatus[] = ["success", "pending", "processing", "failed", "incomplete"];

export function normalizeTxnStatus(status?: string | null): TxnStatus {
  return TXN_STATUSES.includes(status as TxnStatus) ? (status as TxnStatus) : "pending";
}

export type StatusUi = {
  key: TxnStatus;
  /** Short label for chips / rows. */
  label: string;
  /** Big screen title. */
  title: string;
  /** Explanatory line under the title. */
  message: string;
  /** Primary colour. */
  color: string;
  /** Soft background tint. */
  tint: string;
};

export const STATUS_UI: Record<TxnStatus, StatusUi> = {
  success: {
    key: "success",
    label: "Success",
    title: "Payment Successful",
    message: "This test transaction is marked successful in the simulation. No bank confirmation is connected.",
    color: "#16a34a",
    tint: "#e8f7ee",
  },
  pending: {
    key: "pending",
    label: "Pending",
    title: "Payment Pending",
    message: "Awaiting a saved test outcome; no bank confirmation is available in this simulation.",
    color: "#d97706",
    tint: "#fef3c7",
  },
  processing: {
    key: "processing",
    label: "Processing",
    title: "Payment Processing",
    message: "This test transaction is still processing. Its saved status changes only when the record is updated.",
    color: "#b7791f",
    tint: "#fef3c7",
  },
  failed: {
    key: "failed",
    label: "Failed",
    title: "Payment Failed",
    message: "This test transaction is marked failed; no real bank or UPI transfer was made.",
    color: "#dc2626",
    tint: "#fee2e2",
  },
  incomplete: {
    key: "incomplete",
    label: "Incomplete",
    title: "Incomplete Transaction",
    message: "This test transaction was not completed; no real bank or UPI transfer was made.",
    color: "#b7791f",
    tint: "#fef3c7",
  },
};

export function statusUi(status?: string): StatusUi {
  return STATUS_UI[(status ?? "pending") as TxnStatus] ?? STATUS_UI.pending;
}

/* ── direction (debit / credit) ─────────────────────────────────────── */
export type Direction = "debit" | "credit";

export function direction(txn: Pick<Transaction, "type">): Direction {
  return txn.type === "received" ? "credit" : "debit";
}
export function directionLabel(txn: Pick<Transaction, "type">): string {
  return direction(txn) === "credit" ? "Credit" : "Debit";
}
export function directionSign(txn: Pick<Transaction, "type">): string {
  return direction(txn) === "credit" ? "+" : "-";
}
export const CREDIT_COLOR = "#16a34a";
export const DEBIT_COLOR = "#dc2626";

/** UPI vs bank-account payment mode. */
export function txnMode(txn: Pick<Transaction, "upiId">): "UPI" | "Bank Transfer" {
  return txn.upiId ? "UPI" : "Bank Transfer";
}
