import { useSyncExternalStore } from "react";

export type Beneficiary = {
  id: string;
  name: string;
  bankId: string;
  bankName: string;
  accountNumber: string;
  ifsc?: string;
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
  fromBankId?: string;
  fromBankName?: string;
  fromAccountMasked?: string;
  createdAt: number;
};

export type MyAccount = {
  id: string;
  bankId: string;
  bankName: string;
  accountNumber: string; // full
  ifsc?: string;
  holderName: string;
  balance: number;
  isPrimary?: boolean;
  createdAt: number;
};

const BENF_KEY = "upi.beneficiaries.v1";
const TXN_KEY = "upi.transactions.v1";
const ACC_KEY = "upi.accounts.v1";

const isBrowser = typeof window !== "undefined";
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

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
let _accCache: MyAccount[] | null = null;
let _accRaw: string | null = null;

function invalidateCaches() {
  _benfCache = null;
  _benfRaw = null;
  _txnCache = null;
  _txnRaw = null;
  _accCache = null;
  _accRaw = null;
}

/* -------- Beneficiaries -------- */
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
export function getBeneficiary(id: string): Beneficiary | undefined {
  return listBeneficiaries().find((b) => b.id === id);
}
export function saveBeneficiary(input: Omit<Beneficiary, "id" | "createdAt">): Beneficiary {
  const all = listBeneficiaries();
  const existing = all.find((b) => b.accountNumber === input.accountNumber);
  if (existing) {
    const updated = { ...existing, ...input };
    write(BENF_KEY, all.map((b) => (b.id === existing.id ? updated : b)));
    return updated;
  }
  const b: Beneficiary = { ...input, id: crypto.randomUUID(), createdAt: Date.now() };
  write(BENF_KEY, [b, ...all]);
  return b;
}
export function updateBeneficiary(id: string, patch: Partial<Omit<Beneficiary, "id" | "createdAt">>) {
  const all = listBeneficiaries();
  write(BENF_KEY, all.map((b) => (b.id === id ? { ...b, ...patch } : b)));
}
export function deleteBeneficiary(id: string) {
  write(BENF_KEY, listBeneficiaries().filter((b) => b.id !== id));
}

/* -------- Transactions -------- */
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
    utr: Math.floor(1000000000 + Math.random() * 8999999999).toString(),
    txnId: Math.floor(100000000000 + Math.random() * 800000000000).toString(),
    createdAt: Date.now(),
  };
  write(TXN_KEY, [t, ...listTransactions()]);
  // Deduct balance from primary account if sent
  if (t.type === "sent" && t.fromBankId) {
    const accs = listAccounts();
    const next = accs.map((a) =>
      a.bankId === t.fromBankId && a.isPrimary ? { ...a, balance: Math.max(0, a.balance - t.amount) } : a,
    );
    write(ACC_KEY, next);
  }
  return t;
}

/* -------- My Accounts -------- */
const DEFAULT_ACCOUNTS: MyAccount[] = [
  {
    id: "acc-fed-default",
    bankId: "federal-bank",
    bankName: "Federal Bank",
    accountNumber: "100023459460",
    ifsc: "FDRL0001234",
    holderName: "Rahul Sharma",
    balance: 24580.5,
    isPrimary: true,
    createdAt: Date.now(),
  },
  {
    id: "acc-hdfc-default",
    bankId: "hdfc-bank",
    bankName: "HDFC Bank",
    accountNumber: "500011112210",
    ifsc: "HDFC0000123",
    holderName: "Rahul Sharma",
    balance: 8120.0,
    isPrimary: false,
    createdAt: Date.now() - 1000,
  },
];

export function listAccounts(): MyAccount[] {
  if (!isBrowser) return _accCache ?? (_accCache = DEFAULT_ACCOUNTS);
  const raw = localStorage.getItem(ACC_KEY);
  if (_accCache && raw === _accRaw) return _accCache;
  _accRaw = raw;
  try {
    const arr = raw ? (JSON.parse(raw) as MyAccount[]) : null;
    if (!arr || arr.length === 0) {
      _accCache = DEFAULT_ACCOUNTS;
      // seed once
      if (!raw) localStorage.setItem(ACC_KEY, JSON.stringify(DEFAULT_ACCOUNTS));
      _accRaw = localStorage.getItem(ACC_KEY);
    } else {
      _accCache = [...arr].sort((a, b) => (b.isPrimary ? 1 : 0) - (a.isPrimary ? 1 : 0));
    }
  } catch {
    _accCache = DEFAULT_ACCOUNTS;
  }
  return _accCache;
}
export function getPrimaryAccount(): MyAccount {
  const all = listAccounts();
  return all.find((a) => a.isPrimary) ?? all[0];
}
export function setPrimaryAccount(id: string) {
  const all = listAccounts();
  write(ACC_KEY, all.map((a) => ({ ...a, isPrimary: a.id === id })));
}
export function addAccount(input: Omit<MyAccount, "id" | "createdAt" | "isPrimary"> & { isPrimary?: boolean }) {
  const all = listAccounts();
  const a: MyAccount = {
    ...input,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    isPrimary: input.isPrimary ?? all.length === 0,
  };
  let next = [a, ...all];
  if (a.isPrimary) next = next.map((x) => ({ ...x, isPrimary: x.id === a.id }));
  write(ACC_KEY, next);
  return a;
}
export function deleteAccount(id: string) {
  const all = listAccounts();
  const wasPrimary = all.find((a) => a.id === id)?.isPrimary;
  let next = all.filter((a) => a.id !== id);
  if (wasPrimary && next.length > 0) next = next.map((a, i) => ({ ...a, isPrimary: i === 0 }));
  write(ACC_KEY, next);
}

/* -------- React hooks -------- */
export function useBeneficiaries() {
  return useSyncExternalStore(subscribe, listBeneficiaries, () => []);
}
export function useTransactions() {
  return useSyncExternalStore(subscribe, listTransactions, () => []);
}
export function useAccounts() {
  return useSyncExternalStore(subscribe, listAccounts, () => DEFAULT_ACCOUNTS);
}
export function usePrimaryAccount(): MyAccount {
  const accs = useAccounts();
  return accs.find((a) => a.isPrimary) ?? accs[0];
}

/* -------- Draft -------- */
export type PaymentDraft = {
  recipientName: string;
  accountNumber?: string;
  upiId?: string;
  ifsc?: string;
  bankId: string;
  bankName: string;
  amount?: number;
  note?: string;
  fromBankId: string;
  fromAccountMasked: string;
  fromBankName?: string;
  isSavedBeneficiary?: boolean;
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

/* -------- Helpers -------- */
export function buildDraftFrom(partial: Omit<PaymentDraft, "fromBankId" | "fromAccountMasked" | "fromBankName">): PaymentDraft {
  const p = getPrimaryAccount();
  return {
    ...partial,
    fromBankId: p.bankId,
    fromBankName: p.bankName,
    fromAccountMasked: maskAccount(p.accountNumber),
  };
}

export function maskAccount(acc: string) {
  if (!acc) return "";
  const last = acc.slice(-4);
  return `xx${last}`;
}

export function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(n);
}

/* -------- Back-compat shim --------
 * Legacy callers used SELF_ACCOUNT. We expose a getter-based object that reads
 * from the current primary account so older imports keep working.
 */
export const SELF_ACCOUNT = {
  get bankId() {
    return getPrimaryAccount().bankId;
  },
  get bankName() {
    return getPrimaryAccount().bankName;
  },
  get masked() {
    return maskAccount(getPrimaryAccount().accountNumber);
  },
  get balance() {
    return getPrimaryAccount().balance;
  },
};
