import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeftRight, AtSign, Search } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { BankPicker } from "@/components/upi/BankPicker";
import { PrimaryAccountBar } from "@/components/upi/PrimaryAccountBar";
import { BankLogo } from "@/components/upi/BankLogo";
import { useBankRecord } from "@/hooks/use-bank-record";
import { buildDraftFrom, formatINR, maskAccount, setDraft, useAccounts, useBeneficiaries, useTransactions, type MyAccount } from "@/lib/upi-store";
import { useAppSettings } from "@/lib/app-settings";
import { isPaytmGloballyActive, isPhonePeGloballyActive } from "@/lib/active-interface";
import { PhonePeBankTransferScreen } from "@/components/upi/PhonePeTransferScreens";

export const Route = createFileRoute("/to-bank/")({
  head: () => ({ meta: [
    { title: "Choose Bank Payment — FreedomPay" },
    { name: "description", content: "Choose a recipient bank or a linked account for a simulated transfer." },
    { property: "og:title", content: "Choose Bank Payment — FreedomPay" },
    { property: "og:description", content: "Choose a recipient bank or a linked account for a simulated transfer." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ToBank,
});

function ToBank() {
  const nav = useNavigate();
  const settings = useAppSettings();
  const paytm = isPaytmGloballyActive(settings);
  const [query, setQuery] = useState("");
  const accounts = useAccounts().filter((account) => account.isActive !== false);
  const beneficiaries = useBeneficiaries();
  const recent = useTransactions().filter((txn) => txn.type === "sent" && txn.bankId !== "upi" && !!txn.accountNumber).slice(0, 5);
  const filteredRecent = recent.filter((txn) => `${txn.beneficiaryName} ${txn.bankName} ${txn.accountNumber ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()));
  const filteredBeneficiaries = beneficiaries.filter((beneficiary) => `${beneficiary.name} ${beneficiary.bankName} ${beneficiary.accountNumber} ${beneficiary.nickname ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()));
  const payRecent = (txn: (typeof recent)[number]) => {
    setDraft(buildDraftFrom({ recipientName: txn.beneficiaryName, bankId: txn.bankId, bankName: txn.bankName, ...(txn.accountNumber ? { accountNumber: txn.accountNumber } : {}) }));
    nav({ to: "/pay/amount" });
  };
  const payBeneficiary = (beneficiary: (typeof beneficiaries)[number]) => {
    const isUpi = beneficiary.bankId === "upi";
    setDraft(buildDraftFrom({
      recipientName: beneficiary.name,
      bankId: beneficiary.bankId,
      bankName: beneficiary.bankName,
      ...(isUpi ? { upiId: beneficiary.accountNumber } : { accountNumber: beneficiary.accountNumber }),
      ...(beneficiary.ifsc ? { ifsc: beneficiary.ifsc } : {}),
      isSavedBeneficiary: true,
      beneficiaryId: beneficiary.id,
    }));
    nav({ to: "/pay/amount" });
  };

  if (isPhonePeGloballyActive(settings)) return <PhonePeBankTransferScreen />;

  if (paytm) return <MobileShell>
    <TopBar title="Transfer money" />
    <main className="space-y-5 px-4 pb-28 pt-2" style={{ color: settings.paytmConfig.colors.text }}>
      <section className="rounded-2xl border border-border bg-card p-4">
        <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Transfer to Account</p>
        <h1 className="mt-1 text-lg font-bold">Choose a recipient bank</h1>
        <div className="mt-4"><PrimaryAccountBar label="Sending from" /></div>
        <BankPicker label="Recipient bank" placeholder="Search or select a bank" onChange={(bankId) => nav({ to: "/to-bank/$bankId", params: { bankId } })} />
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">The next step prepares a test-only transfer draft. No bank transfer will be sent.</p>
      </section>

      <section className="grid grid-cols-2 gap-2">
        <Link to="/pay-anyone" className="flex min-h-14 items-center gap-2 rounded-xl border border-border bg-card px-3 text-xs font-semibold"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><AtSign className="h-4 w-4" /></span><span>Transfer to UPI ID</span></Link>
        <Link to="/self-transfer" className="flex min-h-14 items-center gap-2 rounded-xl border border-border bg-card px-3 text-xs font-semibold"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><ArrowLeftRight className="h-4 w-4" /></span><span>Self Transfer</span></Link>
        <div className="col-span-2 rounded-xl border border-border bg-card p-3"><div className="mb-2 flex items-center justify-between gap-2"><h2 className="text-xs font-bold">Linked bank accounts</h2><Link to="/manage-accounts" className="text-[10px] font-semibold text-primary">Manage →</Link></div>{accounts.length ? <ul className="divide-y divide-border">{accounts.map((account) => <TransferAccountRow key={account.id} account={account} />)}</ul> : <p className="text-xs text-muted-foreground">No active linked accounts.</p>}</div>
      </section>

      <label className="flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-3"><Search className="h-4 w-4 shrink-0 text-muted-foreground" /><input aria-label="Search bank transfer recipients" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search recent or saved recipients" className="min-w-0 flex-1 bg-transparent text-sm outline-hidden" /></label>

      <section>
        <div className="mb-2 flex items-center justify-between gap-2"><h2 className="text-sm font-bold">Recent bank transfers</h2><span className="text-[10px] text-muted-foreground">Saved records</span></div>
        {filteredRecent.length ? <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">{filteredRecent.map((txn) => <li key={txn.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-3"><span className="min-w-0"><span className="block truncate text-sm font-semibold">{txn.beneficiaryName}</span><span className="mt-1 block truncate text-[11px] text-muted-foreground">{txn.bankName} · {maskAccount(txn.accountNumber ?? "")} · {formatINR(txn.amount)} previously</span></span><button type="button" onClick={() => payRecent(txn)} className="min-h-9 shrink-0 rounded-full border border-border px-3 text-xs font-semibold">Pay again</button></li>)}</ul> : <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">No matching saved bank transfers.</p>}
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between gap-2"><h2 className="text-sm font-bold">Saved beneficiaries</h2><Link to="/beneficiaries/add" className="text-xs font-semibold text-primary">Add new</Link></div>
        {filteredBeneficiaries.length ? <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">{filteredBeneficiaries.map((beneficiary) => <li key={beneficiary.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-3"><span className="min-w-0"><span className="block truncate text-sm font-semibold">{beneficiary.name}</span><span className="mt-1 block truncate text-[11px] text-muted-foreground">{beneficiary.bankId === "upi" ? beneficiary.accountNumber : `${beneficiary.bankName} · ${maskAccount(beneficiary.accountNumber)}`}</span></span><button type="button" onClick={() => payBeneficiary(beneficiary)} className="min-h-9 shrink-0 rounded-full px-3 text-xs font-bold text-primary">Pay</button></li>)}</ul> : <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">No matching saved beneficiaries.</p>}
      </section>
      <p className="rounded-xl border border-dashed border-border px-3 py-3 text-center text-[10px] font-bold text-muted-foreground">TEST PAYMENT ONLY · No real bank or UPI transfer will be made.</p>
    </main>
  </MobileShell>;

  return (
    <MobileShell>
      <TopBar title="To Bank & Self A/c" />
      <div className="px-5 pb-10">
        <PrimaryAccountBar label="Sending from" />

        <h3 className="mt-5 mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Beneficiary Bank
        </h3>

        <BankPicker
          label="Select Bank"
          placeholder="Tap to select beneficiary bank"
          onChange={(bankId) => nav({ to: "/to-bank/$bankId", params: { bankId } })}
        />

        <p className="mt-3 text-xs text-muted-foreground px-1">
          Search and select the bank where the recipient holds their account. You will enter the account number on the next step.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Link to="/pay-anyone" className="flex min-h-12 items-center justify-center rounded-xl border border-border bg-card px-3 text-center text-xs font-semibold">Transfer to UPI ID</Link>
          <Link to="/self-transfer" className="flex min-h-12 items-center justify-center rounded-xl border border-border bg-card px-3 text-center text-xs font-semibold">Self transfer</Link>
          <Link to="/beneficiaries" className="flex min-h-12 items-center justify-center rounded-xl border border-border bg-card px-3 text-center text-xs font-semibold">Saved beneficiaries</Link>
          <Link to="/manage-accounts" className="flex min-h-12 items-center justify-center rounded-xl border border-border bg-card px-3 text-center text-xs font-semibold">My linked accounts</Link>
        </div>
        <section className="mt-6"><h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Recent bank transfers · saved records</h3>
          {recent.length ? <ul className="divide-y divide-border rounded-2xl border border-border bg-card">{recent.map((txn) => <li key={txn.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-semibold">{txn.beneficiaryName}</p><p className="mt-1 truncate text-xs text-muted-foreground">{txn.bankName} · {maskAccount(txn.accountNumber ?? "")} · {formatINR(txn.amount)} previously</p></div><button type="button" onClick={() => payRecent(txn)} className="rounded-full border px-3 py-2 text-xs font-semibold">Pay again</button></li>)}</ul> : <p className="rounded-xl border border-dashed p-4 text-center text-xs text-muted-foreground">No saved bank transfer recipients yet.</p>}
        </section>
      </div>
    </MobileShell>
  );
}

function TransferAccountRow({ account }: { account: MyAccount }) {
  const bank = useBankRecord(account.bankId);
  return <li className="flex min-w-0 items-center gap-3 py-3">
    <BankLogo bank={bank} size="sm" />
    <span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">{bank?.name ?? account.bankName}</span><span className="mt-1 block truncate text-[10px] text-muted-foreground">{account.holderName} · {maskAccount(account.accountNumber)}{account.isPrimary ? " · Primary" : ""}</span></span>
  </li>;
}