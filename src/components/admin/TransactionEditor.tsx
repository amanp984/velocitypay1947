/**
 * Transaction Editor — admin can fully edit one existing transaction.
 *
 * Edits transaction-level fields (receiver, sender, payment) via
 * `updateTransaction`, plus per-transaction receipt overrides (template,
 * theme, accent, section visibility, payment mode) via `setTxnOverride`.
 *
 * Bank logo management for the sender/receiver banks reuses
 * `adminUpdateBank`, so replacing a bank logo propagates to every screen
 * that uses `BankLogo` (payment, receipt, history, beneficiaries, etc.)
 * automatically — no per-transaction override needed.
 *
 * A live receipt preview mirrors every edit in real time before save.
 */
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Search, RefreshCw, Upload, Save, X, Eye } from "lucide-react";
import { toast } from "sonner";
import {
  useTransactions,
  generateUniqueUtr,
  useBanks,
  formatINR,
  type Transaction,
  type BankRow,
} from "@/lib/upi-store";
import { adminUpdateBank, adminUpdateTransaction } from "@/lib/admin.functions";
import { fileToCompressedDataUrl } from "@/lib/image-compress";
import { BankLogo } from "@/components/upi/BankLogo";
import { useAppSettings, type AppSettings } from "@/lib/app-settings";
import {
  DETAILS_TEMPLATES,
  DETAILS_SECTIONS,
  DETAILS_THEMES,
  type DetailsTemplate,
  type DetailsSectionKey,
} from "@/lib/details-config";
import {
  SUCCESS_TEMPLATES,
  type SuccessTemplate,
} from "@/lib/success-config";
import {
  getTxnOverride,
  setTxnOverride,
  useTxnOverrides,
  type TxnOverride,
} from "@/lib/txn-overrides";
import { DetailsScreenRenderer } from "@/routes/history.$txnId";
import { Card, SectionTitle, TextInput, PrimaryButton, Field } from "./ui";

