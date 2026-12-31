/**
 * Hybrid Supabase-backed store with synchronous read API.
 *
 * Reads come from an in-memory cache (also mirrored to localStorage so the
 * UI renders instantly on reload). On boot we hydrate from Supabase; on
 * every mutation we optimistically update the cache, emit, and write through
 * to Supabase.
 *
 * The synchronous API is preserved so existing screens don't need changes.
 */
import { useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";
import { applyBankLogo, getBank as getBankFromCatalog, getBankByName } from "@/lib/banks";
import { syncBank } from "@/lib/bank-sync.functions";
import { normalizeTxnStatus } from "@/lib/txn-status";
import { resolveTransactionReference } from "@/lib/transaction-reference";
import type { DemoFinalOutcome } from "@/lib/demo-transaction-lifecycle";

/* -------- Types -------- */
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
  status: "success" | "failed" | "processing" | "pending" | "incomplete";
  beneficiaryName: string;
  accountNumber?: string;
  upiId?: string;
  paymentMethod?: "upi" | "bank_transfer";
  bankId: string;
  bankName: string;
  utr: string;
  txnId: string;
  note?: string;
  fromAccountId?: string;
  fromBankId?: string;
  fromBankName?: string;
  fromAccountMasked?: string;
  createdAt: number;
  demoCreatedAt?: number;
  demoFinalizeAt?: number;
  demoFinalOutcome?: DemoFinalOutcome;
  demoFinalizedAt?: number;
  demoReviewRequired?: boolean;
};

export type MyAccount = {
  id: string;
  bankId: string;
  bankName: string;
  accountNumber: string;
  ifsc?: string;
  branchName?: string;
  holderName: string;
  balance: number;
  isPrimary?: boolean;
  accountType?: string;
  isActive?: boolean;
  createdAt: number;
};

/* -------- Owner identity --------
 * Each browser/device retains its own anonymous account; no registration flow
 * is required. The server-side Admin password gate is separate from this data identity.
 */
const isBrowser = typeof window !== "undefined";

let _ownerId: string | null = null;
let _authPromise: Promise<string> | null = null;

async function ensureAuth(): Promise<string> {
  if (_ownerId) return _ownerId;
  if (_authPromise) return _authPromise;
  _authPromise = (async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    let user = sessionData.session?.user ?? null;
    if (!user) {
      const { data, error } = await supabase.auth.signInAnonymously();
      if (error) throw error;
      user = data.user;
    }
    _ownerId = user?.id ?? "";
    if (isBrowser && user?.id) {
      const cachedOwner = localStorage.getItem(CACHE_OWNER_KEY);
      if (cachedOwner === null) localStorage.setItem(CACHE_OWNER_KEY, user.id);
      else if (cachedOwner !== user.id) clearOwnerCache();
      localStorage.setItem(CACHE_OWNER_KEY, user.id);
    }
    installAuthStateListener();
    return _ownerId;
  })();
  return _authPromise;
}

/* -------- Cache (localStorage mirror) -------- */
const BENF_KEY = "upi.beneficiaries.v2";
const TXN_KEY = "upi.transactions.v2";
const ACC_KEY = "upi.accounts.v2";
const CACHE_OWNER_KEY = "upi.cache.owner.v1";

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

let _benf: Beneficiary[] = [];
let _txn: Transaction[] = [];
let _acc: MyAccount[] = [];
let _hydrated = false;
let _hydrating: Promise<void> | null = null;
export type OwnerDataLoadState = { status: "loading" | "ready" | "error"; message: string };
const EMPTY_OWNER_DATA_LOAD_STATE: OwnerDataLoadState = { status: "loading", message: "" };
let _ownerDataLoadState: OwnerDataLoadState = EMPTY_OWNER_DATA_LOAD_STATE;
let _ownerRealtimeId: string | null = null;
let _ownerRealtimeChannel: ReturnType<typeof supabase.channel> | null = null;
let _ownerTransactionRealtimeChannel: ReturnType<typeof supabase.channel> | null = null;
let _bankRealtimeStarted = false;

function loadCache<T>(key: string): T[] {
  if (!isBrowser) return [];
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}
function saveCache<T>(key: string, value: T[]) {
  if (!isBrowser) return;
  localStorage.setItem(key, JSON.stringify(value));
}

if (isBrowser) {
  _benf = loadCache<Beneficiary>(BENF_KEY);
  _txn = loadCache<Transaction>(TXN_KEY);
  _acc = loadCache<MyAccount>(ACC_KEY);
}

function clearOwnerCache() {
  _benf = [];
  _txn = [];
  _acc = [];
  if (isBrowser) {
    localStorage.removeItem(BENF_KEY);
    localStorage.removeItem(TXN_KEY);
    localStorage.removeItem(ACC_KEY);
    localStorage.removeItem(CACHE_OWNER_KEY);
  }
  emit();
}

