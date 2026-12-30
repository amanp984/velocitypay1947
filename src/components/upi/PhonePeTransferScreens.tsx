import { Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  Clock3,
  CreditCard,
  Landmark,
  Loader2,
  Plus,
  Search,
  Smartphone,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { BankLogo } from "@/components/upi/BankLogo";
import { BankPicker } from "@/components/upi/BankPicker";
import { MobileShell } from "@/components/upi/MobileShell";
import { PhonePeHomeIllustration } from "@/components/upi/PhonePeHomeIllustrations";
import { useBankRecord } from "@/hooks/use-bank-record";
import { getBank } from "@/lib/banks";
import { useAppSettings, type AppSettings } from "@/lib/app-settings";
import { isPhonePeGloballyActive } from "@/lib/active-interface";
import { getInitials } from "@/lib/initials";
import { maskUpiId } from "@/lib/upi-recipient";
import {
  addAccount,
  buildDraftFrom,
  formatINR,
  maskAccount,
  setDraft,
  useAccounts,
  useBeneficiaries,
  useOwnerDataLoadState,
  useTransactions,
  type Beneficiary,
  type MyAccount,
} from "@/lib/upi-store";

type RecipientSuggestion = {
  key: string;
  name: string;
  bankId: string;
  bankName: string;
  accountNumber?: string;
  upiId?: string;
  mobile?: string;
  ifsc?: string;
  beneficiaryId?: string;
  nickname?: string;
};

type PhonePeHeaderProps = {
  title: string;
  backTo: "/" | "/to-bank" | "/balance" | "/phonepe-wallet";
  backContext?: "balance" | "wallet";
};

function PhonePeFlowHeader({ title, backTo, backContext }: PhonePeHeaderProps) {
  const backClassName = "grid h-10 w-10 shrink-0 place-items-center rounded-full active:bg-muted";
  const backLink = backTo === "/phonepe-wallet" && backContext === "balance"
    ? <Link to="/phonepe-wallet" search={{ from: "balance" }} aria-label="Back" className={backClassName}><ArrowLeft className="h-5 w-5" aria-hidden="true" /></Link>
    : backTo === "/balance" && backContext === "wallet"
      ? <Link to="/balance" search={{ from: "phonepe-wallet" }} aria-label="Back" className={backClassName}><ArrowLeft className="h-5 w-5" aria-hidden="true" /></Link>
      : <Link to={backTo} aria-label="Back" className={backClassName}><ArrowLeft className="h-5 w-5" aria-hidden="true" /></Link>;
  return <header className="sticky top-0 z-20 flex min-h-14 items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur">
    {backLink}
    <h1 className="min-w-0 flex-1 truncate text-base font-semibold">{title}</h1>
    <button type="button" aria-label="Help" onClick={() => toast.info("This simulated screen does not connect to a bank or wallet provider.")} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted-foreground active:bg-muted">
      <CircleHelp className="h-5 w-5" aria-hidden="true" />
    </button>
  </header>;
}

function usePhonePeRecipientSuggestions() {
  const beneficiaries = useBeneficiaries();
  const transactions = useTransactions();

  return useMemo(() => {
    const recent: RecipientSuggestion[] = [];
    const seen = new Set<string>();
    const recentTxns = [...transactions]
      .filter((txn) => txn.type === "sent" && (txn.accountNumber || txn.upiId))
      .sort((left, right) => right.createdAt - left.createdAt);

    for (const txn of recentTxns) {
      const upiId = txn.upiId ?? (txn.bankId === "upi" ? txn.accountNumber : undefined);
      const accountNumber = txn.bankId === "upi" ? undefined : txn.accountNumber;
      const recipient: RecipientSuggestion = {
        key: `txn-${txn.id}`,
        name: txn.beneficiaryName || "Saved recipient",
        bankId: txn.bankId,
        bankName: txn.bankName,
        ...(accountNumber ? { accountNumber } : {}),
        ...(upiId ? { upiId } : {}),
      };
      const identity = recipientIdentity(recipient);
      if (seen.has(identity)) continue;
      seen.add(identity);
      recent.push(recipient);
    }

    const saved = beneficiaries.map(beneficiaryToSuggestion);
    const all = [...recent];
    for (const recipient of saved) {
      const identity = recipientIdentity(recipient);
      if (seen.has(identity)) continue;
      seen.add(identity);
      all.push(recipient);
    }

    const recentIdentity = new Set(recent.map(recipientIdentity));
    const suggestedSeen = new Set(recentIdentity);
    const suggested = saved.filter((recipient) => {
      const identity = recipientIdentity(recipient);
      if (suggestedSeen.has(identity)) return false;
      suggestedSeen.add(identity);
      return true;
    }).slice(0, 6);
    return {
      recent: recent.slice(0, 6),
      suggested,
      all,
    };
  }, [beneficiaries, transactions]);
}

function beneficiaryToSuggestion(beneficiary: Beneficiary): RecipientSuggestion {
  const isUpi = beneficiary.bankId === "upi";
  return {
    key: `beneficiary-${beneficiary.id}`,
    name: beneficiary.name || "Saved recipient",
    bankId: beneficiary.bankId,
    bankName: beneficiary.bankName,
    ...(isUpi ? { upiId: beneficiary.accountNumber } : { accountNumber: beneficiary.accountNumber }),
    ...(beneficiary.mobile ? { mobile: beneficiary.mobile } : {}),
    ...(beneficiary.ifsc ? { ifsc: beneficiary.ifsc } : {}),
    beneficiaryId: beneficiary.id,
    ...(beneficiary.nickname ? { nickname: beneficiary.nickname } : {}),
  };
}

function recipientIdentity(recipient: RecipientSuggestion): string {
  if (recipient.upiId) return `upi:${recipient.upiId.trim().toLowerCase()}`;
  if (recipient.accountNumber) return `account:${recipient.accountNumber.replace(/\s/g, "")}`;
  return `name:${recipient.name.trim().toLowerCase()}`;
}

function suggestionMatches(recipient: RecipientSuggestion, query: string): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;
  const searchable = [recipient.name, recipient.nickname, recipient.mobile, recipient.upiId, recipient.accountNumber, recipient.bankName]
    .filter((value): value is string => !!value)
    .join(" ")
    .toLowerCase();
  return searchable.includes(normalized) || (!!recipient.mobile && recipient.mobile.replace(/\D/g, "").includes(normalized.replace(/\D/g, "")));
}

