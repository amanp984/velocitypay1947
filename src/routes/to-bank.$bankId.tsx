import { createFileRoute, notFound, useNavigate, useParams } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { CheckCircle2, Info } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { getBank } from "@/lib/banks";
import { findBeneficiaryByAccount, setDraft, SELF_ACCOUNT } from "@/lib/upi-store";

export const Route = createFileRoute("/to-bank/$bankId")({
  head: () => ({ meta: [{ title: "Enter Account — PayFlow" }] }),
  component: Page,
  notFoundComponent: () => (
    <MobileShell>
      <TopBar title="Bank not found" />
      <div className="px-5 text-sm text-muted-foreground">This bank isn't available.</div>
    </MobileShell>
  ),
  errorComponent: () => (
    <MobileShell>
      <TopBar title="Something went wrong" />
    </MobileShell>
  ),
  loader: ({ params }) => {
    if (!getBank(params.bankId)) throw notFound();
    return null;
  },
});

function Page() {
  const { bankId } = useParams({ from: "/to-bank/$bankId" });
  const bank = getBank(bankId)!;
  const nav = useNavigate();
  const [acc, setAcc] = useState("");
  const [conf, setConf] = useState("");

  const matched = useMemo(() => (acc.length >= 8 ? findBeneficiaryByAccount(acc) : undefined), [acc]);
  const mismatch = conf.length > 0 && acc !== conf;
  const valid = acc.length >= 8 && acc === conf;

  const proceed = () => {
    if (!valid) return;
    setDraft({
      recipientName: matched?.name ?? "Beneficiary",
      accountNumber: acc,
      bankId: bank.id,
      bankName: bank.name,
      fromBankId: SELF_ACCOUNT.bankId,
      fromAccountMasked: SELF_ACCOUNT.masked,
    });
    if (matched) {
      nav({ to: "/pay/amount" });
    } else {
      nav({ to: "/beneficiaries/add", search: { account: acc, bankId: bank.id, next: "pay" } });
    }
  };

  return (
    <MobileShell>
      <TopBar title="Enter account details" />
      <div className="px-5 pb-10">
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
          <span
            className="h-10 w-10 rounded-xl grid place-items-center text-white font-bold text-[11px]"
            style={{ backgroundColor: bank.color }}
          >
            {bank.short.slice(0, 4)}
          </span>
          <div>
            <div className="text-xs text-muted-foreground">Transferring to</div>
            <div className="font-semibold">{bank.name}</div>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          <Field label="Account Number">
            <input
              inputMode="numeric"
              autoComplete="off"
              value={acc}
              onChange={(e) => setAcc(e.target.value.replace(/\D/g, "").slice(0, 18))}
              placeholder="Enter account number"
              className="w-full bg-transparent text-base font-medium tracking-wide outline-none"
            />
          </Field>
          <Field label="Confirm Account Number" error={mismatch ? "Account numbers don't match" : undefined}>
            <input
              inputMode="numeric"
              autoComplete="off"
              value={conf}
              onChange={(e) => setConf(e.target.value.replace(/\D/g, "").slice(0, 18))}
              placeholder="Re-enter account number"
              className="w-full bg-transparent text-base font-medium tracking-wide outline-none"
              onPaste={(e) => e.preventDefault()}
            />
          </Field>
        </div>

        {matched ? (
          <div className="mt-5 flex items-start gap-2.5 rounded-2xl bg-success-surface text-success px-4 py-3">
            <CheckCircle2 className="h-5 w-5 mt-0.5" />
            <div className="text-sm">
              <div className="font-semibold">{matched.name}</div>
              <div className="opacity-80">Saved beneficiary • {matched.bankName}</div>
            </div>
          </div>
        ) : acc.length >= 8 ? (
          <div className="mt-5 flex items-start gap-2.5 rounded-2xl bg-warning-surface text-foreground/80 px-4 py-3">
            <Info className="h-5 w-5 mt-0.5" />
            <div className="text-sm">
              <div className="font-semibold">Beneficiary not found</div>
              <div className="opacity-80">You'll add their details on the next screen.</div>
            </div>
          </div>
        ) : null}

        <button
          disabled={!valid}
          onClick={proceed}
          className="mt-8 w-full rounded-2xl bg-success text-success-foreground font-semibold py-4 disabled:opacity-40"
        >
          Continue
        </button>
      </div>
    </MobileShell>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <div className={`rounded-2xl border bg-card px-4 py-3 ${error ? "border-destructive" : "border-border focus-within:border-bank"}`}>
        <div className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">{label}</div>
        <div className="mt-1">{children}</div>
      </div>
      {error && <div className="text-xs text-destructive mt-1.5 px-1">{error}</div>}
    </label>
  );
}