let authStateListenerInstalled = false;
function installAuthStateListener() {
  if (!isBrowser || authStateListenerInstalled) return;
  authStateListenerInstalled = true;
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT") {
      _ownerId = null;
      _authPromise = null;
      _hydrated = false;
      _hydrating = null;
      clearOwnerCache();
      return;
    }
    if (!session?.user || event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED") return;
    const nextOwner = session.user.id;
    if (_ownerId === nextOwner) return;
    const previousOwner = _ownerId;
    _ownerId = nextOwner;
    _authPromise = Promise.resolve(nextOwner);
    _hydrated = false;
    _hydrating = null;
    if (previousOwner && previousOwner !== nextOwner) clearOwnerCache();
    if (isBrowser) localStorage.setItem(CACHE_OWNER_KEY, nextOwner);
    void hydrate();
    void startOwnerRealtime(nextOwner);
  });
}

/* -------- DB row mappers -------- */
type DBBenf = {
  id: string;
  bank_id: string;
  account_holder: string;
  account_number: string;
  ifsc: string | null;
  nickname: string | null;
  mobile: string | null;
  created_at: string;
};
type DBAcc = {
  id: string;
  bank_id: string;
  holder_name: string;
  account_number: string;
  ifsc: string | null;
  branch_name: string | null;
  available_balance: number | string;
  is_primary: boolean;
  account_type?: string | null;
  is_active?: boolean | null;
  created_at: string;
};
type DBTxn = {
  id: string;
  sender_account_id: string | null;
  sender_bank_id: string | null;
  sender_bank_name: string | null;
  sender_account_masked: string | null;
  receiver_name: string;
  receiver_bank_id: string | null;
  receiver_bank: string | null;
  receiver_account: string | null;
  receiver_upi_id: string | null;
  payment_method?: string | null;
  amount: number | string;
  utr: string;
  app_reference: string | null;
  transaction_id: string;
  status: string;
  type: string;
  note: string | null;
  created_at: string;
  demo_created_at?: string | null;
  demo_finalize_at?: string | null;
  demo_final_outcome?: string | null;
  demo_finalized_at?: string | null;
  demo_review_required?: boolean | null;
};

function bankNameFor(bankId: string, fallback?: string): string {
  return getBankFromCatalog(bankId)?.name ?? fallback ?? bankId;
}

function mapBenf(r: DBBenf): Beneficiary {
  return {
    id: r.id,
    name: r.account_holder,
    bankId: r.bank_id,
    bankName: bankNameFor(r.bank_id),
    accountNumber: r.account_number,
    ifsc: r.ifsc ?? undefined,
    nickname: r.nickname ?? undefined,
    mobile: r.mobile ?? undefined,
    createdAt: new Date(r.created_at).getTime(),
  };
}
function mapAcc(r: DBAcc): MyAccount {
  return {
    id: r.id,
    bankId: r.bank_id,
    bankName: bankNameFor(r.bank_id),
    accountNumber: r.account_number,
    ifsc: r.ifsc ?? undefined,
    branchName: r.branch_name ?? undefined,
    holderName: r.holder_name,
    balance: Number(r.available_balance),
    isPrimary: r.is_primary,
    accountType: r.account_type ?? "Savings",
    isActive: r.is_active ?? true,
    createdAt: new Date(r.created_at).getTime(),
  };
}
function mapTxn(r: DBTxn): Transaction {
  return {
    id: r.id,
    amount: Number(r.amount),
    type: (r.type as "sent" | "received") || "sent",
    status: normalizeTxnStatus(r.status),
    beneficiaryName: r.receiver_name?.trim() || (r.receiver_upi_id ? "UPI Recipient" : "Recipient"),
    accountNumber: r.receiver_account ?? undefined,
    upiId: r.receiver_upi_id ?? undefined,
    paymentMethod: r.payment_method === "upi" || r.payment_method === "bank_transfer"
      ? r.payment_method
      : r.receiver_upi_id
        ? "upi"
        : "bank_transfer",
    bankId: r.receiver_bank_id ?? "",
    bankName: r.receiver_bank ?? bankNameFor(r.receiver_bank_id ?? ""),
    utr: r.utr,
    txnId: resolveTransactionReference(r.app_reference, r.transaction_id),
    note: r.note ?? undefined,
    fromAccountId: r.sender_account_id ?? undefined,
    fromBankId: r.sender_bank_id ?? undefined,
    fromBankName: r.sender_bank_name ?? undefined,
    fromAccountMasked: r.sender_account_masked ?? undefined,
    createdAt: new Date(r.created_at).getTime(),
    ...(r.demo_created_at ? { demoCreatedAt: new Date(r.demo_created_at).getTime() } : {}),
    ...(r.demo_finalize_at ? { demoFinalizeAt: new Date(r.demo_finalize_at).getTime() } : {}),
    ...(r.demo_final_outcome === "success" || r.demo_final_outcome === "failed" ? { demoFinalOutcome: r.demo_final_outcome } : {}),
    ...(r.demo_finalized_at ? { demoFinalizedAt: new Date(r.demo_finalized_at).getTime() } : {}),
    ...(r.demo_review_required !== undefined ? { demoReviewRequired: r.demo_review_required === true } : {}),
  };
}