function recipientSubtitle(recipient: RecipientSuggestion): string {
  if (recipient.upiId) return `UPI ID · ${maskUpiId(recipient.upiId)}`;
  if (recipient.accountNumber) return `${recipient.bankName || "Bank account"} · ${maskAccount(recipient.accountNumber)}`;
  if (recipient.mobile) return `Mobile · ${maskMobile(recipient.mobile)}`;
  return "Saved recipient";
}

function maskMobile(value: string): string {
  const digits = value.replace(/\D/g, "");
  return digits.length > 4 ? `••••••${digits.slice(-4)}` : value;
}

function useSelectRecipient() {
  const navigate = useNavigate();
  return (recipient: RecipientSuggestion) => {
    setDraft(buildDraftFrom({
      recipientName: recipient.name,
      bankId: recipient.bankId,
      bankName: recipient.bankName,
      ...(recipient.accountNumber ? { accountNumber: recipient.accountNumber } : {}),
      ...(recipient.upiId ? { upiId: recipient.upiId } : {}),
      ...(recipient.ifsc ? { ifsc: recipient.ifsc } : {}),
      ...(recipient.beneficiaryId ? { beneficiaryId: recipient.beneficiaryId } : {}),
      isSavedBeneficiary: true,
    }));
    void navigate({ to: "/pay/amount" });
  };
}

function PhonePeRecipientRow({ recipient, onSelect }: { recipient: RecipientSuggestion; onSelect: () => void }) {
  const bank = useBankRecord(recipient.bankId);
  return <button type="button" onClick={onSelect} aria-label={`Pay ${recipient.name}, ${recipientSubtitle(recipient)}`} className="grid min-h-16 w-full grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-3 border-b border-border px-3 py-3 text-left transition-colors duration-150 last:border-0 active:bg-muted/50 motion-reduce:transition-none">
    <span className="grid h-11 w-11 place-items-center rounded-full bg-primary/10 text-sm font-bold text-primary" aria-hidden="true">{getInitials(recipient.name)}</span>
    <span className="min-w-0">
      <span className="block truncate text-sm font-semibold">{recipient.name}{recipient.nickname ? <span className="font-normal text-muted-foreground"> · {recipient.nickname}</span> : null}</span>
      <span className="mt-0.5 block truncate text-xs text-muted-foreground">{recipient.upiId ? recipientSubtitle(recipient) : `${bank?.name ?? recipient.bankName} · ${recipient.accountNumber ? maskAccount(recipient.accountNumber) : recipient.mobile ? maskMobile(recipient.mobile) : "Saved recipient"}`}</span>
    </span>
    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
  </button>;
}

