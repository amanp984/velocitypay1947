import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { BankPicker } from "@/components/upi/BankPicker";
import { PrimaryAccountBar } from "@/components/upi/PrimaryAccountBar";
import { buildDraftFrom, formatINR, maskAccount, setDraft, useTransactions } from "@/lib/upi-store";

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
  const recent = useTransactions().filter((txn) => txn.type === "sent" && txn.bankId !== "upi" && !!txn.accountNumber).slice(0, 5);
  const payRecent = (txn: (typeof recent)[number]) => {
    setDraft(buildDraftFrom({ recipientName: txn.beneficiaryName, bankId: txn.bankId, bankName: txn.bankName, ...(txn.accountNumber ? { accountNumber: txn.accountNumber } : {}) }));
    nav({ to: "/pay/amount" });
  };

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