async function fetchAllOwnerTransactions(ownerId: string): Promise<DBTxn[]> {
  const pageSize = 1000;
  const transactions: DBTxn[] = [];

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from("transactions")
      .select("*")
      .eq("owner_id", ownerId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (error) throw error;
    const page = (data ?? []) as DBTxn[];
    transactions.push(...page);
    if (page.length < pageSize) return transactions;
  }
}

/* -------- Hydration from Supabase -------- */

export async function hydrate(): Promise<void> {
  if (!isBrowser) return;
  if (_hydrated) return;
  if (_hydrating) return _hydrating;
  _hydrating = (async () => {
    try {
      const owner = await ensureAuth();
      const [benfs, accs, txns, banks] = await Promise.all([
        supabase
          .from("beneficiaries")
          .select("*")
          .eq("owner_id", owner)
          .order("created_at", { ascending: false }),
        supabase
          .from("accounts")
          .select("*")
          .eq("owner_id", owner)
          .order("created_at", { ascending: true }),
        fetchAllOwnerTransactions(owner),
        supabase.from("banks").select("id, logo_url").eq("is_active", true),
      ]);

      // Overlay logo URLs from the database onto the static catalog so any
      // logo added in Supabase shows up everywhere without code changes.
      for (const row of (banks.data ?? []) as { id: string; logo_url: string | null }[]) {
        applyBankLogo(row.id, row.logo_url);
      }


      let accounts = (accs.data ?? []).map((r) => mapAcc(r as DBAcc));

      // Seed default Federal Bank account on first launch
      if (accounts.length === 0) {
        const { data: seeded } = await supabase
          .from("accounts")
          .insert({
            owner_id: owner,
            bank_id: "federal-bank",
            holder_name: "Rahul Sharma",
            account_number: "100023459460",
            ifsc: "FDRL0001234",
            available_balance: 5000,
            is_primary: true,
          })
          .select()
          .single();
        if (seeded) accounts = [mapAcc(seeded as DBAcc)];
      }

      _benf = (benfs.data ?? []).map((r) => mapBenf(r as DBBenf));
      _acc = accounts.sort(
        (a, b) => (b.isPrimary ? 1 : 0) - (a.isPrimary ? 1 : 0),
      );
      _txn = txns.map(mapTxn);

      saveCache(BENF_KEY, _benf);
      saveCache(ACC_KEY, _acc);
      saveCache(TXN_KEY, _txn);
      _hydrated = true;
      _ownerDataLoadState = { status: "ready", message: "" };
      emit();
    } catch (err) {
      _ownerDataLoadState = { status: "error", message: "Saved account data could not be loaded." };
      emit();
      console.error("[upi-store] hydrate failed", err);
    }
  })();
  return _hydrating;
}

if (isBrowser) {
  // Kick off in background; UI shows cached data immediately.
  void hydrate();
}


/* -------- Bank id validation -------- */
const _verifiedBankIds = new Set<string>();

/**
 * Resolves a bank identifier to a primary key that exists in the `banks`
 * table. Accepts a catalog id or a bank *name* (never stored as an id), and
 * creates/syncs the row from the static catalog when it is missing.
 */
export async function resolveBankId(bankId?: string | null, bankName?: string | null): Promise<string> {
  let id = (bankId ?? "").trim();
  if (!getBankFromCatalog(id)) {
    // maybe a bank name was passed instead of an id
    const byName = getBankByName(id) ?? getBankByName(bankName ?? undefined);
    if (byName) id = byName.id;
  }
  const catalog = getBankFromCatalog(id);
  if (!catalog) throw new Error(`Please select a valid bank (unknown bank "${bankId ?? ""}")`);
  if (_verifiedBankIds.has(catalog.id)) return catalog.id;

  const { data } = await supabase.from("banks").select("id").eq("id", catalog.id).maybeSingle();
  if (!data) {
    try {
      await syncBank({ data: { id: catalog.id } });
    } catch (e) {
      console.error("[resolveBankId] sync failed", e);
      throw new Error(`Bank "${catalog.name}" is not available yet. Please try again.`);
    }
  }
  _verifiedBankIds.add(catalog.id);
  return catalog.id;
}