function PhonePeRecipientTile({ recipient, onSelect }: { recipient: RecipientSuggestion; onSelect: () => void }) {
  const bank = useBankRecord(recipient.bankId);
  return <button type="button" onClick={onSelect} aria-label={`Pay ${recipient.name}`} className="flex min-w-0 flex-col items-center gap-1.5 rounded-xl px-1 py-2 text-center active:bg-muted/50">
    <span className="grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-sm font-bold text-primary" aria-hidden="true">{getInitials(recipient.name)}</span>
    <span className="w-full truncate text-[11px] font-semibold">{recipient.name}</span>
    <span className="w-full truncate text-[10px] text-muted-foreground">{recipient.upiId ? maskUpiId(recipient.upiId) : bank?.name ?? recipient.bankName}</span>
  </button>;
}

export function PhonePeSendMoneyScreen({ backFromToBank = false }: { backFromToBank?: boolean }) {
  const [query, setQuery] = useState("");
  const loadState = useOwnerDataLoadState();
  const suggestions = usePhonePeRecipientSuggestions();
  const selectRecipient = useSelectRecipient();
  const filtered = suggestions.all.filter((recipient) => suggestionMatches(recipient, query));
  const hasSavedResults = suggestions.all.length > 0;

  return <MobileShell>
    <PhonePeFlowHeader title="Send Money" backTo={backFromToBank ? "/to-bank" : "/"} />
    <main className="space-y-5 px-4 pb-8 pt-4">
      <div>
        <p className="text-sm text-muted-foreground">Search saved recipients by mobile number, name, or UPI ID.</p>
        <label className="mt-3 flex min-h-12 items-center gap-2 rounded-full border border-border bg-muted/40 px-4 focus-within:border-primary">
          <Search className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <input aria-label="Search mobile number, contact name or UPI ID" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Mobile number, name or UPI ID" className="min-w-0 flex-1 bg-transparent text-sm outline-hidden" />
        </label>
      </div>

      {loadState.status === "loading" && <p role="status" className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card p-5 text-center text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />Loading saved recipients…</p>}
      {loadState.status === "error" && <p role="alert" className="rounded-xl border border-destructive/30 bg-card p-5 text-center text-sm text-muted-foreground">{loadState.message}</p>}

      {loadState.status === "ready" && query.trim() && <section aria-label="Search results">
        <h2 className="mb-2 text-sm font-bold">Search results</h2>
        {filtered.length ? <div className="overflow-hidden rounded-2xl border border-border bg-card">{filtered.map((recipient) => <PhonePeRecipientRow key={recipient.key} recipient={recipient} onSelect={() => selectRecipient(recipient)} />)}</div> : <div className="rounded-2xl border border-dashed border-border p-5 text-center">
          <p className="text-sm font-semibold">No saved recipient matches</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Unlisted mobile numbers cannot be looked up here. Add a beneficiary or search with a saved UPI ID.</p>
          <Link to="/beneficiaries/add" className="mt-3 inline-flex min-h-10 items-center justify-center rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground">Add beneficiary</Link>
        </div>}
      </section>}

      {loadState.status === "ready" && !query.trim() && <>
        <section>
          <div className="mb-2 flex items-center justify-between gap-2"><h2 className="text-sm font-bold">Recent</h2><Link to="/history" className="text-xs font-semibold text-primary">View history</Link></div>
          {suggestions.recent.length ? <div className="overflow-hidden rounded-2xl border border-border bg-card">{suggestions.recent.map((recipient) => <PhonePeRecipientRow key={recipient.key} recipient={recipient} onSelect={() => selectRecipient(recipient)} />)}</div> : <p className="rounded-xl border border-dashed border-border px-4 py-5 text-center text-xs text-muted-foreground">No recent saved recipients yet.</p>}
        </section>
        <section>
          <div className="mb-2 flex items-center justify-between gap-2"><h2 className="text-sm font-bold">Suggested</h2><Link to="/beneficiaries" className="text-xs font-semibold text-primary">Manage</Link></div>
          {suggestions.suggested.length ? <div className="grid grid-cols-3 gap-1 rounded-2xl border border-border bg-card p-2">{suggestions.suggested.map((recipient) => <PhonePeRecipientTile key={recipient.key} recipient={recipient} onSelect={() => selectRecipient(recipient)} />)}</div> : <div className="rounded-xl border border-dashed border-border px-4 py-5 text-center text-xs text-muted-foreground">{hasSavedResults ? "Your saved recipients are shown above." : "No saved recipients yet. Add one to start a test payment."}<br /><Link to="/beneficiaries/add" className="mt-2 inline-flex font-semibold text-primary">Add beneficiary <ArrowRight className="ml-1 h-3 w-3" /></Link></div>}
        </section>
      </>}

      <p className="rounded-xl border border-dashed border-border px-3 py-3 text-center text-[10px] font-bold text-muted-foreground">TEST FLOW ONLY · No real bank or UPI transfer will be sent.</p>
    </main>
    <Link
      to="/admin/dashboard"
      aria-label="Admin panel"
      className="absolute bottom-12 right-2 z-10 text-[10px] text-muted-foreground/60 hover:text-muted-foreground focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      Admin
    </Link>
  </MobileShell>;
}

