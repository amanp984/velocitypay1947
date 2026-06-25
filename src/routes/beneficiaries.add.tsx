import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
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

const search = z.object({
  account: z.string().optional(),
  bankId: z.string().optional(),
  next: z.enum(["pay", "list"]).optional(),
  editId: z.string().optional(),
});

export const Route = createFileRoute("/beneficiaries/add")({
  head: () => ({ meta: [{ title: "Add Beneficiary — FreedomPay" }] }),
  validateSearch: search,
  component: AddBenf,
});

function AddBenf() {
  const nav = useNavigate();
  const { account, bankId, next, editId } = useSearch({ from: "/beneficiaries/add" });
  const editing = editId ? getBeneficiary(editId) : undefined;

  const [name, setName] = useState(editing?.name ?? "");
  const [nickname, setNickname] = useState(editing?.nickname ?? "");
  const [mobile, setMobile] = useState(editing?.mobile ?? "");
  const [ifsc, setIfsc] = useState(editing?.ifsc ?? "");
  const [bId, setBId] = useState(editing?.bankId ?? bankId ?? BANKS[0].id);
  const [acc, setAcc] = useState(editing?.accountNumber ?? account ?? "");

  useEffect(() => {
    if (editing) {
      setName(editing.name);
      setNickname(editing.nickname ?? "");
      setMobile(editing.mobile ?? "");
      setIfsc(editing.ifsc ?? "");
      setBId(editing.bankId);
      setAcc(editing.accountNumber);
    }
  }, [editId]);

  const valid = name.trim().length >= 2 && acc.length >= 8 && bId;

  const submit = async () => {
    if (!valid) return;
    const bank = getBank(bId)!;
    if (editing) {
      updateBeneficiary(editing.id, {
        name: name.trim(),
        bankId: bank.id,
        bankName: bank.name,
        accountNumber: acc,
        ifsc: ifsc.trim() || undefined,
        nickname: nickname.trim() || undefined,
        mobile: mobile.trim() || undefined,
      });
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
      mobile: mobile.trim() || undefined,
    });

    if (next === "pay") {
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
      nav({ to: "/beneficiaries" });
    }
  };

  return (
    <MobileShell>
      <TopBar title={editing ? "Edit Beneficiary" : "Add Beneficiary"} />
      <div className="px-5 pb-10 space-y-4">
        <Field label="Beneficiary Name">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className="w-full bg-transparent outline-none text-base font-medium" />
        </Field>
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
        <Field label="IFSC Code">
          <input
            value={ifsc}
            onChange={(e) => setIfsc(e.target.value.toUpperCase().slice(0, 11))}
            placeholder="e.g. HDFC0001234"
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
          {editing ? "Save Changes" : next === "pay" ? "Save & Continue" : "Save Beneficiary"}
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
