import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { BANKS, getBank } from "@/lib/banks";
import { saveBeneficiary, setDraft, SELF_ACCOUNT } from "@/lib/upi-store";

const search = z.object({
  account: z.string().optional(),
  bankId: z.string().optional(),
  next: z.enum(["pay", "list"]).optional(),
});

export const Route = createFileRoute("/beneficiaries/add")({
  head: () => ({ meta: [{ title: "Add Beneficiary — PayFlow" }] }),
  validateSearch: search,
  component: AddBenf,
});

function AddBenf() {
  const nav = useNavigate();
  const { account, bankId, next } = useSearch({ from: "/beneficiaries/add" });
  const [name, setName] = useState("");
  const [nickname, setNickname] = useState("");
  const [mobile, setMobile] = useState("");
  const [bId, setBId] = useState(bankId ?? BANKS[0].id);
  const [acc, setAcc] = useState(account ?? "");

  const valid = name.trim().length >= 2 && acc.length >= 8 && bId;

  const submit = () => {
    if (!valid) return;
    const bank = getBank(bId)!;
    const saved = saveBeneficiary({
      name: name.trim(),
      bankId: bank.id,
      bankName: bank.name,
      accountNumber: acc,
      nickname: nickname.trim() || undefined,
      mobile: mobile.trim() || undefined,
    });
    if (next === "pay") {
      setDraft({
        recipientName: saved.name,
        accountNumber: saved.accountNumber,
        bankId: saved.bankId,
        bankName: saved.bankName,
        fromBankId: SELF_ACCOUNT.bankId,
        fromAccountMasked: SELF_ACCOUNT.masked,
      });
      nav({ to: "/pay/amount" });
    } else {
      nav({ to: "/beneficiaries" });
    }
  };

  return (
    <MobileShell>
      <TopBar title="Add Beneficiary" />
      <div className="px-5 pb-10 space-y-4">
        <Field label="Beneficiary Name">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className="w-full bg-transparent outline-none text-base font-medium" />
        </Field>
        <Field label="Bank">
          <select
            value={bId}
            onChange={(e) => setBId(e.target.value)}
            className="w-full bg-transparent outline-none text-base font-medium"
          >
            {BANKS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Account Number">
          <input
            inputMode="numeric"
            value={acc}
            onChange={(e) => setAcc(e.target.value.replace(/\D/g, "").slice(0, 18))}
            placeholder="Account number"
            className="w-full bg-transparent outline-none text-base font-medium tracking-wide"
          />
        </Field>
        <Field label="Nickname (optional)">
          <input value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="e.g. Mom, Landlord" className="w-full bg-transparent outline-none text-base" />
        </Field>
        <Field label="Mobile Number (optional)">
          <input
            inputMode="numeric"
            value={mobile}
            onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
            placeholder="10-digit mobile"
            className="w-full bg-transparent outline-none text-base"
          />
        </Field>

        <button
          disabled={!valid}
          onClick={submit}
          className="w-full rounded-2xl bg-success text-success-foreground font-semibold py-4 disabled:opacity-40 mt-2"
        >
          {next === "pay" ? "Save & Continue" : "Save Beneficiary"}
        </button>
      </div>
    </MobileShell>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="rounded-2xl border border-border bg-card px-4 py-3 focus-within:border-bank">
        <div className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">{label}</div>
        <div className="mt-1">{children}</div>
      </div>
    </label>
  );
}
