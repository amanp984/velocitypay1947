import { statusMeta } from "./screen-config";
import { maskPhonePeAccount } from "./pure-phone-history";
import { paymentMethodLabel } from "./upi-recipient";
import type { MyAccount, Transaction } from "./upi-store";

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export type PhonePeHistoryPresentation = {
  amountTone: "text-destructive" | "text-warning" | "text-success" | "text-foreground";
  statusLabel: string | null;
};

export type PhonePeHistoryTimeDisplay =
  | { kind: "relative"; text: string }
  | { kind: "absolute"; date: string; time: string };

export type PhonePeHistoryRecipientDetails =
  | { kind: "upi"; upiId?: string; paymentMethod: string }
  | { kind: "bank-account"; bankId?: string; bankName?: string; maskedAccount?: string };

export type PhonePeHistoryTransferDetails = {
  label: "Debited from" | "Credited to";
  bankId?: string;
  bankName?: string;
  maskedAccount?: string;
};

export function getPhonePeHistoryPresentation(
  status: Transaction["status"],
  type: Transaction["type"],
): PhonePeHistoryPresentation {
  const amountTone = status === "failed"
    ? "text-destructive"
    : status === "pending" || status === "processing" || status === "incomplete"
      ? "text-warning"
      : type === "received"
        ? "text-success"
        : "text-foreground";

  return {
    amountTone,
    statusLabel: status === "success" ? null : statusMeta(status).label,
  };
}

function absoluteTimeDisplay(createdAt: number): PhonePeHistoryTimeDisplay | null {
  const date = new Date(createdAt);
  if (!Number.isFinite(date.getTime())) return null;
  return {
    kind: "absolute",
    date: date.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
    time: date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true }),
  };
}

export function getPhonePeHistoryTimeDisplay(
  createdAt: number,
  now: number | null,
): PhonePeHistoryTimeDisplay | null {
  if (!Number.isFinite(createdAt)) return null;
  if (now === null || !Number.isFinite(now)) return absoluteTimeDisplay(createdAt);

  const elapsed = now - createdAt;
  if (elapsed < 0 || elapsed >= DAY_MS) return absoluteTimeDisplay(createdAt);
  if (elapsed < MINUTE_MS) return { kind: "relative", text: "Just now" };
  if (elapsed < HOUR_MS) {
    const minutes = Math.floor(elapsed / MINUTE_MS);
    return { kind: "relative", text: `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago` };
  }

  const hours = Math.floor(elapsed / HOUR_MS);
  return { kind: "relative", text: `${hours} ${hours === 1 ? "hour" : "hours"} ago` };
}

export function getNextPhonePeHistoryTimeUpdateAt(now: number, timestamps: readonly number[]): number | null {
  if (!Number.isFinite(now)) return null;
  let nextUpdateAt: number | null = null;

  for (const createdAt of timestamps) {
    if (!Number.isFinite(createdAt)) continue;
    const elapsed = now - createdAt;
    let boundary: number;
    if (elapsed < 0) boundary = createdAt;
    else if (elapsed < MINUTE_MS) boundary = createdAt + MINUTE_MS;
    else if (elapsed < HOUR_MS) boundary = createdAt + (Math.floor(elapsed / MINUTE_MS) + 1) * MINUTE_MS;
    else if (elapsed < DAY_MS) boundary = createdAt + (Math.floor(elapsed / HOUR_MS) + 1) * HOUR_MS;
    else continue;

    if (boundary > now && (nextUpdateAt === null || boundary < nextUpdateAt)) nextUpdateAt = boundary;
  }

  return nextUpdateAt;
}

export function getPhonePeHistoryRecipientDetails(txn: Transaction): PhonePeHistoryRecipientDetails {
  const upiId = txn.upiId?.trim() ?? "";
  const hasBankAccount = Boolean(txn.accountNumber?.trim());
  const isUpi = txn.paymentMethod === "upi" || (!hasBankAccount && Boolean(upiId));

  if (isUpi) {
    return {
      kind: "upi",
      ...(upiId ? { upiId } : {}),
      paymentMethod: paymentMethodLabel(txn.paymentMethod, upiId),
    };
  }

  const bankId = txn.bankId.trim();
  const bankName = txn.bankName.trim();
  const maskedAccount = maskPhonePeAccount(txn.accountNumber);
  return {
    kind: "bank-account",
    ...(bankId ? { bankId } : {}),
    ...(bankName ? { bankName } : {}),
    ...(maskedAccount ? { maskedAccount } : {}),
  };
}

export function getPhonePeHistoryTransferDetails(
  txn: Transaction,
  linkedSenderAccount?: Pick<MyAccount, "bankId" | "bankName" | "accountNumber">,
): PhonePeHistoryTransferDetails {
  if (txn.type === "sent") {
    const bankId = txn.fromBankId?.trim() || linkedSenderAccount?.bankId.trim();
    const bankName = txn.fromBankName?.trim() || linkedSenderAccount?.bankName.trim();
    const accountNumber = txn.fromAccountMasked?.trim() || linkedSenderAccount?.accountNumber;
    const maskedAccount = maskPhonePeAccount(accountNumber);
    return {
      label: "Debited from",
      ...(bankId ? { bankId } : {}),
      ...(bankName ? { bankName } : {}),
      ...(maskedAccount ? { maskedAccount } : {}),
    };
  }

  const bankId = txn.bankId.trim();
  const bankName = txn.bankName.trim();
  const maskedAccount = maskPhonePeAccount(txn.accountNumber);
  return {
    label: "Credited to",
    ...(bankId ? { bankId } : {}),
    ...(bankName ? { bankName } : {}),
    ...(maskedAccount ? { maskedAccount } : {}),
  };
}