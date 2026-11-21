import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Save, Undo2, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { applySettingsRecord, useAppSettings, type AppSettings } from "@/lib/app-settings";
import { adminSaveAllSettings } from "@/lib/admin.functions";
import { TRANSACTION_INTERFACE_PRESETS, normalizeTransactionInterface, resolveTransactionInterface, transactionStyleKeyForInterface } from "@/lib/transaction-interface";
import { Card, SectionTitle, Field, TextInput, PrimaryButton } from "./ui";
import type { Transaction } from "@/lib/upi-store";
import { TrxnIntReceipt } from "@/components/upi/TrxnIntReceipt";
import { NaaaviiTransactionView } from "@/components/upi/NaaaviiTransactionView";
import { PhonePeHistory, PhonePeReceiptPreview, PhonePeTransactionView } from "@/components/upi/PhonePeInterface";
import { HistoryScreenRenderer, TrxnIntHistory } from "@/routes/history.index";
import { DetailsScreenRenderer } from "@/routes/history.$txnId";
import { SuccessScreenRenderer } from "@/routes/pay.success.$txnId";
import { renderReceiptImage } from "@/lib/receipt-image";
import { TrxnIntFailedDesigner } from "@/components/admin/TrxnIntFailedDesigner";
import {
  FAILED_ICONS,
  FONT_STACKS,
  PENDING_ICONS,
  PROCESSING_ICONS,
  SUCCESS_ICONS,
  TRXN_INT_PRESETS,
  TRXN_INT_VISIBILITY,
  type TrxnIntPresetKey,
  type TrxnIntStyle,
  type TrxnIntVisibilityKey,
} from "@/lib/trxn-int";

const SAMPLE_TRANSACTION: Transaction = {
  id: "preview-sample-success",
  amount: 500,
  type: "sent",
  status: "success",
  beneficiaryName: "Aman Prajapati",
  upiId: "aman@okaxis",
  paymentMethod: "upi",
  bankId: "upi",
  bankName: "UPI",
  utr: "412345678901",
  txnId: "FP-PREVIEW-0001",
  note: "Sample UPI payment",
  fromBankId: "state-bank-of-india",
  fromBankName: "State Bank of India",
  fromAccountMasked: "XXXX7494",
  createdAt: Date.parse("2026-11-20T11:20:00+05:30"),
};

const SAMPLE_TRANSACTIONS: Transaction[] = [
  SAMPLE_TRANSACTION,
  { ...SAMPLE_TRANSACTION, id: "preview-sample-pending", amount: 1240, beneficiaryName: "Anjali Sarees", upiId: "anjali@upi", status: "pending", utr: "412345678902", txnId: "FP-PREVIEW-0002", createdAt: Date.parse("2026-11-19T16:45:00+05:30") },
  { ...SAMPLE_TRANSACTION, id: "preview-sample-failed", amount: 280, beneficiaryName: "Rahul Sharma", upiId: "rahul@okaxis", status: "failed", utr: "412345678903", txnId: "FP-PREVIEW-0003", createdAt: Date.parse("2026-11-18T09:05:00+05:30") },
];

const PREVIEW_SCREENS = [
  { id: "history", label: "History" },
  { id: "details", label: "Details" },
  { id: "success", label: "Success" },
  { id: "receipt", label: "Receipt" },
] as const;

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <Field label={label}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#ffffff"}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-10 shrink-0 rounded-lg border border-border bg-background"
        />
        <TextInput value={value} onChange={(e) => onChange(e.target.value)} placeholder="#ffffff" />
      </div>
    </Field>
  );
}

function NumField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <Field label={`${label} — ${value}`}>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-primary"
      />
    </Field>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <Field label={label}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

const opt = (arr: readonly string[]) => arr.map((v) => ({ value: v, label: v }));

/**
 * TRXN INT — Transaction Interface Designer.
 * Edits the saved customer-facing transaction interface and its presentation-only presets.
 */
