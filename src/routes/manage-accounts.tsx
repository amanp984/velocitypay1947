import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Check, Plus, Trash2, Star, Pencil } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { BankPicker } from "@/components/upi/BankPicker";
import { BankLogo } from "@/components/upi/BankLogo";
import { BANKS, getBank } from "@/lib/banks";
import {
  addAccount,
  deleteAccount,
  formatINR,
  maskAccount,
  setPrimaryAccount,
  updateAccountBalance,
  useAccounts,
} from "@/lib/upi-store";


export const Route = createFileRoute("/manage-accounts")({
  head: () => ({ meta: [{ title: "Manage Accounts — FreedomPay" }] }),
  component: ManageAccounts,
});

function ManageAccounts() {
  const accounts = useAccounts();
  const [adding, setAdding] = useState(false);

  return (
    <MobileShell>
      <TopBar
        title="Manage Accounts"
        rightSlot={
          <button
            aria-label="Add account"
            onClick={() => setAdding(true)}
            className="h-10 w-10 grid place-items-center rounded-full hover:bg-muted"
          >
            <Plus className="h-5 w-5" />
          </button>
        }
      />
      <div className="px-5 pb-10">
        <p className="text-xs text-muted-foreground mb-3">
          Select your primary account. It will be used as the sender for all payments.
        </p>

        <ul className="space-y-3">
          {accounts.map((a) => {
            const bank = getBank(a.bankId);
            return (
              <li
                key={a.id}
                className={`rounded-2xl border bg-card p-4 ${a.isPrimary ? "border-success" : "border-border"}`}
              >
                <div className="flex items-center gap-3">
                  {bank && <BankLogo bank={bank} size="md" />}
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold truncate">{a.bankName}</div>
                    <div className="text-xs text-muted-foreground">{maskAccount(a.accountNumber)} • {a.holderName}</div>
                  </div>
                  <div className="text-right">
                    <BalanceCell id={a.id} balance={a.balance} />
                    {a.isPrimary && (
                      <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-success-surface text-success text-[10px] font-semibold px-2 py-0.5">
                        <Check className="h-3 w-3" /> Primary
                      </span>
                    )}
                  </div>

                </div>
                <div className="mt-3 flex gap-2">
                  {!a.isPrimary && (
                    <button
                      onClick={() => setPrimaryAccount(a.id)}
                      className="flex-1 rounded-xl bg-success text-success-foreground text-sm font-semibold py-2 inline-flex items-center justify-center gap-1.5"
                    >
                      <Star className="h-4 w-4" /> Set as Primary
                    </button>
                  )}
                  {accounts.length > 1 && (
                    <button
                      onClick={() => deleteAccount(a.id)}
                      className="rounded-xl border border-destructive/40 text-destructive text-sm font-semibold px-3 py-2 inline-flex items-center gap-1.5"
                    >
                      <Trash2 className="h-4 w-4" /> Remove
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        {adding && <AddAccountForm onClose={() => setAdding(false)} />}

        <Link to="/" className="mt-6 inline-flex text-sm font-semibold text-bank">
          ← Back to home
        </Link>
      </div>
    </MobileShell>
  );
}

function AddAccountForm({ onClose }: { onClose: () => void }) {
  const [bId, setBId] = useState(BANKS[0].id);
  const [acc, setAcc] = useState("");
  const [holder, setHolder] = useState("");
  const [ifsc, setIfsc] = useState("");
  const [balance, setBalance] = useState("5000");
  const [makePrimary, setMakePrimary] = useState(false);
  const [busy, setBusy] = useState(false);

  const valid = acc.length >= 8 && holder.trim().length >= 2;

  const save = async () => {
    if (!valid || busy) return;
    setBusy(true);
    try {
      const bank = getBank(bId)!;
      await addAccount({
        bankId: bank.id,
        bankName: bank.name,
        accountNumber: acc,
        ifsc: ifsc.trim() || undefined,
        holderName: holder.trim(),
        balance: Number(balance) || 0,
        isPrimary: makePrimary,
      });
      onClose();
    } catch (e) {
      console.error(e);
      alert("Failed to add account");
    } finally {
      setBusy(false);
    }
  };


  return (
    <div className="mt-5 rounded-3xl border border-border bg-card p-4 space-y-3">
      <div className="text-sm font-semibold">Add Bank Account</div>
      <BankPicker value={bId} onChange={setBId} label="Bank" />
      <Field label="Account Number">
        <input
          inputMode="numeric"
          value={acc}
          onChange={(e) => setAcc(e.target.value.replace(/\D/g, "").slice(0, 18))}
          placeholder="Account number"
          className="w-full bg-transparent outline-none text-base font-medium tracking-wide"
        />
      </Field>
      <Field label="Account Holder Name">
        <input
          value={holder}
          onChange={(e) => setHolder(e.target.value)}
          placeholder="Full name"
          className="w-full bg-transparent outline-none text-base font-medium"
        />
      </Field>
      <Field label="IFSC (optional)">
        <input
          value={ifsc}
          onChange={(e) => setIfsc(e.target.value.toUpperCase().slice(0, 11))}
          placeholder="e.g. HDFC0001234"
          className="w-full bg-transparent outline-none text-base font-medium tracking-wide"
        />
      </Field>
      <label className="flex items-center gap-2 text-sm">
      <Field label="Available Balance (₹)">
        <input
          inputMode="decimal"
          value={balance}
          onChange={(e) => setBalance(e.target.value.replace(/[^\d.]/g, ""))}
          placeholder="0.00"
          className="w-full bg-transparent outline-none text-base font-medium tracking-wide"
        />
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={makePrimary} onChange={(e) => setMakePrimary(e.target.checked)} />
        Set as primary account
      </label>

      <div className="flex gap-2 pt-1">
        <button onClick={onClose} className="flex-1 rounded-xl border border-border py-2.5 text-sm font-semibold">
          Cancel
        </button>
        <button
          onClick={save}
          disabled={!valid}
          className="flex-1 rounded-xl bg-success text-success-foreground py-2.5 text-sm font-semibold disabled:opacity-40"
        >
          Add Account
        </button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="rounded-2xl border border-border bg-background px-4 py-2.5 focus-within:border-bank">
        <div className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">{label}</div>
        <div className="mt-1">{children}</div>
      </div>
    </label>
  );
}

function BalanceCell({ id, balance }: { id: string; balance: number }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(String(balance));
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const n = Number(value);
    if (Number.isNaN(n) || n < 0) return;
    setBusy(true);
    try {
      await updateAccountBalance(id, n);
      setEditing(false);
    } finally {
      setBusy(false);
    }
  };

  if (!editing) {
    return (
      <button
        onClick={() => {
          setValue(String(balance));
          setEditing(true);
        }}
        className="inline-flex items-center gap-1 text-sm font-semibold hover:text-bank"
        aria-label="Edit balance"
      >
        {formatINR(balance)}
        <Pencil className="h-3 w-3 opacity-60" />
      </button>
    );
  }
  return (
    <div className="flex items-center gap-1">
      <input
        autoFocus
        inputMode="decimal"
        value={value}
        onChange={(e) => setValue(e.target.value.replace(/[^\d.]/g, ""))}
        onKeyDown={(e) => {
          if (e.key === "Enter") save();
          if (e.key === "Escape") setEditing(false);
        }}
        className="w-24 rounded-md border border-border bg-background px-2 py-1 text-sm font-semibold text-right outline-none focus:border-bank"
      />
      <button
        onClick={save}
        disabled={busy}
        className="h-7 w-7 grid place-items-center rounded-md bg-success text-success-foreground disabled:opacity-50"
        aria-label="Save"
      >
        <Check className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

