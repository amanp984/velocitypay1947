import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Plus, Save, Trash2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { useAccounts, saveAccountDrafts, type MyAccount } from "@/lib/upi-store";
import { BANKS } from "@/lib/banks";
import { BankLogo } from "@/components/upi/BankLogo";
import { ACCOUNT_FIELDS, type AccountVisibility } from "@/lib/account-config";
import { adminSaveAllSettings } from "@/lib/admin.functions";
import { useAppSettings, type AppSettings } from "@/lib/app-settings";
import { splitForSave } from "./AppearanceManager";
import { Card, SectionTitle, Field, TextInput, PrimaryButton } from "./ui";

type DraftAccount = Omit<MyAccount, "createdAt"> & { createdAt?: number };
const EMPTY_DRAFT: DraftAccount = { id: "new-account", bankId: BANKS[0]?.id ?? "", bankName: BANKS[0]?.name ?? "", holderName: "", accountNumber: "", ifsc: "", branchName: "", balance: 0, isPrimary: false, accountType: "Savings", isActive: true };

function accountDraft(accounts: MyAccount[]): DraftAccount[] {
  return accounts.map((account) => ({ ...account, ifsc: account.ifsc ?? "", branchName: account.branchName ?? "" }));
}

export function AccountManager() {
  const savedAccounts = useAccounts();
  const savedSettings = useAppSettings();
  const saveSettings = useServerFn(adminSaveAllSettings);
  const navigate = useNavigate();
  const [draft, setDraft] = useState<DraftAccount[]>(() => accountDraft(savedAccounts));
  const [visibility, setVisibility] = useState<AccountVisibility>(savedSettings.accountVisibility);
  const [saving, setSaving] = useState(false);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const accountDraftIsDirty = JSON.stringify(draft) !== JSON.stringify(accountDraft(savedAccounts)) || deletedIds.length > 0;
  useEffect(() => { if (!accountDraftIsDirty) setDraft(accountDraft(savedAccounts)); }, [savedAccounts, accountDraftIsDirty]);
  const visibilityIsDirty = JSON.stringify(visibility) !== JSON.stringify(savedSettings.accountVisibility);
  useEffect(() => { if (!visibilityIsDirty) setVisibility(savedSettings.accountVisibility); }, [savedSettings.accountVisibility, visibilityIsDirty]);
  const dirty = useMemo(() => accountDraftIsDirty || JSON.stringify(visibility) !== JSON.stringify(savedSettings.accountVisibility), [accountDraftIsDirty, visibility, savedSettings.accountVisibility]);

  const patchAccount = (id: string, patch: Partial<DraftAccount>) => setDraft((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item));
  const add = () => setDraft((current) => [...current, { ...EMPTY_DRAFT, id: `new-${crypto.randomUUID()}`, isPrimary: current.length === 0 }]);
  const remove = (account: DraftAccount) => {
    setDraft((current) => current.filter((item) => item.id !== account.id));
    if (!account.id.startsWith("new-")) setDeletedIds((current) => [...current, account.id]);
  };
  const save = async () => {
    if (draft.length && draft.filter((account) => account.isPrimary).length !== 1) { toast.error("Select exactly one primary account"); return; }
    if (draft.some((account) => !account.holderName.trim() || !account.accountNumber.trim() || !account.bankId)) { toast.error("Complete each account's bank, holder name and account number"); return; }
    setSaving(true);
    try {
      await saveAccountDrafts(draft.map((account) => ({ id: account.id, bankId: account.bankId, holderName: account.holderName, accountNumber: account.accountNumber, ifsc: account.ifsc, branchName: account.branchName, balance: Number(account.balance) || 0, accountType: account.accountType ?? "Savings", isActive: account.isActive ?? true, isPrimary: account.isPrimary ?? false })), deletedIds);
      const nextSettings: AppSettings = { ...savedSettings, accountVisibility: visibility };
      await saveSettings({ data: splitForSave(nextSettings) });
      setDeletedIds([]);
      toast.success("Account changes saved");
      navigate({ to: "/" });
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not save account changes"); }
    finally { setSaving(false); }
  };

  return <div className="space-y-4 pb-8">
    <div className="flex flex-wrap items-start justify-between gap-3"><SectionTitle title="Account Management" subtitle="Changes remain drafts until saved. User screens stay read-only." /><div className="flex gap-2">{dirty && <PrimaryButton onClick={() => { setDraft(accountDraft(savedAccounts)); setVisibility(savedSettings.accountVisibility); setDeletedIds([]); }} className="border border-border bg-background text-foreground"><Undo2 className="h-4 w-4" />Discard</PrimaryButton>}<PrimaryButton onClick={() => void save()} disabled={saving || !dirty}>{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Save Changes</PrimaryButton></div></div>
    <div className="flex flex-wrap gap-2"><PrimaryButton onClick={add}><Plus className="h-4 w-4" />Add account</PrimaryButton><span className="self-center text-xs text-muted-foreground">Bank logos come from the selected Bank Database record.</span></div>
    {draft.map((account) => <Card key={account.id}>
      <div className="mb-3 flex items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><BankLogo bank={BANKS.find((bank) => bank.id === account.bankId)} size="md" /><h3 className="truncate font-semibold">{account.bankName || "Account"} {account.isPrimary ? "· Primary" : ""}</h3></div><button type="button" aria-label="Remove account" onClick={() => remove(account)} className="grid h-9 w-9 shrink-0 place-items-center text-destructive"><Trash2 className="h-4 w-4" /></button></div>
      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        <Field label="Bank"><select value={account.bankId} onChange={(event) => { const bank = BANKS.find((item) => item.id === event.target.value); patchAccount(account.id, { bankId: event.target.value, bankName: bank?.name ?? "" }); }} className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm">{BANKS.map((bank) => <option key={bank.id} value={bank.id}>{bank.name}</option>)}</select></Field>
        <Field label="Account holder"><TextInput value={account.holderName} onChange={(event) => patchAccount(account.id, { holderName: event.target.value })} /></Field>
        <Field label="Account number"><TextInput value={account.accountNumber} onChange={(event) => patchAccount(account.id, { accountNumber: event.target.value })} /></Field>
        <Field label="IFSC"><TextInput value={account.ifsc ?? ""} onChange={(event) => patchAccount(account.id, { ifsc: event.target.value })} /></Field>
        <Field label="Branch name"><TextInput value={account.branchName ?? ""} onChange={(event) => patchAccount(account.id, { branchName: event.target.value })} /></Field>
        <Field label="Demo balance (₹)"><TextInput type="number" min="0" value={String(account.balance)} onChange={(event) => patchAccount(account.id, { balance: Number(event.target.value) || 0 })} /></Field>
        <Field label="Account type"><select value={account.accountType ?? "Savings"} onChange={(event) => patchAccount(account.id, { accountType: event.target.value })} className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"><option>Savings</option><option>Current</option></select></Field>
        <Field label="Primary account"><select value={account.isPrimary ? "primary" : "secondary"} onChange={(event) => setDraft((current) => current.map((item) => ({ ...item, isPrimary: event.target.value === "primary" ? item.id === account.id : item.id === account.id ? false : item.isPrimary })))} className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"><option value="primary">Primary</option><option value="secondary">Secondary</option></select></Field>
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={account.isActive !== false} onChange={(event) => patchAccount(account.id, { isActive: event.target.checked })} className="h-4 w-4 accent-primary" />Active</label>
    </Card>)}
    <Card><SectionTitle title="Customer-visible account fields" subtitle="Turn off any information you do not want displayed to users." /><div className="grid gap-2 sm:grid-cols-2">{ACCOUNT_FIELDS.map((field) => <label key={field.key} className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-border px-3 py-2 text-sm"><span>{field.label}</span><input type="checkbox" checked={visibility[field.key]} onChange={(event) => setVisibility((current) => ({ ...current, [field.key]: event.target.checked }))} className="h-4 w-4 shrink-0 accent-primary" /></label>)}</div></Card>
  </div>;
}