/* -------- Beneficiaries -------- */
export function listBeneficiaries(): Beneficiary[] {
  return _benf;
}
export function findBeneficiaryByAccount(account: string): Beneficiary | undefined {
  const a = account.replace(/\s+/g, "");
  if (!a) return undefined;
  return _benf.find((b) => b.accountNumber === a);
}
export function findBeneficiaryByUpi(upi: string): Beneficiary | undefined {
  const u = upi.trim().toLowerCase();
  if (!u) return undefined;
  return _benf.find((b) => b.bankId === "upi" && b.accountNumber.toLowerCase() === u);
}
export function getBeneficiary(id: string): Beneficiary | undefined {
  return _benf.find((b) => b.id === id);
}


export async function saveBeneficiary(
  input: Omit<Beneficiary, "id" | "createdAt">,
): Promise<Beneficiary> {
  const owner = await ensureAuth();
  const bankId = await resolveBankId(input.bankId, input.bankName);
  input = { ...input, bankId };
  const existing = _benf.find((b) => b.accountNumber === input.accountNumber);
  if (existing) {
    // Update existing
    const { data } = await supabase
      .from("beneficiaries")
      .update({
        bank_id: input.bankId,
        account_holder: input.name,
        ifsc: input.ifsc ?? null,
        nickname: input.nickname ?? null,
        mobile: input.mobile ?? null,
      })
      .eq("id", existing.id)
      .select()
      .single();
    const next = data ? mapBenf(data as DBBenf) : { ...existing, ...input };
    _benf = _benf.map((b) => (b.id === existing.id ? next : b));
    saveCache(BENF_KEY, _benf);
    emit();
    return next;
  }
  const { data, error } = await supabase
    .from("beneficiaries")
    .insert({
      owner_id: owner,
      bank_id: input.bankId,
      account_holder: input.name,
      account_number: input.accountNumber,
      ifsc: input.ifsc ?? null,
      nickname: input.nickname ?? null,
      mobile: input.mobile ?? null,
    })
    .select()
    .single();
  if (error || !data) {
    console.error("[saveBeneficiary]", error);
    throw error ?? new Error("Failed to save beneficiary");
  }
  const created = mapBenf(data as DBBenf);
  _benf = [created, ..._benf];
  saveCache(BENF_KEY, _benf);
  emit();
  return created;
}

export async function updateBeneficiary(
  id: string,
  patch: Partial<Omit<Beneficiary, "id" | "createdAt">>,
) {
  const dbPatch: {
    account_holder?: string;
    bank_id?: string;
    account_number?: string;
    ifsc?: string | null;
    nickname?: string | null;
    mobile?: string | null;
  } = {};
  if (patch.name !== undefined) dbPatch.account_holder = patch.name;
  if (patch.bankId !== undefined) dbPatch.bank_id = await resolveBankId(patch.bankId, patch.bankName);
  if (patch.accountNumber !== undefined) dbPatch.account_number = patch.accountNumber;
  if (patch.ifsc !== undefined) dbPatch.ifsc = patch.ifsc ?? null;
  if (patch.nickname !== undefined) dbPatch.nickname = patch.nickname ?? null;
  if (patch.mobile !== undefined) dbPatch.mobile = patch.mobile ?? null;

  const { data } = await supabase
    .from("beneficiaries")
    .update(dbPatch)
    .eq("id", id)
    .select()
    .single();

  if (data) {
    const updated = mapBenf(data as DBBenf);
    _benf = _benf.map((b) => (b.id === id ? updated : b));
    saveCache(BENF_KEY, _benf);
    emit();
  }
}

export async function deleteBeneficiary(id: string) {
  await supabase.from("beneficiaries").delete().eq("id", id);
  _benf = _benf.filter((b) => b.id !== id);
  saveCache(BENF_KEY, _benf);
  emit();
}

/* -------- Transactions -------- */
export function listTransactions(): Transaction[] {
  return _txn;
}
export function getTransaction(id: string): Transaction | undefined {
  return _txn.find((t) => t.id === id);
}

/**
 * Process payment atomically via RPC: deducts balance + inserts transaction.
 * Updates local cache for accounts and transactions on success.
 */