export function PhonePeBankTransferScreen() {
  const navigate = useNavigate();
  const [choosingBank, setChoosingBank] = useState(false);
  const suggestions = usePhonePeRecipientSuggestions();
  const loadState = useOwnerDataLoadState();
  const selectRecipient = useSelectRecipient();
  return <MobileShell>
    <PhonePeFlowHeader title="Send Money" backTo="/" />
    <main className="space-y-5 px-4 pb-8 pt-4">
      <section className="grid grid-cols-2 gap-3">
        <Link to="/self-transfer" className="flex min-h-40 flex-col items-center justify-center rounded-2xl border border-border bg-muted/30 p-3 text-center shadow-sm transition-transform duration-150 active:scale-[0.99] motion-reduce:transition-none">
          <span className="grid h-16 w-16 place-items-center rounded-2xl bg-primary/10"><PhonePeHomeIllustration kind="transferWalletCard" className="h-14 w-14" /></span>
          <span className="mt-3 text-sm font-bold leading-tight">To Self Bank Account</span>
          <span className="mt-1 text-[10px] text-muted-foreground">Choose another linked account</span>
        </Link>
        <button type="button" aria-expanded={choosingBank} onClick={() => setChoosingBank((open) => !open)} className="flex min-h-40 flex-col items-center justify-center rounded-2xl border border-border bg-muted/30 p-3 text-center shadow-sm transition-transform duration-150 active:scale-[0.99] motion-reduce:transition-none">
          <span className="grid h-16 w-16 place-items-center rounded-2xl bg-primary/10"><PhonePeHomeIllustration kind="transferBank" className="h-14 w-14" /></span>
          <span className="mt-3 text-sm font-bold leading-tight">To Account Number &amp; IFSC</span>
          <span className="mt-1 text-[10px] text-muted-foreground">Choose a bank to continue</span>
        </button>
      </section>

      {choosingBank && <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="mb-3 text-sm font-bold">Choose recipient bank</h2>
        <BankPicker label="Bank" placeholder="Select from the Bank Directory" onChange={(bankId) => { void navigate({ to: "/to-bank/$bankId", params: { bankId } }); }} />
        <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground">Account number, confirmation, holder name, and IFSC are entered on the next step. Details are not verified with the bank.</p>
      </section>}

          <Link to="/pay-anyone" search={{ from: "to-bank" }} className="grid min-h-16 grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card px-3 active:bg-muted/50">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-primary/10 text-primary"><Smartphone className="h-5 w-5" /></span>
        <span><span className="block text-sm font-semibold">To UPI ID or Number</span><span className="block text-xs text-muted-foreground">Search saved recipients</span></span>
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
      </Link>

      <section>
        <div className="mb-2 flex items-center justify-between gap-2"><h2 className="text-sm font-bold">Suggested recipients</h2><Link to="/beneficiaries" className="text-xs font-semibold text-primary">Manage</Link></div>
        {loadState.status === "loading" ? <p role="status" className="flex items-center justify-center gap-2 rounded-xl border border-border p-5 text-center text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />Loading saved recipients…</p> : loadState.status === "error" ? <p role="alert" className="rounded-xl border border-destructive/30 p-5 text-center text-sm text-muted-foreground">{loadState.message}</p> : suggestions.all.length ? <div className="grid grid-cols-3 gap-1 rounded-2xl border border-border bg-card p-2">{suggestions.all.slice(0, 6).map((recipient) => <PhonePeRecipientTile key={recipient.key} recipient={recipient} onSelect={() => selectRecipient(recipient)} />)}</div> : <div className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">No saved recipients yet.<br /><Link to="/beneficiaries/add" className="mt-2 inline-flex font-semibold text-primary">Add beneficiary <ArrowRight className="ml-1 h-3 w-3" /></Link></div>}
      </section>

      <p className="rounded-xl border border-dashed border-border px-3 py-3 text-center text-[10px] font-bold text-muted-foreground">TEST FLOW ONLY · Account details are not verified with a bank.</p>
    </main>
  </MobileShell>;
}

