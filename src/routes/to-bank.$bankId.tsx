import { createFileRoute, notFound, useNavigate, useParams } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Info } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { BankLogo } from "@/components/upi/BankLogo";
import { getBank } from "@/lib/banks";
import { buildDraftFrom, findBeneficiaryByAccount, setDraft } from "@/lib/upi-store";
import { PrimaryAccountBar } from "@/components/upi/PrimaryAccountBar";

export const Route = createFileRoute("/to-bank/$bankId")({
  head: () => ({ meta: [{ title: "Enter Account — FreedomPay" }] }),
  component: Page,
  notFoundComponent: () => (
    <MobileShell>
      <TopBar title="Bank not found" />
      <div className="px-5 text-sm text-muted-foreground">This bank isn't available.</div>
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
  const [name, setName] = useState("");
  const [ifsc, setIfsc] = useState("");

  const matched = useMemo(() => (acc.length >= 8 ? findBeneficiaryByAccount(acc) : undefined), [acc]);

  // Auto-fill on beneficiary match
  useEffect(() => {
    if (matched) {
      setName(matched.name);
      setIfsc(matched.ifsc ?? "");
    }
  }, [matched]);

  const mismatch = !matched && conf.length > 0 && acc !== conf;
  const valid = matched
    ? acc.length >= 8
    : acc.length >= 8 && acc === conf && name.trim().length >= 2;

  const proceed = () => {
    if (!valid) return;
    setDraft(
      buildDraftFrom({
        recipientName: matched?.name ?? name.trim(),
        accountNumber: acc,
        ifsc: matched?.ifsc ?? (ifsc.trim() || undefined),
        bankId: bank.id,
        bankName: bank.name,
        isSavedBeneficiary: !!matched,
        beneficiaryId: matched?.id,
      }),
    );
    nav({ to: "/pay/amount" });
  };

  return (
    <MobileShell>
      <TopBar title="Enter account details" />
      <div className="px-5 pb-10">
        <PrimaryAccountBar label="Sending from" />

        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
          <BankLogo bank={bank} size="md" />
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

          {matched ? (
            <div className="flex items-start gap-2.5 rounded-2xl bg-success-surface text-success px-4 py-3">
              <CheckCircle2 className="h-5 w-5 mt-0.5" />
              <div className="text-sm">
                <div className="font-semibold">{matched.name}</div>
                <div className="opacity-80">
                  {matched.bankName} • xx{matched.accountNumber.slice(-4)}
                </div>
              </div>
            </div>
          ) : acc.length >= 8 ? (
            <>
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
              <div className="flex items-start gap-2.5 rounded-2xl bg-warning-surface text-foreground/80 px-4 py-3">
                <Info className="h-5 w-5 mt-0.5" />
                <div className="text-sm">
                  <div className="font-semibold">New account</div>
                  <div className="opacity-80">Enter recipient details below. You can save it after payment.</div>
                </div>
              </div>
              <Field label="Account Holder Name">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name as on bank account"
                  className="w-full bg-transparent text-base font-medium outline-none"
                />
              </Field>
              <Field label="IFSC Code (optional)">
                <input
                  value={ifsc}
                  onChange={(e) => setIfsc(e.target.value.toUpperCase().slice(0, 11))}
                  placeholder="e.g. HDFC0001234"
                  className="w-full bg-transparent text-base font-medium tracking-wide outline-none"
                />
              </Field>
            </>
          ) : null}
        </div>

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

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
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
