import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { AtSign, Landmark } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { BankPicker } from "@/components/upi/BankPicker";
import { BANKS, getBank } from "@/lib/banks";
import {
  buildDraftFrom,
  getBeneficiary,
  saveBeneficiary,
  setDraft,
  updateBeneficiary,
} from "@/lib/upi-store";
import { toast } from "sonner";

const search = z.object({
  account: z.string().optional(),
  bankId: z.string().optional(),
  next: z.enum(["pay", "list"]).optional(),
  editId: z.string().optional(),
  tab: z.enum(["bank", "upi"]).optional(),
});

export const Route = createFileRoute("/beneficiaries/add")({
  head: () => ({ meta: [
    { title: "Add Beneficiary — FreedomPay" },
    { name: "description", content: "Add or update a saved payee with bank account or UPI details in the simulated demo." },
    { property: "og:title", content: "Add Beneficiary — FreedomPay" },
    { property: "og:description", content: "Add or update a saved payee with bank account or UPI details in the simulated demo." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  validateSearch: search,
  component: AddBenf,
});

function AddBenf() {
  const nav = useNavigate();
  const { account, bankId, next, editId, tab } = useSearch({ from: "/beneficiaries/add" });
  const editing = editId ? getBeneficiary(editId) : undefined;
  const initialTab: "bank" | "upi" =
    editing?.bankId === "upi" ? "upi" : (tab ?? "bank");
  const [activeTab, setActiveTab] = useState<"bank" | "upi">(initialTab);

  return (
    <MobileShell>
      <TopBar title={editing ? "Edit Beneficiary" : "Add Beneficiary"} />
      <div className="px-5 pb-10">
        {!editing && (
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-muted p-1 mb-5">
            <TabBtn active={activeTab === "bank"} onClick={() => setActiveTab("bank")}>
              <Landmark className="h-4 w-4" /> Bank Account
            </TabBtn>
            <TabBtn active={activeTab === "upi"} onClick={() => setActiveTab("upi")}>
              <AtSign className="h-4 w-4" /> UPI ID
            </TabBtn>
          </div>
        )}

        {activeTab === "bank" ? (
          <BankAccountForm
            editing={editing}
            defaultBankId={bankId}
            defaultAccount={account}
            onSavedNext={next}
            nav={nav}
          />
        ) : (
          <UpiForm editing={editing} onSavedNext={next} nav={nav} />
        )}
      </div>
    </MobileShell>
  );
}

function TabBtn({ active, children, onClick }: { active: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition ${
        active ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"
      }`}
    >
      {children}
    </button>
  );
}

function BankAccountForm({
  editing,
  defaultBankId,
  defaultAccount,
  onSavedNext,
  nav,
}: {
  editing?: ReturnType<typeof getBeneficiary>;
  defaultBankId?: string;
  defaultAccount?: string;
  onSavedNext?: "pay" | "list";
  nav: ReturnType<typeof useNavigate>;
}) {
  const [name, setName] = useState(editing?.name ?? "");
  const [nickname, setNickname] = useState(editing?.nickname ?? "");
  const [ifsc, setIfsc] = useState(editing?.ifsc ?? "");
  const [bId, setBId] = useState(editing?.bankId ?? defaultBankId ?? BANKS[0].id);
  const [acc, setAcc] = useState(editing?.accountNumber ?? defaultAccount ?? "");
  const [conf, setConf] = useState(editing?.accountNumber ?? defaultAccount ?? "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editing) {
      setName(editing.name);
      setNickname(editing.nickname ?? "");
      setIfsc(editing.ifsc ?? "");
      setBId(editing.bankId);
      setAcc(editing.accountNumber);
      setConf(editing.accountNumber);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing?.id]);

  const mismatch = conf.length > 0 && acc !== conf;
  const valid = name.trim().length >= 2 && acc.length >= 8 && acc === conf && bId;

  const submit = async () => {
    if (!valid || saving) return;
    setSaving(true);
    try {
      const bank = getBank(bId)!;
      if (editing) {
        await updateBeneficiary(editing.id, {
          name: name.trim(),
          bankId: bank.id,
          bankName: bank.name,
          accountNumber: acc,
          ifsc: ifsc.trim() || undefined,
          nickname: nickname.trim() || undefined,
        });
        toast.success("Beneficiary updated");
        nav({ to: "/beneficiaries" });
        return;
      }
      const saved = await saveBeneficiary({
        name: name.trim(),
        bankId: bank.id,
        bankName: bank.name,
        accountNumber: acc,
        ifsc: ifsc.trim() || undefined,
        nickname: nickname.trim() || undefined,
      });
      toast.success("Beneficiary saved");
      if (onSavedNext === "pay") {
        setDraft(
          buildDraftFrom({
            recipientName: saved.name,
            accountNumber: saved.accountNumber,
            ifsc: saved.ifsc,
            bankId: saved.bankId,
            bankName: saved.bankName,
            isSavedBeneficiary: true,
          }),
        );
        nav({ to: "/pay/amount" });
      } else {
        nav({ to: "/pay-anyone" });
      }
    } catch (e: any) {
      console.error("[beneficiaries.add]", e);
      toast.error(`Could not save beneficiary: ${e?.message || e?.details || e?.hint || String(e)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <BankPicker value={bId} onChange={setBId} label="Select Bank" />
      <Field label="Account Number">
        <input
          inputMode="numeric"
          value={acc}
          onChange={(e) => setAcc(e.target.value.replace(/\D/g, "").slice(0, 18))}
          placeholder="Enter account number"
          className="w-full bg-transparent outline-none text-base font-medium tracking-wide"
        />
      </Field>
      <Field label="Confirm Account Number" error={mismatch ? "Account numbers don't match" : undefined}>
        <input
          inputMode="numeric"
          value={conf}
          onChange={(e) => setConf(e.target.value.replace(/\D/g, "").slice(0, 18))}
          placeholder="Re-enter account number"
          className="w-full bg-transparent outline-none text-base font-medium tracking-wide"
          onPaste={(e) => e.preventDefault()}
        />
      </Field>
      <Field label="IFSC Code">
        <input
          value={ifsc}
          onChange={(e) => setIfsc(e.target.value.toUpperCase().slice(0, 11))}
          placeholder="e.g. HDFC0001234"
          className="w-full bg-transparent outline-none text-base font-medium tracking-wide"
        />
      </Field>
      <Field label="Account Holder Name">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Full name as on bank account"
          className="w-full bg-transparent outline-none text-base font-medium"
        />
      </Field>
      <Field label="Nickname (optional)">
        <input
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder="e.g. Mom, Landlord"
          className="w-full bg-transparent outline-none text-base"
        />
      </Field>

      <button
        disabled={!valid || saving}
        onClick={submit}
        className="w-full rounded-2xl bg-success text-success-foreground font-semibold py-4 disabled:opacity-40 mt-2"
      >
        {saving ? "Saving…" : editing ? "Save Changes" : onSavedNext === "pay" ? "Save & Continue" : "Save Beneficiary"}
      </button>
    </div>
  );
}

function UpiForm({
  editing,
  onSavedNext,
  nav,
}: {
  editing?: ReturnType<typeof getBeneficiary>;
  onSavedNext?: "pay" | "list";
  nav: ReturnType<typeof useNavigate>;
}) {
  const [upi, setUpi] = useState(editing?.bankId === "upi" ? editing.accountNumber : "");
  const [name, setName] = useState(editing?.name ?? "");
  const [saving, setSaving] = useState(false);

  const inferredName = upi.split("@")[0].replace(/[._-]+/g, " ").trim();
  const valid = /^[\w.\-]{2,}@[\w.\-]{2,}$/.test(upi.trim()) && (name.trim().length >= 2 || inferredName.length >= 2);

  const submit = async () => {
    if (!valid || saving) return;
    setSaving(true);
    try {
      if (editing) {
        await updateBeneficiary(editing.id, {
          name: name.trim() || inferredName || "UPI User",
          bankId: "upi",
          bankName: "UPI",
          accountNumber: upi.trim(),
        });
        toast.success("Beneficiary updated");
        nav({ to: "/beneficiaries" });
        return;
      }
      const saved = await saveBeneficiary({
        name: name.trim() || inferredName || "UPI User",
        bankId: "upi",
        bankName: "UPI",
        accountNumber: upi.trim(),
      });
      toast.success("Beneficiary saved");
      if (onSavedNext === "pay") {
        setDraft(
          buildDraftFrom({
            recipientName: saved.name,
            upiId: saved.accountNumber,
            bankId: "upi",
            bankName: "UPI",
            isSavedBeneficiary: true,
            beneficiaryId: saved.id,
          }),
        );
        nav({ to: "/pay/amount" });
      } else {
        nav({ to: "/pay-anyone" });
      }
    } catch (e: any) {
      console.error("[beneficiaries.add]", e);
      toast.error(`Could not save beneficiary: ${e?.message || e?.details || e?.hint || String(e)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <Field label="UPI ID">
        <input
          value={upi}
          onChange={(e) => setUpi(e.target.value.toLowerCase())}
          placeholder="name@okhdfcbank"
          autoCapitalize="off"
          autoCorrect="off"
          className="w-full bg-transparent outline-none text-base font-medium"
        />
      </Field>
      <Field label="UPI Name (Display Name)">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={inferredName || "e.g. Rahul Kumar"}
          className="w-full bg-transparent outline-none text-base font-medium"
        />
      </Field>
      <button
        disabled={!valid || saving}
        onClick={submit}
        className="w-full rounded-2xl bg-success text-success-foreground font-semibold py-4 disabled:opacity-40 mt-2"
      >
        {saving ? "Saving…" : editing ? "Save Changes" : "Save Beneficiary"}
      </button>
    </div>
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