export function PhonePeSelfTransferScreen() {
  const settings = useAppSettings();
  const navigate = useNavigate();
  const accounts = useAccounts().filter((account) => account.isActive !== false);
  const loadState = useOwnerDataLoadState();
  const primary = accounts.find((account) => account.isPrimary) ?? accounts[0];
  const destinations = primary ? accounts.filter((account) => account.id !== primary.id) : [];

  const chooseAccount = (account: MyAccount) => {
    setDraft(buildDraftFrom({
      recipientName: `${account.holderName} · ${account.bankName}`,
      accountNumber: account.accountNumber,
      ...(account.ifsc ? { ifsc: account.ifsc } : {}),
      bankId: account.bankId,
      bankName: account.bankName,
      isSavedBeneficiary: true,
    }));
    void navigate({ to: "/pay/amount" });
  };

  if (!isPhonePeGloballyActive(settings)) return <MobileShell><PhonePeFlowHeader title="Self Transfer" backTo="/to-bank" /><p className="p-5 text-sm text-muted-foreground">This screen is available only in the PHONE PE interface.</p></MobileShell>;

  return <MobileShell>
    <PhonePeFlowHeader title="To Self Bank Account" backTo="/to-bank" />
    <main className="space-y-4 px-4 pb-8 pt-4">
      <p className="text-sm leading-relaxed text-muted-foreground">Choose a different saved bank account to prepare a simulated transfer.</p>
      {loadState.status === "loading" && <p role="status" className="flex items-center justify-center gap-2 rounded-xl border border-border p-5 text-center text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />Loading linked accounts…</p>}
      {loadState.status === "error" && <p role="alert" className="rounded-xl border border-destructive/30 p-5 text-center text-sm text-muted-foreground">{loadState.message}</p>}
      {loadState.status === "ready" && <section aria-label="Saved linked bank accounts">
        {accounts.length ? <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">{accounts.map((account) => <SelfTransferAccountRow key={account.id} account={account} isSender={account.id === primary?.id} onSelect={() => chooseAccount(account)} />)}</ul> : <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No linked bank accounts are available yet.</div>}
        {accounts.length > 0 && destinations.length === 0 && <div className="mt-3 rounded-xl border border-dashed border-border px-4 py-5 text-center text-xs leading-relaxed text-muted-foreground">Only one linked account is saved, so there is no other account to transfer to. <Link to="/manage-accounts" className="font-semibold text-primary">Manage accounts</Link></div>}
      </section>}
      <p className="rounded-xl border border-dashed border-border px-3 py-3 text-center text-[10px] font-bold text-muted-foreground">TEST FLOW ONLY · No money will move.</p>
    </main>
  </MobileShell>;
}

function SelfTransferAccountRow({ account, isSender, onSelect }: { account: MyAccount; isSender: boolean; onSelect: () => void }) {
  const bank = useBankRecord(account.bankId);
  return <li>
    <button type="button" disabled={isSender} onClick={onSelect} aria-label={`${isSender ? "Sending from" : "Continue with"} ${bank?.name ?? account.bankName}, ending ${account.accountNumber.slice(-4)}`} className="grid min-h-[4.75rem] w-full grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-3 px-3 py-3 text-left disabled:bg-muted/30">
      <BankLogo bank={bank} size="md" />
      <span className="min-w-0"><span className="block truncate text-sm font-semibold">{bank?.name ?? account.bankName}</span><span className="mt-0.5 block truncate text-xs text-muted-foreground">{account.holderName} · {maskAccount(account.accountNumber)}{isSender ? " · Sending account" : ""}</span></span>
      {isSender ? <span className="text-[10px] font-semibold text-muted-foreground">From</span> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
    </button>
  </li>;
}

export function PhonePeWalletScreen({ backFromBalance = false }: { backFromBalance?: boolean }) {
  const settings = useAppSettings();
  const [showAddMoney, setShowAddMoney] = useState(false);
  const [amount, setAmount] = useState("");
  const [walletMessage, setWalletMessage] = useState("");
  const isPhonePe = isPhonePeGloballyActive(settings);

  const submitAddMoney = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      setWalletMessage("Enter an amount greater than zero.");
      return;
    }
    setWalletMessage("No money was added. A wallet provider is not connected to this demo.");
  };

  return <MobileShell>
    <PhonePeFlowHeader title="Wallet" backTo={backFromBalance ? "/balance" : "/"} />
    <main className="space-y-4 px-4 pb-8 pt-4">
      {!isPhonePe && <p role="status" className="rounded-xl border border-border bg-card p-3 text-xs text-muted-foreground">This wallet preview belongs to the PHONE PE interface.</p>}
      <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-start gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><Wallet className="h-6 w-6" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Wallet balance</p>
            <p className="mt-1 text-xl font-bold">Unavailable</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Inactive · no wallet provider is connected.</p>
          </div>
        </div>
        <button type="button" onClick={() => setWalletMessage("Wallet activation is unavailable because no wallet provider is connected. Nothing was activated.")} className="mt-4 min-h-12 w-full rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground active:scale-[0.99]">Activate wallet</button>
      </section>

      <section className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-3"><div><h2 className="text-sm font-bold">Add money</h2><p className="mt-1 text-xs text-muted-foreground">Provider connection required</p></div><button type="button" onClick={() => { setShowAddMoney((open) => !open); setWalletMessage(""); }} aria-expanded={showAddMoney} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border px-3 text-xs font-semibold"><Plus className="h-4 w-4" />{showAddMoney ? "Close" : "Enter amount"}</button></div>
        {showAddMoney && <form onSubmit={submitAddMoney} className="mt-4 space-y-3">
          <label className="block"><span className="mb-1 block text-xs font-semibold">Amount to add</span><div className="flex items-center rounded-xl border border-border px-3"><span className="text-muted-foreground">₹</span><input aria-label="Amount to add to wallet" inputMode="decimal" type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" className="h-12 min-w-0 flex-1 bg-transparent px-2 text-sm outline-hidden" /></div></label>
          <button type="submit" className="min-h-11 w-full rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">Continue</button>
        </form>}
        {walletMessage && <p role="status" className="mt-3 rounded-lg bg-muted px-3 py-2 text-xs leading-relaxed text-muted-foreground">{walletMessage}</p>}
      </section>

      <section className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-3"><h2 className="text-sm font-bold">Wallet transaction history</h2><Clock3 className="h-4 w-4 text-muted-foreground" /></div>
        <p className="mt-3 rounded-xl border border-dashed border-border px-4 py-5 text-center text-xs leading-relaxed text-muted-foreground">No wallet activity is available. Existing test bank and UPI transactions are separate.</p>
        <Link to="/history" className="mt-3 inline-flex min-h-10 items-center gap-1 text-xs font-semibold text-primary">View all test transactions <ArrowRight className="h-3.5 w-3.5" /></Link>
      </section>

      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="text-sm font-bold">Payment options</h2>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Link to="/history" className="flex min-h-14 items-center gap-2 rounded-xl border border-border px-3 text-xs font-semibold"><Clock3 className="h-4 w-4 text-primary" />Test history</Link>
          <Link to="/balance" search={{ from: "phonepe-wallet" }} className="flex min-h-14 items-center gap-2 rounded-xl border border-border px-3 text-xs font-semibold"><Landmark className="h-4 w-4 text-primary" />Linked bank</Link>
        </div>
        <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground">Wallet payment, activation, and top-up are not available without an actual provider.</p>
      </section>
    </main>
  </MobileShell>;
}

export function PhonePeBalanceAccountsScreen({ settings, backFromWallet = false }: { settings: AppSettings; backFromWallet?: boolean }) {
  const accounts = useAccounts().filter((account) => account.isActive !== false);
  const loadState = useOwnerDataLoadState();
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [message, setMessage] = useState("");

  return <MobileShell>
    <PhonePeFlowHeader title="Check Balance" backTo={backFromWallet ? "/phonepe-wallet" : "/"} {...(backFromWallet ? { backContext: "balance" as const } : {})} />
    <main className="space-y-4 px-4 pb-8 pt-4" style={{ color: settings.phonePeConfig.colors.text }}>
      <Link to="/explore" aria-label="Demo promotion: Daily Mutual Fund SIP" className="grid min-h-[5.25rem] grid-cols-[minmax(0,1fr)_3.25rem] items-center gap-3 rounded-2xl border border-border bg-card px-4 shadow-sm">
        <span><span className="block text-[10px] font-bold uppercase tracking-wide text-primary">Demo promotion</span><span className="mt-1 block text-sm font-bold">Daily Mutual Fund SIP</span><span className="mt-0.5 block text-xs text-muted-foreground">Illustrative only · no investment can be purchased</span></span>
        <span className="grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary"><ArrowRight className="h-5 w-5" /></span>
      </Link>

      <section>
        <div className="mb-2 flex items-center justify-between gap-2"><h2 className="text-sm font-bold">Linked bank accounts</h2><Link to="/manage-accounts" className="text-xs font-semibold text-primary">Manage</Link></div>
        {loadState.status === "loading" && <p role="status" className="rounded-xl border border-border p-5 text-center text-sm text-muted-foreground">Loading linked bank accounts…</p>}
        {loadState.status === "error" && <p role="alert" className="rounded-xl border border-destructive/30 p-5 text-center text-sm text-muted-foreground">{loadState.message}</p>}
          {loadState.status === "ready" && (accounts.length ? <ul className="divide-y divide-border rounded-2xl border border-border bg-card">{accounts.map((account) => <BalanceAccountRow key={account.id} account={account} backFromWallet={backFromWallet} />)}</ul> : <div className="rounded-2xl border border-dashed border-border p-5 text-center text-sm text-muted-foreground">No linked bank accounts are saved yet.</div>)}
      </section>

      <Link to="/phonepe-wallet" search={{ from: "balance" }} className="grid min-h-[4.5rem] grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card px-3">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-primary/10 text-primary"><Wallet className="h-5 w-5" /></span>
        <span className="min-w-0"><span className="block text-sm font-semibold">Wallet</span><span className="block truncate text-xs text-muted-foreground">Inactive · provider not connected</span></span>
        <span className="text-xs font-bold text-primary">Activate</span>
      </Link>

      <button type="button" onClick={() => setMessage("RuPay card linking is not connected. No card was linked.")} className="grid min-h-[4.5rem] w-full grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card px-3 text-left">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-primary/10 text-primary"><CreditCard className="h-5 w-5" /></span>
        <span><span className="block text-sm font-semibold">RuPay Credit Card</span><span className="block text-xs text-muted-foreground">Linking is unavailable in this demo</span></span>
        <span className="text-xs font-bold text-primary">Link now</span>
      </button>

      <button type="button" onClick={() => { setShowAddAccount((open) => !open); setMessage(""); }} aria-expanded={showAddAccount} className="grid min-h-[4.5rem] w-full grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card px-3 text-left">
        <span className="grid h-10 w-10 place-items-center rounded-full border border-border text-foreground"><Plus className="h-5 w-5" /></span>
        <span><span className="block text-sm font-semibold">Add new payment method</span><span className="block text-xs text-muted-foreground">Bank account from the existing Bank Directory</span></span>
        <ChevronRight className={`h-4 w-4 text-muted-foreground transition-transform ${showAddAccount ? "rotate-90" : ""}`} />
      </button>

      {showAddAccount && <AddLinkedBankAccountForm onSaved={() => { setShowAddAccount(false); setMessage("Bank account saved as a test payment method. No bank verification was performed."); }} />}
      {message && <p role="status" className="rounded-xl bg-muted px-3 py-2 text-xs leading-relaxed text-muted-foreground">{message}</p>}
      <p className="rounded-xl border border-dashed border-border px-3 py-3 text-center text-[10px] font-bold text-muted-foreground">BALANCE VALUES ARE SAVED TEST DATA · NOT LIVE BANK BALANCES</p>
    </main>
  </MobileShell>;
}

function BalanceAccountRow({ account, backFromWallet }: { account: MyAccount; backFromWallet: boolean }) {
  const bank = useBankRecord(account.bankId);
  return <li>
    <Link to="/account-balance/$accountId" params={{ accountId: account.id }} search={backFromWallet ? { from: "phonepe-wallet" } : {}} aria-label={`Check balance for ${bank?.name ?? account.bankName}, account ending ${account.accountNumber.slice(-4)}`} className="grid min-h-[4.75rem] grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-3 px-3 py-3 transition-colors duration-150 active:bg-muted/50 motion-reduce:transition-none">
      <BankLogo bank={bank} size="sm" />
      <span className="min-w-0"><span className="block truncate text-sm font-semibold">{bank?.name ?? account.bankName} · {account.accountNumber.slice(-4)}</span><span className="mt-0.5 block text-xs text-muted-foreground">Bank Account</span></span>
      <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
    </Link>
  </li>;
}

function AddLinkedBankAccountForm({ onSaved }: { onSaved: () => void }) {
  const [bankId, setBankId] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [confirmAccountNumber, setConfirmAccountNumber] = useState("");
  const [holderName, setHolderName] = useState("");
  const [ifsc, setIfsc] = useState("");
  const [saving, setSaving] = useState(false);
  const bank = getBank(bankId);
  const digits = accountNumber.replace(/\D/g, "");
  const confirmedDigits = confirmAccountNumber.replace(/\D/g, "");
  const validIfsc = /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc.trim().toUpperCase());
  const canSave = !!bank && digits.length >= 8 && digits.length <= 18 && digits === confirmedDigits && holderName.trim().length >= 2 && validIfsc && !saving;

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSave || !bank) return;
    setSaving(true);
    try {
      await addAccount({
        bankId: bank.id,
        bankName: bank.name,
        holderName: holderName.trim(),
        accountNumber: digits,
        ifsc: ifsc.trim().toUpperCase(),
        balance: 0,
        accountType: "Savings",
      });
      toast.success("Bank account saved as a test payment method.");
      onSaved();
    } catch {
      toast.error("Could not save this account. Please check the details and try again.");
    } finally {
      setSaving(false);
    }
  };

  return <form onSubmit={save} className="space-y-3 rounded-2xl border border-border bg-card p-4">
    <h2 className="text-sm font-bold">Add bank account</h2>
    <p className="text-xs leading-relaxed text-muted-foreground">This saves the details in your app account. They are not verified with the bank.</p>
    <BankPicker value={bankId} onChange={setBankId} label="Bank" placeholder="Choose from the Bank Directory" />
    <FormField label="Account holder name"><input aria-label="Account holder name" autoComplete="name" value={holderName} onChange={(event) => setHolderName(event.target.value)} className="h-11 w-full bg-transparent text-sm outline-hidden" /></FormField>
    <FormField label="Account number"><input aria-label="Account number" inputMode="numeric" autoComplete="off" value={accountNumber} onChange={(event) => setAccountNumber(event.target.value.replace(/\D/g, "").slice(0, 18))} className="h-11 w-full bg-transparent text-sm outline-hidden" /></FormField>
    <FormField label="Confirm account number"><input aria-label="Confirm account number" inputMode="numeric" autoComplete="off" value={confirmAccountNumber} onChange={(event) => setConfirmAccountNumber(event.target.value.replace(/\D/g, "").slice(0, 18))} className="h-11 w-full bg-transparent text-sm outline-hidden" /></FormField>
    <FormField label="IFSC code"><input aria-label="IFSC code" autoCapitalize="characters" value={ifsc} onChange={(event) => setIfsc(event.target.value.toUpperCase().slice(0, 11))} className="h-11 w-full bg-transparent text-sm uppercase outline-hidden" /></FormField>
    <button type="submit" disabled={!canSave} className="min-h-12 w-full rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-40">{saving ? "Saving…" : "Save test payment method"}</button>
  </form>;
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block rounded-xl border border-border px-3 py-2"><span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>{children}</label>;
}