export function TrxnIntDesigner() {
  const saved = useAppSettings();
  const save = useServerFn(adminSaveAllSettings);

  const [draft, setDraft] = useState<AppSettings>(saved);
  const [editing, setEditing] = useState<TrxnIntPresetKey>(saved.trxnInt.active);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<"style" | "visibility" | "text">("style");
  const [previewScreen, setPreviewScreen] = useState<(typeof PREVIEW_SCREENS)[number]["id"]>("details");
  const [category, setCategory] = useState<"success" | "failed">("success");

  const dirty = useMemo(
    () => JSON.stringify(draft.trxnInt) !== JSON.stringify(saved.trxnInt) || draft.transactionInterface !== saved.transactionInterface,
    [draft.trxnInt, draft.transactionInterface, saved.trxnInt, saved.transactionInterface],
  );
  useEffect(() => {
    if (!dirty) setDraft(saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved]);
  useEffect(() => {
    if (!dirty) setEditing(saved.trxnInt.active);
  }, [dirty, saved.trxnInt.active]);

  const cfg = draft.trxnInt;
  const preset = cfg.presets[editing];

  const setCfg = (patch: Partial<typeof cfg>) =>
    setDraft((d) => ({ ...d, trxnInt: { ...d.trxnInt, ...patch } }));

  const setStyle = <K extends keyof TrxnIntStyle>(key: K, value: TrxnIntStyle[K]) =>
    setDraft((d) => ({
      ...d,
      trxnInt: {
        ...d.trxnInt,
        presets: {
          ...d.trxnInt.presets,
          [editing]: {
            ...d.trxnInt.presets[editing],
            style: { ...d.trxnInt.presets[editing].style, [key]: value },
          },
        },
      },
    }));

  const setVis = (key: TrxnIntVisibilityKey, value: boolean) =>
    setDraft((d) => ({
      ...d,
      trxnInt: {
        ...d.trxnInt,
        presets: {
          ...d.trxnInt.presets,
          [editing]: {
            ...d.trxnInt.presets[editing],
            visibility: { ...d.trxnInt.presets[editing].visibility, [key]: value },
          },
        },
      },
    }));

  const doSave = async () => {
    setSaving(true);
    try {
      const result = await save({ data: { core: {}, extras: { trxnInt: draft.trxnInt, transactionInterface: draft.transactionInterface } } });
      if (!result) throw new Error("The settings update was not returned.");
      applySettingsRecord(result);
      toast.success("TRXN INT saved — live on every transaction");
    } catch (error) {
      toast.error(`Could not save: ${error instanceof Error ? error.message : "Please try again."}`);
    } finally {
      setSaving(false);
    }
  };

  const discard = () => {
    setDraft(saved);
    setEditing(saved.trxnInt.active);
  };

  const previewTarget = resolveTransactionInterface(draft.transactionInterface, draft.trxnInt.active);
  const previewSettings = previewTarget.kind === "trxn-int"
    ? { ...draft, trxnInt: { ...draft.trxnInt, active: editing } }
    : draft;
  const previewContent = previewScreen === "history"
    ? !draft.trxnInt.enabled
      ? <HistoryScreenRenderer settings={{ ...draft, uiPreset: "classic" }} txns={SAMPLE_TRANSACTIONS} previewMode />
      : previewTarget.kind === "phone-pe"
        ? <PhonePeHistory settings={draft} txns={SAMPLE_TRANSACTIONS} previewMode />
        : previewTarget.kind === "naaavii"
          ? <HistoryScreenRenderer settings={{ ...draft, uiPreset: previewTarget.purePhoneStyle ? "pure-phone-style" : "naaavii" }} txns={SAMPLE_TRANSACTIONS} previewMode />
          : <TrxnIntHistory settings={draft} txns={SAMPLE_TRANSACTIONS} presetKey={editing} previewMode />
    : previewScreen === "success"
      ? <SuccessScreenRenderer txn={SAMPLE_TRANSACTION} settings={previewSettings} previewMode />
      : previewScreen === "receipt"
        ? <ReceiptImagePreview txn={SAMPLE_TRANSACTION} settings={previewSettings} />
        : !draft.trxnInt.enabled
          ? <DetailsScreenRenderer txn={SAMPLE_TRANSACTION} settings={draft} previewMode />
          : previewTarget.kind === "phone-pe"
            ? <PhonePeTransactionView txn={SAMPLE_TRANSACTION} settings={draft} mode="details" previewMode />
            : previewTarget.kind === "naaavii"
              ? <NaaaviiTransactionView txn={SAMPLE_TRANSACTION} mode="details" purePhoneStyle={previewTarget.purePhoneStyle} previewMode />
              : <TrxnIntReceipt txn={SAMPLE_TRANSACTION} settings={draft} presetKey={editing} previewMode />;
  const st = preset.style;

  const categoryTabs = (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label="Transaction interface categories">
      <Button type="button" className="h-auto min-h-9 max-w-full whitespace-normal text-center" role="tab" aria-selected={category === "success"} variant={category === "success" ? "default" : "outline"} onClick={() => setCategory("success")}>Successful Transaction Interfaces</Button>
      <Button type="button" className="h-auto min-h-9 max-w-full whitespace-normal text-center" role="tab" aria-selected={category === "failed"} variant={category === "failed" ? "default" : "outline"} onClick={() => setCategory("failed")}>Failed Transaction Interfaces</Button>
    </div>
  );

  return (
    <div className="space-y-4">
      {categoryTabs}
      <div className={category === "success" ? "space-y-4" : "hidden"}>
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionTitle
            title="TRXN INT — Transaction Interface Designer"
            subtitle="Controls History, transaction details and receipt presentation. Payment and saved records are untouched."
          />
          <div className="flex items-center gap-2">
            {dirty && (
              <button
                onClick={discard}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-sm"
              >
                <Undo2 className="h-4 w-4" /> Discard
              </button>
            )}
            <PrimaryButton onClick={doSave} disabled={saving || !dirty}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
            </PrimaryButton>
          </div>
        </div>

        <label className="mb-4 flex items-center justify-between rounded-xl border border-border px-3 py-2 text-sm">
          <span className="font-medium">Use the selected transaction interface on History and details</span>
          <input
            type="checkbox"
            checked={cfg.enabled}
            onChange={(e) => setCfg({ enabled: e.target.checked })}
            className="h-4 w-4 accent-primary"
          />
        </label>

        <div className="mb-4">
          <SelectField
            label="Customer-facing transaction interface"
            value={draft.transactionInterface}
            options={TRANSACTION_INTERFACE_PRESETS.map((item) => ({ value: item.key, label: item.label }))}
            onChange={(value) => {
              const selection = normalizeTransactionInterface(value);
              const selectedStyle = transactionStyleKeyForInterface(selection, draft.trxnInt.active);
              setDraft((current) => ({
                ...current,
                transactionInterface: selection,
                trxnInt: selectedStyle ? { ...current.trxnInt, active: selectedStyle } : current.trxnInt,
              }));
              if (selectedStyle) setEditing(selectedStyle);
            }}
          />
          <p className="mt-1 text-xs text-muted-foreground">This selection is saved separately from Appearance &amp; Theme.</p>
        </div>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {TRXN_INT_PRESETS.map((p) => {
            const active = cfg.active === p.key;
            return (
              <button
                key={p.key}
                disabled={!p.ready}
                onClick={() => {
                  setCfg({ active: p.key });
                  setEditing(p.key);
                }}
                className={`rounded-2xl border p-3 text-left transition-colors disabled:opacity-40 ${
                  active ? "border-primary bg-primary/5" : "border-border hover:bg-muted"
                }`}
              >
                <div className="flex items-center justify-between text-sm font-bold">
                  {p.label}
                  {active && <Check className="h-4 w-4 text-primary" />}
                </div>
                <div className="text-[11px] text-muted-foreground">{p.hint}</div>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">
          Active preset: <b>{cfg.active.toUpperCase()}</b> — every transaction opened from History uses it.
        </p>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <Card>
          <div className="mb-3 flex items-center justify-between gap-2">
            <SelectField
              label="Customizing preset"
              value={editing}
              options={TRXN_INT_PRESETS.filter((p) => p.ready).map((p) => ({ value: p.key, label: p.label }))}
              onChange={(v) => setEditing(v as TrxnIntPresetKey)}
            />
          </div>
          <div className="mb-4 flex gap-2">
            {(["style", "visibility", "text"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`rounded-full px-3 py-1.5 text-sm font-medium capitalize ${
                  tab === t ? "bg-primary text-primary-foreground" : "bg-muted text-foreground/70"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {tab === "style" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <ColorField label="Background color" value={st.bg} onChange={(v) => setStyle("bg", v)} />
              <ColorField label="Header color" value={st.headerBg} onChange={(v) => setStyle("headerBg", v)} />
              <ColorField label="Card color" value={st.cardBg} onChange={(v) => setStyle("cardBg", v)} />
              <ColorField label="Text color" value={st.textColor} onChange={(v) => setStyle("textColor", v)} />
              <ColorField label="Muted text color" value={st.mutedColor} onChange={(v) => setStyle("mutedColor", v)} />
              <ColorField label="Accent color" value={st.accent} onChange={(v) => setStyle("accent", v)} />

              <SelectField
                label="Amount font"
                value={st.amountFont}
                options={FONT_STACKS.map((f) => ({ value: f.key, label: f.label }))}
                onChange={(v) => setStyle("amountFont", v)}
              />
              <SelectField
                label="Title font"
                value={st.titleFont}
                options={FONT_STACKS.map((f) => ({ value: f.key, label: f.label }))}
                onChange={(v) => setStyle("titleFont", v)}
              />
              <NumField label="Amount size" min={18} max={64} value={st.amountSize} onChange={(v) => setStyle("amountSize", v)} />
              <NumField label="Title size" min={12} max={26} value={st.titleSize} onChange={(v) => setStyle("titleSize", v)} />
              <NumField label="Body font size" min={10} max={20} value={st.bodySize} onChange={(v) => setStyle("bodySize", v)} />
              <NumField label="Border radius" min={0} max={40} value={st.radius} onChange={(v) => setStyle("radius", v)} />
              <SelectField
                label="Shadows"
                value={st.shadow}
                options={opt(["none", "sm", "md", "lg"])}
                onChange={(v) => setStyle("shadow", v as TrxnIntStyle["shadow"])}
              />
              <SelectField
                label="Icon style"
                value={st.iconStyle}
                options={opt(["solid", "soft", "outline"])}
                onChange={(v) => setStyle("iconStyle", v as TrxnIntStyle["iconStyle"])}
              />
              <SelectField label="Success icon" value={st.successIcon} options={opt(SUCCESS_ICONS)} onChange={(v) => setStyle("successIcon", v)} />
              <SelectField label="Failed icon" value={st.failedIcon} options={opt(FAILED_ICONS)} onChange={(v) => setStyle("failedIcon", v)} />
              <SelectField label="Pending icon" value={st.pendingIcon} options={opt(PENDING_ICONS)} onChange={(v) => setStyle("pendingIcon", v)} />
              <SelectField label="Processing icon" value={st.processingIcon} options={opt(PROCESSING_ICONS)} onChange={(v) => setStyle("processingIcon", v)} />
              <NumField label="Logo size" min={24} max={72} value={st.logoSize} onChange={(v) => setStyle("logoSize", v)} />
              <SelectField
                label="Logo position"
                value={st.logoPosition}
                options={opt(["left", "right", "top"])}
                onChange={(v) => setStyle("logoPosition", v as TrxnIntStyle["logoPosition"])}
              />
              <SelectField
                label="Receiver alignment"
                value={st.receiverAlign}
                options={opt(["left", "center", "right"])}
                onChange={(v) => setStyle("receiverAlign", v as TrxnIntStyle["receiverAlign"])}
              />
              <SelectField
                label="Sender alignment"
                value={st.senderAlign}
                options={opt(["left", "center", "right"])}
                onChange={(v) => setStyle("senderAlign", v as TrxnIntStyle["senderAlign"])}
              />
              <SelectField
                label="Button style"
                value={st.buttonStyle}
                options={opt(["solid", "outline", "pill"])}
                onChange={(v) => setStyle("buttonStyle", v as TrxnIntStyle["buttonStyle"])}
              />
              <ColorField label="Button color" value={st.buttonColor} onChange={(v) => setStyle("buttonColor", v)} />
              <ColorField label="Button text color" value={st.buttonTextColor} onChange={(v) => setStyle("buttonTextColor", v)} />
              <SelectField
                label="Copy button style"
                value={st.copyStyle}
                options={opt(["icon", "chip", "text"])}
                onChange={(v) => setStyle("copyStyle", v as TrxnIntStyle["copyStyle"])}
              />
              <NumField label="Spacing" min={4} max={32} value={st.spacing} onChange={(v) => setStyle("spacing", v)} />
              <NumField label="Padding" min={4} max={32} value={st.padding} onChange={(v) => setStyle("padding", v)} />
              <NumField label="Page margin" min={0} max={32} value={st.margin} onChange={(v) => setStyle("margin", v)} />
              <label className="flex items-center justify-between rounded-xl border border-border px-3 py-2 text-sm sm:col-span-2">
                <span>More Details expanded by default</span>
                <input
                  type="checkbox"
                  checked={st.moreDetailsDefaultOpen}
                  onChange={(e) => setStyle("moreDetailsDefaultOpen", e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
              </label>
            </div>
          )}

          {tab === "visibility" && (
            <div className="grid gap-2 sm:grid-cols-2">
              {TRXN_INT_VISIBILITY.map((v) => (
                <label
                  key={v.key}
                  className="flex items-center justify-between rounded-xl border border-border px-3 py-2 text-sm"
                >
                  <span>{v.label}</span>
                  <input
                    type="checkbox"
                    checked={preset.visibility[v.key] !== false}
                    onChange={(e) => setVis(v.key, e.target.checked)}
                    className="h-4 w-4 accent-primary"
                  />
                </label>
              ))}
            </div>
          )}

          {tab === "text" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Powered By text">
                <TextInput value={st.poweredByText} onChange={(e) => setStyle("poweredByText", e.target.value)} />
              </Field>
              <Field label="Footer text">
                <TextInput value={st.footerText} onChange={(e) => setStyle("footerText", e.target.value)} />
              </Field>
              <p className="text-[11px] text-muted-foreground sm:col-span-2">
                Promotion banner slides and timing are managed in Appearance → Interface Designer → Banner. Use the
                Visibility tab here to show or hide the banner per preset.
              </p>
            </div>
          )}
        </Card>

        <div>
          <div className="sticky top-24">
            <div className="mb-2 text-xs font-semibold text-muted-foreground">Sample data preview — {previewScreen}</div>
            <div className="mb-2 text-xs text-muted-foreground">Sample transactions only. Saved transactions are not read or changed.</div>
            <div className="no-scrollbar mb-2 flex gap-1 overflow-x-auto" role="tablist" aria-label="Sample transaction previews">
              {PREVIEW_SCREENS.map((screen) => <Button key={screen.id} type="button" size="sm" variant={previewScreen === screen.id ? "default" : "outline"} role="tab" aria-selected={previewScreen === screen.id} onClick={() => setPreviewScreen(screen.id)} className="shrink-0">{screen.label}</Button>)}
            </div>
            <div className="mx-auto w-full max-w-[360px] overflow-hidden rounded-[2rem] border-[10px] border-foreground/85 bg-background shadow-xl">
              <div className="max-h-[70vh] overflow-y-auto" onClickCapture={(event) => {
                if ((event.target as HTMLElement).closest("a")) event.preventDefault();
              }}>
                {previewContent}
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>
      <div className={category === "failed" ? "" : "hidden"}>
        <TrxnIntFailedDesigner />
      </div>
    </div>
  );
}

function ReceiptImagePreview({ txn, settings }: { txn: Transaction; settings: AppSettings }) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    setImageUrl(null);
    setFailed(false);
    void renderReceiptImage(txn, settings).then((blob) => {
      if (!active) return;
      objectUrl = URL.createObjectURL(blob);
      setImageUrl(objectUrl);
    }).catch(() => {
      if (active) setFailed(true);
    });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [settings, txn]);

  if (failed) return <p className="p-6 text-center text-sm text-destructive">Receipt preview could not be generated.</p>;
  if (!imageUrl) return <div className="grid min-h-60 place-items-center text-sm text-muted-foreground">Preparing sample receipt…</div>;
  return <div className="flex justify-center bg-muted/50 p-3"><img src={imageUrl} alt="Sample simulated receipt preview" className="h-auto max-h-[600px] max-w-full object-contain" /></div>;
}
