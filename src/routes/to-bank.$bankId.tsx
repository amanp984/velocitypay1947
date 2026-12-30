import { createFileRoute, Link, notFound, useNavigate, useParams } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2, CircleHelp, Loader2, Pencil, ShieldCheck } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { BankLogo } from "@/components/upi/BankLogo";
import { getBank } from "@/lib/banks";
import { buildDraftFrom, saveBeneficiary, setDraft, useBeneficiaries } from "@/lib/upi-store";
import { PrimaryAccountBar } from "@/components/upi/PrimaryAccountBar";
import { toast } from "sonner";
import { useBottomNavOffset } from "@/hooks/use-bottom-nav-offset";
import { useAppSettings } from "@/lib/app-settings";
import { isPhonePeGloballyActive } from "@/lib/active-interface";

const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;

export const Route = createFileRoute("/to-bank/$bankId")({
  head: () => ({ meta: [
    { title: "Enter Bank Account — FreedomPay" },
    { name: "description", content: "Enter recipient bank account details to prepare a simulated payment." },
    { property: "og:title", content: "Enter Bank Account — FreedomPay" },
    { property: "og:description", content: "Enter recipient bank account details to prepare a simulated payment." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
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

function maskFull(account: string) {
  const a = account.replace(/\D/g, "");
  if (a.length <= 4) return a;
  return "•".repeat(a.length - 4) + a.slice(-4);
}

function Page() {
  const { bankId } = useParams({ from: "/to-bank/$bankId" });
  const bank = getBank(bankId)!;
  const settings = useAppSettings();
  const phonePe = isPhonePeGloballyActive(settings);
  const nav = useNavigate();
  const [acc, setAcc] = useState("");
  const [name, setName] = useState("");
  const [ifsc, setIfsc] = useState("");
  const [confirmAcc, setConfirmAcc] = useState("");
  const navOffset = useBottomNavOffset();
  const [verified, setVerified] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [saving, setSaving] = useState(false);
  const beneficiaries = useBeneficiaries();

  const account = acc.replace(/\D/g, "");

  const matched = useMemo(() => {
    if (account.length < 8) return undefined;
    return beneficiaries.find((b) => b.bankId === bank.id && b.accountNumber === account);
  }, [account, bank.id, beneficiaries]);

  // Auto-detect & auto-verify on existing beneficiary; reset verification when
  // the account number changes.
  useEffect(() => {
    if (matched) {
      setName(matched.name);
      setIfsc(matched.ifsc ?? "");
      setVerified(true);
    } else {
      setVerified(false);
    }
  }, [matched]);

  const isNewAccount = !matched && account.length >= 8;

  const canVerify =
    !verified &&
    !matched &&
    account.length >= 8 &&
    confirmAcc === account &&
    name.trim().length >= 2 &&
    IFSC_RE.test(ifsc.trim());

  const validationMessage = verified || matched
    ? null
    : account.length < 8
      ? "Enter a valid account number (at least 8 digits)."
      : confirmAcc !== account
        ? "Confirm account number must match."
        : name.trim().length < 2
          ? "Enter the account holder name."
          : !IFSC_RE.test(ifsc.trim())
            ? "Enter a valid 11-character IFSC code."
            : "Verify the account to continue.";

  const verify = () => {
    if (!canVerify || verifying) return;
    setVerifying(true);
    if (phonePe) {
      setVerified(true);
      setVerifying(false);
      return;
    }
    // Simulate name-verification handshake for a manually entered account.
    window.setTimeout(() => {
      setVerifying(false);
      setVerified(true);
    }, 900);
  };

  const editAccount = () => {
    setVerified(false);
  };

  const proceed = async () => {
    if (!verified || saving) return;
    setSaving(true);
    try {
      const saved =
        matched ??
        (await saveBeneficiary({
          name: name.trim(),
          accountNumber: account,
          ifsc: ifsc.trim().toUpperCase(),
          bankId: bank.id,
          bankName: bank.name,
        }));

      if (!matched) toast.success("Beneficiary saved");

      setDraft(
        buildDraftFrom({
          recipientName: saved.name,
          accountNumber: saved.accountNumber,
          ifsc: saved.ifsc,
          bankId: bank.id,
          bankName: bank.name,
          isSavedBeneficiary: true,
          beneficiaryId: saved.id,
        }),
      );
      nav({ to: "/pay/amount" });
    } catch (e: any) {
      console.error("[to-bank saveBeneficiary]", e);
      const msg = e?.message || e?.details || e?.hint || String(e);
      toast.error(`Could not save beneficiary: ${msg}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <MobileShell>
      {phonePe ? <header className="flex min-h-14 items-center gap-3 border-b border-border px-4"><Link to="/to-bank" aria-label="Back to Send Money" className="grid h-10 w-10 shrink-0 place-items-center rounded-full"><ArrowLeft className="h-5 w-5" /></Link><h1 className="min-w-0 flex-1 truncate text-base font-semibold">Account number &amp; IFSC</h1><CircleHelp className="h-5 w-5 text-muted-foreground" aria-hidden="true" /></header> : <TopBar title="Enter account details" showHelp />}
      <div className="px-5" style={{ paddingBottom: `${navOffset + 140}px` }}>
        <PrimaryAccountBar label="Sending from" />
        {phonePe && <p className="mt-3 rounded-xl border border-dashed border-border px-3 py-2 text-center text-[10px] font-semibold text-muted-foreground">TEST FLOW · Details are not verified with the bank.</p>}

        {/* Selected / transferring-to bank */}
        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
          <BankLogo bank={bank} size="md" />
          <div className="min-w-0">
            <div className="text-xs text-muted-foreground">Transferring to</div>
            <div className="font-semibold truncate">{bank.name}</div>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          {/* Account number */}
          <label className="block">
            <div
              className={`rounded-2xl border bg-card px-4 py-3 ${
                verified ? "border-success/50" : "border-border focus-within:border-bank"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">
                  Account Number
                </div>
                {verified && (
                  <button
                    type="button"
                    onClick={editAccount}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-bank"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                )}
              </div>
              {verified ? (
                <div className="mt-1 text-base font-medium tracking-[0.15em]">
                  {maskFull(account)}
                </div>
              ) : (
                <input
                  inputMode="numeric"
                  autoComplete="off"
                  value={acc}
                  onChange={(e) => setAcc(e.target.value.replace(/\D/g, "").slice(0, 18))}
                  placeholder="Enter account number"
                  className="mt-1 w-full bg-transparent text-base font-medium tracking-wide outline-none"
                />
              )}
            </div>
          </label>

          {/* Verified holder card */}
          {verified ? (
            <div className="flex items-start gap-2.5 rounded-2xl bg-success-surface text-success px-4 py-3">
              <CheckCircle2 className="h-5 w-5 mt-0.5 shrink-0" />
              <div className="min-w-0 text-sm">
                <div className="text-[11px] uppercase tracking-wider font-semibold opacity-80">
                  {phonePe ? matched ? "Saved beneficiary details" : "Local details check · not bank verified" : "Verified Account Holder Name"}
                </div>
                <div className="font-semibold text-base text-foreground truncate">{name}</div>
                <div className="opacity-80">{bank.name} • xx{account.slice(-4)}{phonePe ? " · entered details only" : ""}</div>
              </div>
            </div>
          ) : isNewAccount ? (
            <>
              {/* New account — manual entry */}
              <Field label="Confirm Account Number" error={confirmAcc && confirmAcc !== account ? "Account numbers do not match" : undefined}>
                <input
                  inputMode="numeric"
                  autoComplete="off"
                  value={confirmAcc}
                  onChange={(e) => setConfirmAcc(e.target.value.replace(/\D/g, "").slice(0, 18))}
                  placeholder="Re-enter account number"
                  className="w-full bg-transparent text-base font-medium tracking-wide outline-none"
                />
              </Field>
              <Field label="Account Holder Name">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name as on bank account"
                  className="w-full bg-transparent text-base font-medium outline-none"
                />
              </Field>
              <Field label="IFSC Code">
                <input
                  value={ifsc}
                  onChange={(e) => setIfsc(e.target.value.toUpperCase().slice(0, 11))}
                  placeholder="e.g. HDFC0001234"
                  className="w-full bg-transparent text-base font-medium tracking-wide outline-none"
                />
              </Field>
              <button
                disabled={!canVerify || verifying}
                onClick={verify}
                className="w-full rounded-2xl border border-bank text-bank font-semibold py-3.5 inline-flex items-center justify-center gap-2 disabled:opacity-40"
              >
                {verifying ? (
                  <>
                      <Loader2 className="h-4 w-4 animate-spin" /> {phonePe ? "Checking details…" : "Verifying account…"}
                  </>
                ) : (
                  <>
                      {phonePe ? <CheckCircle2 className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />} {phonePe ? "Validate details" : "Verify Account"}
                  </>
                )}
              </button>
              {phonePe && <p className="text-center text-[10px] leading-relaxed text-muted-foreground">Validation checks entered fields only. It does not confirm the account holder with a bank.</p>}
            </>
          ) : null}
        </div>
      </div>

      {/* Fixed Continue bar — sits above the main navigation, never under it */}
      <div
        className="fixed left-1/2 z-50 -translate-x-1/2 w-full max-w-md bg-background border-t border-border px-5 pt-3"
        style={{ bottom: `${navOffset}px`, paddingBottom: navOffset ? "0.75rem" : "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        {!verified && validationMessage && (
          <p role="status" className="mb-2 text-center text-xs text-muted-foreground">{validationMessage}</p>
        )}
        <button
          disabled={!verified || saving}
          onClick={proceed}
          className="w-full rounded-2xl bg-primary text-primary-foreground font-semibold py-4 disabled:opacity-40"
        >
          {saving ? "Processing…" : "Continue"}
        </button>
      </div>
    </MobileShell>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div
        className={`rounded-2xl border bg-card px-4 py-3 ${
          error ? "border-destructive" : "border-border focus-within:border-bank"
        }`}
      >
        <div className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">{label}</div>
        <div className="mt-1">{children}</div>
      </div>
      {error && <div className="text-xs text-destructive mt-1.5 px-1">{error}</div>}
    </label>
  );
}