export function PhonePeAccountBalanceDetail({ account, backFromWallet = false }: { account: MyAccount; backFromWallet?: boolean }) {
  const settings = useAppSettings();
  const bank = useBankRecord(account.bankId);
  return <MobileShell>
    <PhonePeFlowHeader title="Check Balance" backTo="/balance" {...(backFromWallet ? { backContext: "wallet" as const } : {})} />
    <main className="space-y-4 px-4 pb-8 pt-4">
      <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-center gap-3"><BankLogo bank={bank} size="md" /><div className="min-w-0"><h2 className="truncate text-sm font-bold">{bank?.name ?? account.bankName} · {account.accountNumber.slice(-4)}</h2><p className="mt-0.5 text-xs text-muted-foreground">{account.accountType ?? "Savings"} Bank Account</p></div></div>
        <div className="mt-5 border-t border-border pt-4">
          <p className="text-xs font-semibold text-muted-foreground">Actual bank balance</p>
          <p className="mt-1 text-xl font-bold">Unavailable</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">No authorized bank/provider balance connection is available.</p>
        </div>
        <div className="mt-4 rounded-xl bg-muted/60 p-3">
          <p className="text-xs font-semibold text-muted-foreground">Saved test balance · not retrieved from your bank</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{formatINR(account.balance)}</p>
        </div>
      </section>
      <p className="rounded-xl border border-dashed border-border px-3 py-3 text-center text-[10px] font-bold text-muted-foreground">TEST DATA ONLY · NOT A LIVE BANK BALANCE</p>
      <Link to="/statement" className="flex min-h-12 items-center justify-center rounded-full border border-border bg-card px-4 text-sm font-semibold" style={{ borderRadius: `${settings.phonePeConfig.layout.buttonRadius}px` }}>Open saved test statement</Link>
    </main>
  </MobileShell>;
}