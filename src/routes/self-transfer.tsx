import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeftRight, Plus, Users } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { SELF_ACCOUNT, setDraft, useBeneficiaries } from "@/lib/upi-store";

export const Route = createFileRoute("/self-transfer")({
  head: () => ({ meta: [{ title: "Self Transfer — PayFlow" }] }),
  component: SelfTransfer,
});

const MY_ACCOUNTS = [
  { id: "fed", bankId: "federal", bankName: "Federal Bank", masked: "xx9460", balance: 24580.5 },
  { id: "hdfc", bankId: "hdfc", bankName: "HDFC Bank", masked: "xx2210", balance: 8120.0 },
];

function SelfTransfer() {
  const nav = useNavigate();
  const beneficiaries = useBeneficiaries();
  const recent = beneficiaries.slice(0, 4);

  return (
    <MobileShell>
      <TopBar title="Self Transfer" />
      <div className="px-5 pb-10">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">My Accounts</h3>
        <ul className="mt-3 space-y-3">
          {MY_ACCOUNTS.map((a) => (
            <li key={a.id}>
              <button
                onClick={() => {
                  setDraft({
                    recipientName: "Self — " + a.bankName,
                    accountNumber: a.masked.replace(/\D/g, "").padStart(12, "1"),
                    bankId: a.bankId,
                    bankName: a.bankName,
                    fromBankId: SELF_ACCOUNT.bankId,
                    fromAccountMasked: SELF_ACCOUNT.masked,
                  });
                  nav({ to: "/pay/amount" });
                }}
                className="w-full text-left rounded-2xl border border-border bg-card p-4 flex items-center gap-3 active:scale-[0.99]"
              >
                <span className="h-11 w-11 rounded-xl bg-bank-surface text-bank grid place-items-center">
                  <ArrowLeftRight className="h-5 w-5" />
                </span>
                <span className="flex-1">
                  <div className="font-semibold">{a.bankName}</div>
                  <div className="text-xs text-muted-foreground">{a.masked}</div>
                </span>
                <span className="text-sm font-semibold">₹{a.balance.toLocaleString("en-IN")}</span>
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-7 grid grid-cols-2 gap-3">
          <Link
            to="/beneficiaries"
            className="rounded-2xl border border-border bg-card p-4 flex items-center gap-3"
          >
            <Users className="h-5 w-5 text-bank" />
            <span className="text-sm font-semibold">Manage Beneficiary</span>
          </Link>
          <Link
            to="/beneficiaries/add"
            className="rounded-2xl border border-border bg-card p-4 flex items-center gap-3"
          >
            <Plus className="h-5 w-5 text-bank" />
            <span className="text-sm font-semibold">Add Beneficiary</span>
          </Link>
        </div>

        <h3 className="mt-7 mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Recent Beneficiaries
        </h3>
        {recent.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            No beneficiaries yet. Add one to send money instantly.
          </div>
        ) : (
          <ul className="rounded-2xl border border-border bg-card divide-y divide-border">
            {recent.map((b) => (
              <li key={b.id}>
                <button
                  onClick={() => {
                    setDraft({
                      recipientName: b.name,
                      accountNumber: b.accountNumber,
                      bankId: b.bankId,
                      bankName: b.bankName,
                      fromBankId: SELF_ACCOUNT.bankId,
                      fromAccountMasked: SELF_ACCOUNT.masked,
                    });
                    nav({ to: "/pay/amount" });
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-muted/60"
                >
                  <span className="h-10 w-10 rounded-full bg-success/15 text-success grid place-items-center font-semibold">
                    {b.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="flex-1 min-w-0">
                    <div className="font-medium truncate">{b.name}</div>
                    <div className="text-xs text-muted-foreground truncate">
                      {b.bankName} • xx{b.accountNumber.slice(-4)}
                    </div>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </MobileShell>
  );
}