export async function processPayment(args: {
  senderAccountId: string;
  beneficiaryId?: string | null;
  receiverName: string;
  receiverBankId?: string;
  receiverBank?: string;
  receiverAccount?: string;
  receiverUpiId?: string;
  amount: number;
  note?: string;
}): Promise<Transaction> {
  const owner = await ensureAuth();
  if (!isValidUuid(args.senderAccountId)) {
    throw new Error(
      "Your account is still loading. Please wait a moment and try again.",
    );
  }
  if (args.beneficiaryId && !isValidUuid(args.beneficiaryId)) {
    // Beneficiary id is optional; drop invalid values instead of failing.
    args.beneficiaryId = null;
  }
  const { data, error } = await supabase.rpc("process_payment", {
    p_owner_id: owner,
    p_sender_account_id: args.senderAccountId,
    p_beneficiary_id: args.beneficiaryId ?? (null as unknown as string),
    p_receiver_name: args.receiverName,
    p_receiver_bank_id: (args.receiverBankId ?? null) as unknown as string,
    p_receiver_bank: (args.receiverBank ?? null) as unknown as string,
    p_receiver_account: (args.receiverAccount ?? null) as unknown as string,
    p_receiver_upi_id: (args.receiverUpiId ?? null) as unknown as string,
    p_amount: args.amount,
    p_note: (args.note ?? null) as unknown as string,
  });
  if (error || !data) {
    console.error("[processPayment]", error, args);
    throw error ?? new Error("Payment failed");
  }
  const row = (Array.isArray(data) ? data[0] : data) as DBTxn;
  const txn = mapTxn(row);

  _txn = [txn, ..._txn];
  saveCache(TXN_KEY, _txn);
  // Refresh balance for sender account locally
  _acc = _acc.map((a) =>
    a.id === args.senderAccountId ? { ...a, balance: a.balance - args.amount } : a,
  );
  saveCache(ACC_KEY, _acc);
  emit();
  return txn;
}

/* -------- Accounts -------- */
export function listAccounts(): MyAccount[] {
  return _acc;
}
export function getAccount(id: string): MyAccount | undefined {
  return _acc.find((account) => account.id === id);
}
export function getPrimaryAccount(): MyAccount {
  return _acc.find((a) => a.isPrimary) ?? _acc[0] ?? FALLBACK_ACCOUNT;
}

