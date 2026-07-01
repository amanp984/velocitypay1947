import { useState } from "react";
import { Loader2, Trash2, Plus, Pencil, AtSign, Landmark } from "lucide-react";
import { toast } from "sonner";
import {
  useBeneficiaries,
  saveBeneficiary,
  updateBeneficiary,
  deleteBeneficiary,
  type Beneficiary,
} from "@/lib/upi-store";
import { BANKS, getBank } from "@/lib/banks";
import { Card, SectionTitle, Field, TextInput, PrimaryButton } from "./ui";

type Draft = {
  id?: string;
  type: "bank" | "upi";
  name: string;
  nickname: string;
  bankId: string;
  accountNumber: string;
  ifsc: string;
  upiId: string;
};

const EMPTY: Draft = {
  type: "bank",
  name: "",
  nickname: "",
  bankId: "hdfc-bank",
  accountNumber: "",
  ifsc: "",
  upiId: "",
};

export function BeneficiaryManager() {
  const items = useBeneficiaries();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);

  const startAdd = () => setDraft({ ...EMPTY });
  const startEdit = (b: Beneficiary) =>
    setDraft({
      id: b.id,
      type: b.bankId === "upi" ? "upi" : "bank",
      name: b.name,
      nickname: b.nickname ?? "",
      bankId: b.bankId === "upi" ? "hdfc-bank" : b.bankId,
      accountNumber: b.bankId === "upi" ? "" : b.accountNumber,
      ifsc: b.ifsc ?? "",
      upiId: b.bankId === "upi" ? b.accountNumber : "",
    });

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      const isUpi = draft.type === "upi";
      const payload = {
        name: draft.name,
        bankId: isUpi ? "upi" : draft.bankId,
        bankName: isUpi ? "UPI" : getBank(draft.bankId)?.name ?? draft.bankId,
        accountNumber: isUpi ? draft.upiId.trim() : draft.accountNumber.trim(),
        ifsc: isUpi ? undefined : draft.ifsc,
        nickname: draft.nickname || undefined,
      };
      if (draft.id) {
        await updateBeneficiary(draft.id, payload);
        toast.success("Beneficiary updated");
      } else {
        await saveBeneficiary(payload);
        toast.success("Beneficiary added");
      }
      setDraft(null);
    } catch {
      toast.error("Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <SectionTitle title="Beneficiary Manager" subtitle="Bank & UPI payees" />
        {!draft && (
          <PrimaryButton onClick={startAdd} className="mb-4">
            <Plus className="h-4 w-4" /> Add
          </PrimaryButton>
        )}
      </div>

      {draft && (
        <Card className="mb-4">
          <div className="mb-3 flex gap-2">
            {(["bank", "upi"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setDraft({ ...draft, type: t })}
                className={`flex-1 rounded-xl px-3 py-2 text-sm font-medium ${
                  draft.type === t ? "bg-primary text-primary-foreground" : "bg-muted"
                }`}
              >
                {t === "bank" ? "Bank" : "UPI"}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Field label="Name">
                <TextInput value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
              </Field>
            </div>
            <div className="col-span-2">
              <Field label="Nickname">
                <TextInput value={draft.nickname} onChange={(e) => setDraft({ ...draft, nickname: e.target.value })} />
              </Field>
            </div>
            {draft.type === "bank" ? (
              <>
                <div className="col-span-2">
                  <Field label="Bank">
                    <select
                      value={draft.bankId}
                      onChange={(e) => setDraft({ ...draft, bankId: e.target.value })}
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                    >
                      {BANKS.filter((b) => b.id !== "upi").map((b) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </Field>
                </div>
                <Field label="Account Number">
                  <TextInput value={draft.accountNumber} onChange={(e) => setDraft({ ...draft, accountNumber: e.target.value })} />
                </Field>
                <Field label="IFSC">
                  <TextInput value={draft.ifsc} onChange={(e) => setDraft({ ...draft, ifsc: e.target.value })} />
                </Field>
              </>
            ) : (
              <div className="col-span-2">
                <Field label="UPI ID">
                  <TextInput value={draft.upiId} onChange={(e) => setDraft({ ...draft, upiId: e.target.value })} placeholder="name@bank" />
                </Field>
              </div>
            )}
          </div>
          <div className="mt-4 flex gap-2">
            <PrimaryButton onClick={save} disabled={saving} className="flex-1">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save
            </PrimaryButton>
            <button onClick={() => setDraft(null)} className="rounded-xl border border-border px-4 py-2 text-sm">
              Cancel
            </button>
          </div>
        </Card>
      )}

      <div className="grid gap-2">
        {items.map((b) => {
          const isUpi = b.bankId === "upi";
          return (
            <Card key={b.id} className="flex items-center gap-3 py-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-success/15 text-success">
                {isUpi ? <AtSign className="h-5 w-5" /> : <Landmark className="h-5 w-5" />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">
                  {b.name}
                  {b.nickname && <span className="ml-2 text-xs text-muted-foreground">({b.nickname})</span>}
                </div>
                <div className="truncate text-xs text-muted-foreground">
                  {isUpi ? b.accountNumber : `${b.bankName} • ${b.accountNumber}`}
                </div>
              </div>
              <button onClick={() => startEdit(b)} className="rounded-lg p-2 hover:bg-muted">
                <Pencil className="h-4 w-4 text-muted-foreground" />
              </button>
              <button
                onClick={() => {
                  if (confirm(`Delete ${b.name}?`)) deleteBeneficiary(b.id).then(() => toast.success("Deleted"));
                }}
                className="rounded-lg p-2 text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
