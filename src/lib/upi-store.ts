import { useSyncExternalStore } from "react";

export type Beneficiary = {
  id: string;
  name: string;
  bankId: string;
  bankName: string;
  accountNumber: string;
  nickname?: string;
  mobile?: string;
  createdAt: number;
};

export type Transaction = {
  id: string;
  amount: number;
  type: "sent" | "received";
  status: "success" | "failed" | "processing";
  beneficiaryName: string;
  accountNumber?: string;
  upiId?: string;
  bankId: string;
  bankName: string;
  utr: string;
  txnId: string;
  note?: string;
  createdAt: number;
};

const BENF_KEY = "upi.beneficiaries.v1";
const TXN_KEY = "upi.transactions.v1";

const isBrowser = typeof window !== "undefined";
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

function read<T>(key: string, fallback: T): T {
  if (!isBrowser) return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write<T>(key: string, value: T) {
  if (!isBrowser) return;
  localStorage.setItem(key, JSON.stringify(value));
  invalidateCaches();
  emit();
}

let _benfCache: Beneficiary[] | null = null;
let _benfRaw: string | null = null;
let _txnCache: Transaction[] | null = null;
let _txnRaw: string | null = null;

function invalidateCaches() {
  _benfCache = null;
  _benfRaw = null;
  _txnCache = null;
  _txnRaw = null;
}

export function listBeneficiaries(): Beneficiary[] {
  if (!isBrowser) return _benfCache ?? (_benfCache = []);
  const raw = localStorage.getItem(BENF_KEY);
  if (_benfCache && raw === _benfRaw) return _benfCache;
  _benfRaw = raw;
  try {
    const arr = raw ? (JSON.parse(raw) as Beneficiary[]) : [];
    _benfCache = [...arr].sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    _benfCache = [];
  }
  return _benfCache;
}
export function findBeneficiaryByAccount(account: string): Beneficiary | undefined {
  const a = account.replace(/\s+/g, "");
  if (!a) return undefined;
  return listBeneficiaries().find((b) => b.accountNumber === a);
}
export function saveBeneficiary(input: Omit<Beneficiary, "id" | "createdAt">): Beneficiary {
  const all = listBeneficiaries();
  const existing = all.find((b) => b.accountNumber === input.accountNumber);
  if (existing) {
    const updated = { ...existing, ...input };
    write(
      BENF_KEY,
      all.map((b) => (b.id === existing.id ? updated : b)),
    );
    return updated;
  }
  const b: Beneficiary = { ...input, id: crypto.randomUUID(), createdAt: Date.now() };
  write(BENF_KEY, [b, ...all]);
  return b;
}
export function deleteBeneficiary(id: string) {
  write(
    BENF_KEY,
    listBeneficiaries().filter((b) => b.id !== id),
  );
}

export function listTransactions(): Transaction[] {
  if (!isBrowser) return _txnCache ?? (_txnCache = []);
  const raw = localStorage.getItem(TXN_KEY);
  if (_txnCache && raw === _txnRaw) return _txnCache;
  _txnRaw = raw;
  try {
    const arr = raw ? (JSON.parse(raw) as Transaction[]) : [];
    _txnCache = [...arr].sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    _txnCache = [];
  }
  return _txnCache;
}
export function getTransaction(id: string): Transaction | undefined {
  return listTransactions().find((t) => t.id === id);
}
export function addTransaction(input: Omit<Transaction, "id" | "utr" | "txnId" | "createdAt">): Transaction {
  const t: Transaction = {
    ...input,
    id: crypto.randomUUID(),
    utr: Math.floor(100000000000 + Math.random() * 800000000000).toString(),
    txnId: Math.floor(100000000000 + Math.random() * 800000000000).toString(),
    createdAt: Date.now(),
  };
  write(TXN_KEY, [t, ...listTransactions()]);
  return t;
}

// React hooks
export function useBeneficiaries() {
  return useSyncExternalStore(subscribe, listBeneficiaries, () => []);
}
export function useTransactions() {
  return useSyncExternalStore(subscribe, listTransactions, () => []);
}

// In-flight payment draft (sessionStorage)
export type PaymentDraft = {
  recipientName: string;
  accountNumber?: string;
  upiId?: string;
  bankId: string;
  bankName: string;
  amount?: number;
  note?: string;
  fromBankId: string;
  fromAccountMasked: string;
};
const DRAFT_KEY = "upi.draft.v1";
export function setDraft(d: PaymentDraft) {
  if (!isBrowser) return;
  sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d));
}
export function getDraft(): PaymentDraft | null {
  if (!isBrowser) return null;
  const raw = sessionStorage.getItem(DRAFT_KEY);
  return raw ? (JSON.parse(raw) as PaymentDraft) : null;
}
export function clearDraft() {
  if (!isBrowser) return;
  sessionStorage.removeItem(DRAFT_KEY);
}

// Default "from" account
export const SELF_ACCOUNT = {
  bankId: "federal",
  bankName: "Federal Bank",
  masked: "xx9460",
  balance: 24580.5,
};

export function maskAccount(acc: string) {
  if (!acc) return "";
  const last = acc.slice(-4);
  return `xx${last}`;
}

export function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(n);
}