const FALLBACK_ACCOUNT: MyAccount = {
  id: "",
  bankId: "federal-bank",
  bankName: "Federal Bank",
  accountNumber: "100023459460",
  ifsc: "FDRL0001234",
  holderName: "Rahul Sharma",
  balance: 0,
  isPrimary: true,
  createdAt: Date.now(),
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isValidUuid(v: unknown): v is string {
  return typeof v === "string" && UUID_RE.test(v);
}
export function isAccountReady(): boolean {
  const p = _acc.find((a) => a.isPrimary) ?? _acc[0];
  return !!p && isValidUuid(p.id);
}
export function formatDateDMY(d: Date | number): string {
  const dt = typeof d === "number" ? new Date(d) : d;
  const dd = String(dt.getDate()).padStart(2, "0");
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${dt.getFullYear()}`;
}
export function formatTimeHM(d: Date | number): string {
  const dt = typeof d === "number" ? new Date(d) : d;
  return dt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
}

export async function setPrimaryAccount(id: string) {
  const owner = await ensureAuth();
  // Clear all then set one — two-step to keep policies simple
  await supabase.from("accounts").update({ is_primary: false }).eq("owner_id", owner);
  await supabase.from("accounts").update({ is_primary: true }).eq("id", id);
  _acc = _acc
    .map((a) => ({ ...a, isPrimary: a.id === id }))
    .sort((a, b) => (b.isPrimary ? 1 : 0) - (a.isPrimary ? 1 : 0));
  saveCache(ACC_KEY, _acc);
  emit();
}

export async function addAccount(
  input: Omit<MyAccount, "id" | "createdAt" | "isPrimary"> & { isPrimary?: boolean },
): Promise<MyAccount> {
  const owner = await ensureAuth();
  const bankId = await resolveBankId(input.bankId, input.bankName);
  input = { ...input, bankId };
  const makePrimary = input.isPrimary ?? _acc.length === 0;
  if (makePrimary) {
    await supabase.from("accounts").update({ is_primary: false }).eq("owner_id", owner);
  }
  const { data, error } = await supabase
    .from("accounts")
    .insert({
      owner_id: owner,
      bank_id: input.bankId,
      holder_name: input.holderName,
      account_number: input.accountNumber,
      ifsc: input.ifsc ?? null,
      available_balance: input.balance,
      is_primary: makePrimary,
    })
    .select()
    .single();
  if (error || !data) throw error ?? new Error("Failed to add account");
  const created = mapAcc(data as DBAcc);
  let next = [created, ..._acc];
  if (makePrimary) next = next.map((a) => ({ ...a, isPrimary: a.id === created.id }));
  next.sort((a, b) => (b.isPrimary ? 1 : 0) - (a.isPrimary ? 1 : 0));
  _acc = next;
  saveCache(ACC_KEY, _acc);
  emit();
  return created;
}

export async function deleteAccount(id: string) {
  const wasPrimary = _acc.find((a) => a.id === id)?.isPrimary;
  await supabase.from("accounts").delete().eq("id", id);
  let next = _acc.filter((a) => a.id !== id);
  if (wasPrimary && next.length > 0) {
    const newPrimary = next[0];
    await supabase.from("accounts").update({ is_primary: true }).eq("id", newPrimary.id);
    next = next.map((a, i) => ({ ...a, isPrimary: i === 0 }));
  }
  _acc = next;
  saveCache(ACC_KEY, _acc);
  emit();
}

/**
 * Balance edits are ADMIN-ONLY: the write goes through an admin-gated server
 * function (service role) and the database rejects balance changes made with
 * the app's user role, so the normal UI can never change a balance.
 */
export async function updateAccountBalance(id: string, balance: number) {
  const { adminUpdateAccount } = await import("./admin.functions");
  await adminUpdateAccount({ data: { id, patch: { available_balance: balance } } });
  _acc = _acc.map((a) => (a.id === id ? { ...a, balance } : a));
  saveCache(ACC_KEY, _acc);
  emit();
}


/* -------- React hooks -------- */
const EMPTY_BENF: Beneficiary[] = [];
const EMPTY_TXN: Transaction[] = [];
const EMPTY_ACC: MyAccount[] = [];
export function useBeneficiaries() {
  return useSyncExternalStore(subscribe, listBeneficiaries, () => EMPTY_BENF);
}
export function useTransactions() {
  return useSyncExternalStore(subscribe, listTransactions, () => EMPTY_TXN);
}
export function useAccounts() {
  return useSyncExternalStore(subscribe, listAccounts, () => EMPTY_ACC);
}
export function useOwnerDataLoadState() {
  return useSyncExternalStore(subscribe, () => _ownerDataLoadState, () => EMPTY_OWNER_DATA_LOAD_STATE);
}
export function usePrimaryAccount(): MyAccount {
  const accs = useAccounts();
  return accs.find((a) => a.isPrimary) ?? accs[0] ?? FALLBACK_ACCOUNT;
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
  fromAccountId: string;
  fromAccountMasked: string;
  fromBankName?: string;
  isSavedBeneficiary?: boolean;
  beneficiaryId?: string;
};
const DRAFT_KEY = "upi.draft.v2";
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

export function buildDraftFrom(
  partial: Omit<
    PaymentDraft,
    "fromBankId" | "fromAccountMasked" | "fromBankName" | "fromAccountId"
  >,
): PaymentDraft {
  const p = getPrimaryAccount();
  return {
    ...partial,
    fromBankId: p.bankId,
    fromBankName: p.bankName,
    fromAccountMasked: maskAccount(p.accountNumber),
    fromAccountId: p.id,
  };
}

export function maskAccount(acc: string) {
  if (!acc) return "";
  const last = acc.slice(-4);
  return `xx${last}`;
}

export function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(n);
}

/* -------- Back-compat shim -------- */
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

/* -------- Legacy addTransaction shim (kept for older callers) -------- */
export async function addTransaction(
  input: Omit<Transaction, "id" | "utr" | "txnId" | "createdAt"> & { beneficiaryId?: string },
): Promise<Transaction> {
  await hydrate();
  const sender = _acc.find((a) => a.isPrimary) ?? _acc[0];
  if (!sender || !isValidUuid(sender.id)) {
    throw new Error(
      "Your account is still loading. Please wait a moment and try again.",
    );
  }
  return processPayment({
    senderAccountId: sender.id,
    beneficiaryId: input.beneficiaryId,
    receiverName: input.beneficiaryName,
    receiverBankId: input.bankId,
    receiverBank: input.bankName,
    receiverAccount: input.accountNumber,
    receiverUpiId: input.upiId,
    amount: input.amount,
    note: input.note,
  });
}

/* ================= Banks store (admin + realtime) ================= */
export type BankRow = {
  id: string;
  name: string;
  short: string;
  color: string;
  category: string;
  logoUrl: string | null;
  isActive: boolean;
};
type DBBank = {
  id: string;
  bank_name: string;
  short: string;
  color: string;
  category: string;
  logo_url: string | null;
  is_active: boolean;
};
function mapBank(r: DBBank): BankRow {
  return {
    id: r.id,
    name: r.bank_name,
    short: r.short,
    color: r.color,
    category: r.category,
    logoUrl: r.logo_url,
    isActive: r.is_active,
  };
}

let _banks: BankRow[] = [];
const bankListeners = new Set<() => void>();
const emitBanks = () => bankListeners.forEach((l) => l());
const subscribeBanks = (l: () => void) => {
  bankListeners.add(l);
  return () => {
    bankListeners.delete(l);
  };
};

const byName = (a: BankRow, b: BankRow) =>
  (a.name ?? "").localeCompare(b.name ?? "", "en", { sensitivity: "base" });
export function listBanks(): BankRow[] {
  return _banks;
}
const EMPTY_BANKS: BankRow[] = [];
export function useBanks() {
  return useSyncExternalStore(subscribeBanks, listBanks, () => EMPTY_BANKS);
}

let _banksHydrated = false;
export async function hydrateBanks() {
  if (!isBrowser || _banksHydrated) return;
  _banksHydrated = true;
  const { data } = await supabase
    .from("banks")
    .select("id, bank_name, short, color, category, logo_url, is_active")
    .order("bank_name", { ascending: true });
  if (data) {
    _banks = (data as DBBank[]).map(mapBank).sort(byName);
    for (const b of _banks) applyBankLogo(b.id, b.logoUrl);
    emitBanks();
    emit();
  }
}
if (isBrowser) void hydrateBanks();

/* ================= Realtime wiring ================= */
async function refetchOwnerData(owner: string) {
  const [benfs, accs, txns] = await Promise.all([
    supabase.from("beneficiaries").select("*").eq("owner_id", owner).order("created_at", { ascending: false }),
    supabase.from("accounts").select("*").eq("owner_id", owner).order("created_at", { ascending: true }),
    fetchAllOwnerTransactions(owner).catch((error: unknown) => {
      console.error("[upi-store] transaction refetch failed", error);
      return null;
    }),
  ]);
  if (benfs.data) {
    _benf = (benfs.data as DBBenf[]).map(mapBenf);
    saveCache(BENF_KEY, _benf);
  }
  if (accs.data) {
    _acc = (accs.data as DBAcc[]).map(mapAcc).sort((a, b) => (b.isPrimary ? 1 : 0) - (a.isPrimary ? 1 : 0));
    saveCache(ACC_KEY, _acc);
  }
  if (txns) {
    _txn = txns.map(mapTxn);
    saveCache(TXN_KEY, _txn);
  }
  emit();
}

async function startOwnerRealtime(owner: string) {
  if (!isBrowser || _ownerRealtimeId === owner) return;
  if (_ownerRealtimeChannel) await supabase.removeChannel(_ownerRealtimeChannel);
  if (_ownerTransactionRealtimeChannel) await supabase.removeChannel(_ownerTransactionRealtimeChannel);
  _ownerRealtimeId = owner;
  _ownerRealtimeChannel = supabase
    .channel(`owner_data_rt_${owner}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "accounts", filter: `owner_id=eq.${owner}` }, () => refetchOwnerData(owner))
    .on("postgres_changes", { event: "*", schema: "public", table: "beneficiaries", filter: `owner_id=eq.${owner}` }, () => refetchOwnerData(owner))
    .subscribe();
  _ownerTransactionRealtimeChannel = supabase
    .channel(`transactions:${owner}`, { config: { private: true } })
    .on("broadcast", { event: "transactions.changed" }, () => {
      void refetchOwnerData(owner);
    })
    .subscribe();
}

