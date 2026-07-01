import { useState } from "react";
import { Loader2, Star, Trash2, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  useAccounts,
  updateAccountFull,
  addAccount,
  deleteAccount,
  setPrimaryAccount,
  type MyAccount,
} from "@/lib/upi-store";
import { BANKS } from "@/lib/banks";
import { Card, SectionTitle, Field, TextInput, PrimaryButton } from "./ui";

const ACCOUNT_TYPES = ["Savings", "Current", "Salary", "NRI"];

function BankSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
    >
      {BANKS.map((b) => (
        <option key={b.id} value={b.id}>
          {b.name}
        </option>
      ))}
    </select>
  );
}

function AccountCard({ acc }: { acc: MyAccount }) {
  const [f, setF] = useState({
    bankId: acc.bankId,
    holderName: acc.holderName,
    accountNumber: acc.accountNumber,
    ifsc: acc.ifsc ?? "",
    balance: String(acc.balance),
    accountType: acc.accountType ?? "Savings",
    isActive: acc.isActive ?? true,
  });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await updateAccountFull(acc.id, {
        bankId: f.bankId,
        holderName: f.holderName,
        accountNumber: f.accountNumber,
        ifsc: f.ifsc,
        balance: Number(f.balance) || 0,
        accountType: f.accountType,
        isActive: f.isActive,
      });
      toast.success("Account updated");
    } catch {
      toast.error("Update failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className={acc.isActive === false ? "opacity-60" : ""}>
      <div className="mb-3 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
          {acc.isPrimary && <Star className="h-4 w-4 fill-warning text-warning" />}
          {acc.isPrimary ? "Primary" : "Account"}
        </span>
        <div className="flex items-center gap-2">
          {!acc.isPrimary && (
            <button
              onClick={() => setPrimaryAccount(acc.id).then(() => toast.success("Set as primary"))}
              className="rounded-lg border border-border px-2 py-1 text-[11px] hover:bg-muted"
            >
              Make primary
            </button>
          )}
          <button
            onClick={() => {
              if (confirm("Delete this account?")) deleteAccount(acc.id).then(() => toast.success("Deleted"));
            }}
            className="rounded-lg p-1 text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <Field label="Bank">
            <BankSelect value={f.bankId} onChange={(v) => setF({ ...f, bankId: v })} />
          </Field>
        </div>
        <div className="col-span-2">
          <Field label="Account Holder">
            <TextInput value={f.holderName} onChange={(e) => setF({ ...f, holderName: e.target.value })} />
          </Field>
        </div>
        <Field label="Account Number">
          <TextInput value={f.accountNumber} onChange={(e) => setF({ ...f, accountNumber: e.target.value })} />
        </Field>
        <Field label="IFSC">
          <TextInput value={f.ifsc} onChange={(e) => setF({ ...f, ifsc: e.target.value })} />
        </Field>
        <Field label="Balance (₹)">
          <TextInput type="number" value={f.balance} onChange={(e) => setF({ ...f, balance: e.target.value })} />
        </Field>
        <Field label="Account Type">
          <select
            value={f.accountType}
            onChange={(e) => setF({ ...f, accountType: e.target.value })}
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          >
            {ACCOUNT_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </Field>
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={f.isActive}
          onChange={(e) => setF({ ...f, isActive: e.target.checked })}
          className="h-4 w-4"
        />
        Active
      </label>
      <PrimaryButton onClick={save} disabled={saving} className="mt-3 w-full">
        {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save
      </PrimaryButton>
    </Card>
  );
}

export function AccountManager() {
  const accounts = useAccounts();
  const [adding, setAdding] = useState(false);

  const addNew = async () => {
    setAdding(true);
    try {
      await addAccount({
        bankId: "hdfc-bank",
        bankName: "HDFC Bank",
        holderName: "New Account",
        accountNumber: String(Math.floor(100000000000 + Math.random() * 900000000000)),
        ifsc: "",
        balance: 0,
      });
      toast.success("Account added");
    } catch {
      toast.error("Could not add");
    } finally {
      setAdding(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <SectionTitle title="Account Manager" subtitle="Edit primary & linked accounts" />
        <PrimaryButton onClick={addNew} disabled={adding} className="mb-4">
          {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add
        </PrimaryButton>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {accounts.map((a) => (
          <AccountCard key={a.id} acc={a} />
        ))}
      </div>
    </div>
  );
}