function toDateInput(ts: number) {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function toTimeInput(ts: number) {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

type Form = {
  beneficiaryName: string;
  upiId: string;
  accountNumber: string;
  bankId: string;
  bankName: string;
  fromBankId: string;
  fromBankName: string;
  fromAccountMasked: string;
  amount: string;
  utr: string;
  date: string;
  time: string;
  status: Transaction["status"];
  paymentMode: "UPI" | "Bank Account";
  note: string;
};

export function TransactionEditor() {
  const txns = useTransactions();
  const banks = useBanks();
  const settings = useAppSettings();
  const overrides = useTxnOverrides();
  const updateBank = useServerFn(adminUpdateBank);
  const updateTxn = useServerFn(adminUpdateTransaction);

  const [q, setQ] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [logoBusy, setLogoBusy] = useState<"sender" | "receiver" | null>(null);
  const [showPreview, setShowPreview] = useState(true);

  const selected = txns.find((t) => t.id === selectedId) ?? null;
  const override = selectedId ? overrides[selectedId] : undefined;

  const [form, setForm] = useState<Form | null>(null);
  const [ov, setOv] = useState<TxnOverride>({});

  // Load form when selection changes.
  useEffect(() => {
    if (!selected) {
      setForm(null);
      return;
    }
    setForm({
      beneficiaryName: selected.beneficiaryName,
      upiId: selected.upiId ?? "",
      accountNumber: selected.accountNumber ?? "",
      bankId: selected.bankId,
      bankName: selected.bankName,
      fromBankId: selected.fromBankId ?? "",
      fromBankName: selected.fromBankName ?? "",
      fromAccountMasked: selected.fromAccountMasked ?? "",
      amount: String(selected.amount),
      utr: selected.utr,
      date: toDateInput(selected.createdAt),
      time: toTimeInput(selected.createdAt),
      status: selected.status,
      paymentMode:
        (getTxnOverride(selected.id)?.paymentMode) ??
        (selected.upiId ? "UPI" : "Bank Account"),
      note: selected.note ?? "",
    });
    setOv(getTxnOverride(selected.id) ?? {});
  }, [selectedId, selected]);

  const filtered = useMemo(() => {
    if (!q.trim()) return txns;
    const s = q.toLowerCase();
    return txns.filter(
      (t) =>
        t.beneficiaryName.toLowerCase().includes(s) ||
        t.utr.includes(s) ||
        String(t.amount).includes(s) ||
        t.bankName.toLowerCase().includes(s),
    );
  }, [txns, q]);

  const pickBank = (id: string): BankRow | undefined =>
    banks.find((b) => b.id === id);

  const setF = (patch: Partial<Form>) => setForm((f) => (f ? { ...f, ...patch } : f));

  const chooseReceiverBank = (id: string) => {
    const b = pickBank(id);
    if (!b) return;
    setF({ bankId: b.id, bankName: b.name });
  };
  const chooseSenderBank = (id: string) => {
    const b = pickBank(id);
    if (!b) return;
    setF({ fromBankId: b.id, fromBankName: b.name });
  };

  const newUtr = async () => {
    const utr = await generateUniqueUtr();
    setF({ utr });
  };

  const uploadBankLogo = async (which: "sender" | "receiver", file?: File) => {
    if (!file || !form) return;
    const bankId = which === "sender" ? form.fromBankId : form.bankId;
    if (!bankId) {
      toast.error("Select a bank first");
      return;
    }
    setLogoBusy(which);
    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      await updateBank({ data: { id: bankId, patch: { logo_url: dataUrl } } });
      toast.success("Logo updated everywhere");
    } catch (e) {
      toast.error(`Logo upload failed: ${(e as Error).message}`);
    } finally {
      setLogoBusy(null);
    }
  };

  const toggleSection = (k: DetailsSectionKey) => {
    const current =
      ov.sections?.[k] ?? settings.detailsConfig.sections[k] ?? true;
    setOv((o) => ({ ...o, sections: { ...(o.sections ?? {}), [k]: !current } }));
  };

  const save = async () => {
    if (!selected || !form) return;
    setSaving(true);
    try {
      const createdAt = new Date(`${form.date}T${form.time || "00:00"}`).getTime();
      await updateTxn({
        data: {
          id: selected.id,
          patch: {
            amount: Number(form.amount) || 0,
            status: form.status,
            utr: form.utr,
            created_at: new Date(createdAt).toISOString(),
            sender_bank_id: form.fromBankId || null,
            sender_bank_name: form.fromBankName,
            receiver_bank_id: form.bankId || null,
            receiver_bank: form.bankName,
            sender_account_masked: form.fromAccountMasked,
            receiver_account: form.accountNumber || null,
            receiver_upi_id: form.upiId || null,
            receiver_name: form.beneficiaryName,
            note: form.note,
          },
        },
      });
      setTxnOverride(selected.id, { ...ov, paymentMode: form.paymentMode });
      toast.success("Transaction saved — history & receipt updated");
    } catch (e) {
      toast.error(`Save failed: ${(e as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  // Merged draft transaction used for live preview.
  const previewTxn: Transaction | null =
    selected && form
      ? {
          ...selected,
          beneficiaryName: form.beneficiaryName,
          upiId: form.upiId || undefined,
          accountNumber: form.accountNumber || undefined,
          bankId: form.bankId,
          bankName: form.bankName,
          fromBankId: form.fromBankId || undefined,
          fromBankName: form.fromBankName || undefined,
          fromAccountMasked: form.fromAccountMasked || undefined,
          amount: Number(form.amount) || 0,
          utr: form.utr,
          status: form.status,
          createdAt: new Date(`${form.date}T${form.time || "00:00"}`).getTime(),
          note: form.note,
        }
      : null;

  const previewSettings: AppSettings = { ...settings };

  return (
    <div>
      <SectionTitle
        title="Transaction Editor"
        subtitle="Select a transaction to edit every field with live preview. Bank logo uploads propagate everywhere the bank appears."
      />

      {/* Transaction picker */}
      <Card className="mb-4">
        <div className="relative mb-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <TextInput
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, UTR, amount, bank…"
            className="pl-9"
          />
        </div>
        <div className="max-h-56 overflow-y-auto rounded-xl border border-border">
          {filtered.length === 0 ? (
            <p className="p-3 text-sm text-muted-foreground">No transactions found.</p>
          ) : (
            filtered.map((t) => {
              const on = t.id === selectedId;
              return (
                <button
                  key={t.id}
                  onClick={() => setSelectedId(t.id)}
                  className={`flex w-full items-center gap-3 border-b border-border px-3 py-2 text-left last:border-b-0 ${on ? "bg-primary/5" : "hover:bg-muted/60"}`}
                >
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-[10px] font-bold ${t.type === "received" ? "bg-success/15 text-success" : "bg-primary/10 text-primary"}`}>
                    {t.type === "received" ? "CR" : "DR"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{t.beneficiaryName}</div>
                    <div className="truncate text-[11px] text-muted-foreground">
                      UTR {t.utr} · {t.bankName}
                    </div>
                  </div>
                  <div className="text-sm font-semibold">{formatINR(t.amount)}</div>
                </button>
              );
            })
          )}
        </div>
      </Card>

      {!form || !selected ? (
        <p className="text-sm text-muted-foreground">Select a transaction to begin editing.</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
          {/* Editor column */}
          <div className="space-y-4">
            {/* Receiver */}
            <Card>
              <p className="mb-3 text-sm font-semibold">Receiver Details</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <Field label="Receiver Name">
                    <TextInput value={form.beneficiaryName} onChange={(e) => setF({ beneficiaryName: e.target.value })} />
                  </Field>
                </div>
                <Field label="UPI ID">
                  <TextInput value={form.upiId} onChange={(e) => setF({ upiId: e.target.value })} placeholder="name@bank" />
                </Field>
                <Field label="Account Number">
                  <TextInput value={form.accountNumber} onChange={(e) => setF({ accountNumber: e.target.value })} />
                </Field>
                <Field label="Bank Name">
                  <BankSelect value={form.bankId} banks={banks} onChange={chooseReceiverBank} fallbackLabel={form.bankName} />
                </Field>
                <Field label="Bank Logo">
                  <BankLogoField
                    bank={pickBank(form.bankId)}
                    busy={logoBusy === "receiver"}
                    onFile={(f) => uploadBankLogo("receiver", f)}
                  />
                </Field>
              </div>
            </Card>

            {/* Sender */}
            <Card>
              <p className="mb-3 text-sm font-semibold">Sender Details</p>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Sender Bank">
                  <BankSelect value={form.fromBankId} banks={banks} onChange={chooseSenderBank} fallbackLabel={form.fromBankName} />
                </Field>
                <Field label="Sender Account (masked)">
                  <TextInput value={form.fromAccountMasked} onChange={(e) => setF({ fromAccountMasked: e.target.value })} placeholder="xx4321" />
                </Field>
                <div className="col-span-2">
                  <Field label="Sender Bank Logo">
                    <BankLogoField
                      bank={pickBank(form.fromBankId)}
                      busy={logoBusy === "sender"}
                      onFile={(f) => uploadBankLogo("sender", f)}
                    />
                  </Field>
                </div>
              </div>
            </Card>

            {/* Payment */}
            <Card>
              <p className="mb-3 text-sm font-semibold">Payment Details</p>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Amount (₹)">
                  <TextInput type="number" value={form.amount} onChange={(e) => setF({ amount: e.target.value })} />
                </Field>
                <Field label="UTR Number">
                  <div className="flex gap-2">
                    <TextInput value={form.utr} onChange={(e) => setF({ utr: e.target.value })} />
                    <button onClick={newUtr} className="shrink-0 rounded-xl border border-border px-3 text-xs hover:bg-muted">
                      <RefreshCw className="h-4 w-4" />
                    </button>
                  </div>
                </Field>
                <Field label="Date">
                  <TextInput type="date" value={form.date} onChange={(e) => setF({ date: e.target.value })} />
                </Field>
                <Field label="Time">
                  <TextInput type="time" value={form.time} onChange={(e) => setF({ time: e.target.value })} />
                </Field>
                <Field label="Status">
                  <select
                    value={form.status}
                    onChange={(e) => setF({ status: e.target.value as Transaction["status"] })}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  >
                    <option value="success">Success</option>
                    <option value="pending">Pending</option>
                    <option value="processing">Processing</option>
                    <option value="failed">Failed</option>
                  </select>
                </Field>
                <Field label="Payment Mode">
                  <select
                    value={form.paymentMode}
                    onChange={(e) => setF({ paymentMode: e.target.value as "UPI" | "Bank Account" })}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  >
                    <option value="UPI">UPI</option>
                    <option value="Bank Account">Bank Account</option>
                  </select>
                </Field>
                <div className="col-span-2">
                  <Field label="Remarks / Note">
                    <TextInput value={form.note} onChange={(e) => setF({ note: e.target.value })} />
                  </Field>
                </div>
              </div>
            </Card>

            {/* Receipt overrides */}
            <Card>
              <p className="mb-3 text-sm font-semibold">Receipt Details (this transaction only)</p>

              <Field label="Payment Interface Template">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {SUCCESS_TEMPLATES.map((t) => {
                    const on = (ov.successTemplate ?? settings.successConfig.template) === t.key;
                    return (
                      <button
                        key={t.key}
                        onClick={() => setOv((o) => ({ ...o, successTemplate: t.key as SuccessTemplate }))}
                        className={`rounded-xl border px-2 py-2 text-left text-xs ${on ? "border-primary bg-primary/5" : "border-border hover:bg-muted"}`}
                      >
                        <div className="font-semibold">{t.label}</div>
                        <div className="text-[10px] text-muted-foreground">{t.hint}</div>
                      </button>
                    );
                  })}
                </div>
              </Field>

              <div className="h-3" />

              <Field label="Success Screen / Details Template">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {DETAILS_TEMPLATES.map((t) => {
                    const on = (ov.detailsTemplate ?? settings.detailsConfig.template) === t.key;
                    return (
                      <button
                        key={t.key}
                        onClick={() => setOv((o) => ({ ...o, detailsTemplate: t.key as DetailsTemplate }))}
                        className={`rounded-xl border px-2 py-2 text-left text-xs ${on ? "border-primary bg-primary/5" : "border-border hover:bg-muted"}`}
                      >
                        <div className="font-semibold">{t.label}</div>
                        <div className="text-[10px] text-muted-foreground">{t.hint}</div>
                      </button>
                    );
                  })}
                </div>
              </Field>

              <div className="h-3" />

              <div className="grid grid-cols-2 gap-3">
                <Field label="Receipt Theme">
                  <select
                    value={ov.receiptTheme ?? settings.receiptTheme ?? "classic"}
                    onChange={(e) => setOv((o) => ({ ...o, receiptTheme: e.target.value }))}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  >
                    {["classic", "modern", "minimal", "premium", "elegant"].map((k) => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Accent Color">
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={ov.receiptAccent || DETAILS_THEMES[(ov.detailsTemplate ?? settings.detailsConfig.template) as DetailsTemplate].accent}
                      onChange={(e) => setOv((o) => ({ ...o, receiptAccent: e.target.value }))}
                      className="h-10 w-14 cursor-pointer rounded-xl border border-border"
                    />
                    <TextInput
                      value={ov.receiptAccent ?? ""}
                      onChange={(e) => setOv((o) => ({ ...o, receiptAccent: e.target.value }))}
                      placeholder="Default"
                    />
                    {ov.receiptAccent && (
                      <button
                        onClick={() => setOv((o) => ({ ...o, receiptAccent: undefined }))}
                        className="shrink-0 rounded-xl border border-border px-3 text-xs hover:bg-muted"
                      >Reset</button>
                    )}
                  </div>
                </Field>
              </div>

              <div className="h-3" />
              <p className="mb-2 text-xs font-medium text-muted-foreground">Show / hide individual fields</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {DETAILS_SECTIONS.map((sec) => {
                  const on = ov.sections?.[sec.key] ?? settings.detailsConfig.sections[sec.key] ?? true;
                  return (
                    <button
                      key={sec.key}
                      onClick={() => toggleSection(sec.key)}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${on ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground"}`}
                    >
                      {sec.label}
                      <span className={`inline-block h-4 w-8 rounded-full ${on ? "bg-primary" : "bg-muted"} relative`}>
                        <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${on ? "left-4" : "left-0.5"}`} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </Card>

            <div className="sticky bottom-0 bg-gradient-to-t from-muted/40 to-transparent pt-2">
              <PrimaryButton onClick={save} disabled={saving} className="w-full py-3">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save Transaction
              </PrimaryButton>
            </div>
          </div>

          {/* Live preview column */}
          <div className="space-y-3">
            <div className="sticky top-24">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-medium inline-flex items-center gap-1.5">
                  <Eye className="h-4 w-4" /> Live Preview
                </p>
                <button
                  onClick={() => setShowPreview((v) => !v)}
                  className="rounded-lg border border-border px-2.5 py-1 text-xs"
                >
                  {showPreview ? "Hide" : "Show"}
                </button>
              </div>
              {showPreview && previewTxn && (
                <div className="mx-auto max-w-[360px] rounded-[36px] border-[10px] border-foreground/80 overflow-hidden bg-background shadow-lg">
                  <div style={{ height: 700, overflow: "hidden" }}>
                    <div style={{ transform: "scale(0.86)", transformOrigin: "top left", width: "116.3%" }}>
                      <DetailsScreenRenderer
                        txn={previewTxn}
                        settings={previewSettings}
                        previewMode
                        override={{ ...ov, paymentMode: form.paymentMode }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function BankSelect({
  value,
  banks,
  onChange,
  fallbackLabel,
}: {
  value: string;
  banks: BankRow[];
  onChange: (id: string) => void;
  fallbackLabel?: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
    >
      {!value && <option value="">{fallbackLabel || "Select bank"}</option>}
      {banks.map((b) => (
        <option key={b.id} value={b.id}>
          {b.name}
        </option>
      ))}
    </select>
  );
}

function BankLogoField({
  bank,
  busy,
  onFile,
}: {
  bank?: BankRow;
  busy: boolean;
  onFile: (file?: File) => void;
}) {
  return (
    <div className="flex items-center gap-3">
      {bank ? (
        <BankLogo
          bank={{ name: bank.name, short: bank.short, color: bank.color, logoUrl: bank.logoUrl ?? "" }}
          size="lg"
        />
      ) : (
        <span className="h-12 w-12 rounded-2xl border border-dashed border-border grid place-items-center text-[10px] text-muted-foreground">
          None
        </span>
      )}
      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-medium hover:bg-muted">
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
        {bank?.logoUrl ? "Replace Logo" : "Upload Logo"}
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => onFile(e.target.files?.[0])}
        />
      </label>
      {bank?.logoUrl && (
        <span className="hidden text-[10px] text-muted-foreground sm:inline">
          Updates everywhere <X className="inline h-3 w-3" />
        </span>
      )}
    </div>
  );
}