export async function startRealtime() {
  if (!isBrowser) return;
  const owner = await ensureAuth();
  await startOwnerRealtime(owner);
  if (_bankRealtimeStarted) return;
  _bankRealtimeStarted = true;
  supabase
    .channel("banks_rt")
    .on("postgres_changes", { event: "*", schema: "public", table: "banks" }, (payload) => {
      const row = payload.new as DBBank | null;
      if (!row || !row.id) return;
      const mapped = mapBank(row);
      applyBankLogo(mapped.id, mapped.logoUrl);
      const idx = _banks.findIndex((b) => b.id === mapped.id);
      if (idx >= 0) _banks[idx] = mapped;
      else _banks = [..._banks, mapped];
      _banks = [..._banks].sort(byName);
      emitBanks();
      emit();
    })
    .subscribe();
}
if (isBrowser) void startRealtime();

/* ================= Admin edit helpers ================= */
export async function updateAccountFull(
  id: string,
  patch: Partial<Pick<MyAccount, "bankId" | "holderName" | "accountNumber" | "ifsc" | "branchName" | "balance" | "accountType" | "isActive" | "isPrimary">>,
) {
  const owner = await ensureAuth();
  const dbPatch: Record<string, unknown> = {};
  if (patch.bankId !== undefined) dbPatch.bank_id = await resolveBankId(patch.bankId);
  if (patch.holderName !== undefined) dbPatch.holder_name = patch.holderName;
  if (patch.accountNumber !== undefined) dbPatch.account_number = patch.accountNumber;
  if (patch.ifsc !== undefined) dbPatch.ifsc = patch.ifsc ?? null;
  if (patch.branchName !== undefined) dbPatch.branch_name = patch.branchName ?? null;
  if (patch.balance !== undefined) dbPatch.available_balance = patch.balance;
  if (patch.accountType !== undefined) dbPatch.account_type = patch.accountType;
  if (patch.isActive !== undefined) dbPatch.is_active = patch.isActive;
  if (patch.isPrimary !== undefined) dbPatch.is_primary = patch.isPrimary;
  // Admin-gated server function (service role); user role cannot write these.
  const { adminUpdateAccount } = await import("./admin.functions");
  await adminUpdateAccount({ data: { id, ownerId: owner, patch: dbPatch } });
  await refetchOwnerData(owner);
}

export async function saveAccountDrafts(
  accounts: Array<Pick<MyAccount, "id" | "bankId" | "holderName" | "accountNumber" | "ifsc" | "balance" | "accountType" | "isActive" | "isPrimary"> & Pick<Partial<MyAccount>, "branchName">>,
  deletedIds: string[],
) {
  const owner = await ensureAuth();
  const normalized = [];
  for (const account of accounts) {
    normalized.push({
      ...account,
      id: isValidUuid(account.id) ? account.id : undefined,
      bankId: await resolveBankId(account.bankId),
      accountType: account.accountType ?? "Savings",
      branchName: account.branchName ?? "",
      isActive: account.isActive ?? true,
      isPrimary: account.isPrimary ?? false,
    });
  }
  const { adminSaveAccounts } = await import("./admin.functions");
  const rows = await adminSaveAccounts({ data: { ownerId: owner, accounts: normalized, deletedIds } });
  _acc = (rows as DBAcc[]).map(mapAcc).sort((a, b) => (b.isPrimary ? 1 : 0) - (a.isPrimary ? 1 : 0));
  saveCache(ACC_KEY, _acc);
  emit();
}


export async function adjustBalance(id: string, delta: number) {
  const acc = _acc.find((a) => a.id === id);
  if (!acc) return;
  const next = Math.max(0, acc.balance + delta);
  await updateAccountBalance(id, next);
}
export async function setBalance(id: string, balance: number) {
  await updateAccountBalance(id, Math.max(0, balance));
}

export async function updateTransaction(
  id: string,
  patch: Partial<{
    amount: number;
    type: "sent" | "received";
    status: string;
    utr: string;
    createdAt: number;
    fromBankId: string;
    fromBankName: string;
    bankId: string;
    bankName: string;
    fromAccountMasked: string;
    accountNumber: string;
    upiId: string;
    beneficiaryName: string;
    note: string;
  }>,
) {
  const owner = await ensureAuth();
  const dbPatch: Record<string, unknown> = {};
  if (patch.amount !== undefined) dbPatch.amount = patch.amount;
  if (patch.type !== undefined) dbPatch.type = patch.type;
  if (patch.status !== undefined) dbPatch.status = patch.status;
  if (patch.utr !== undefined) dbPatch.utr = patch.utr;
  if (patch.createdAt !== undefined) dbPatch.created_at = new Date(patch.createdAt).toISOString();
  if (patch.fromBankId !== undefined) dbPatch.sender_bank_id = patch.fromBankId || null;
  if (patch.fromBankName !== undefined) dbPatch.sender_bank_name = patch.fromBankName;
  if (patch.bankId !== undefined) dbPatch.receiver_bank_id = patch.bankId || null;
  if (patch.bankName !== undefined) dbPatch.receiver_bank = patch.bankName;
  if (patch.fromAccountMasked !== undefined) dbPatch.sender_account_masked = patch.fromAccountMasked;
  if (patch.accountNumber !== undefined) dbPatch.receiver_account = patch.accountNumber || null;
  if (patch.upiId !== undefined) dbPatch.receiver_upi_id = patch.upiId || null;
  if (patch.beneficiaryName !== undefined) dbPatch.receiver_name = patch.beneficiaryName;
  if (patch.note !== undefined) dbPatch.note = patch.note;
  await supabase.from("transactions").update(dbPatch as never).eq("id", id);
  await refetchOwnerData(owner);
}

export async function deleteTransaction(id: string) {
  await supabase.from("transactions").delete().eq("id", id);
  _txn = _txn.filter((t) => t.id !== id);
  saveCache(TXN_KEY, _txn);
  emit();
}

/** Generate a unique 12-digit UTR (checked against known + DB transactions). */
export async function generateUniqueUtr(): Promise<string> {
  const gen = () => String(Math.floor(100000000000 + Math.random() * 900000000000));
  for (let i = 0; i < 12; i++) {
    const utr = gen();
    if (_txn.some((t) => t.utr === utr)) continue;
    const { data } = await supabase.from("transactions").select("id").eq("utr", utr).limit(1);
    if (!data || data.length === 0) return utr;
  }
  return gen();
}
