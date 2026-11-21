import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TrxnIntFailure } from "@/components/upi/TrxnIntFailure";
import { applySettingsRecord, useAppSettings, type AppSettings } from "@/lib/app-settings";
import { adminSaveAllSettings } from "@/lib/admin.functions";
import { renderReceiptImage } from "@/lib/receipt-image";
import { SuccessScreenRenderer } from "@/routes/pay.success.$txnId";
import {
  DEFAULT_TRXN_INT,
  FAILED_TRXN_INT_PRESETS,
  FAILED_TRXN_INT_VISIBILITY,
  FAILED_ICONS,
  FONT_STACKS,
  type FailedElementKey,
  type FailedPresetKey,
  type FailedTrxnIntPreset,
  type FailedVisibilityKey,
  type TrxnIntStyle,
} from "@/lib/trxn-int";
import type { Transaction } from "@/lib/upi-store";
import { Card, Field, PrimaryButton, SectionTitle } from "./ui";

type PreviewScreen = "details" | "result" | "receipt";
type PreviewStatus = "failed" | "incomplete";

const SAMPLE_FAILED: Transaction = {
  id: "trxn-int-preview-failed",
  amount: 500,
  type: "sent",
  status: "failed",
  beneficiaryName: "Aman Prajapati",
  upiId: "aman@okaxis",
  paymentMethod: "upi",
  bankId: "upi",
  bankName: "UPI",
  utr: "412345678903",
  txnId: "FP-PREVIEW-FAILED-01",
  note: "Sample only: recipient bank did not respond.",
  fromBankId: "state-bank-of-india",
  fromBankName: "State Bank of India",
  fromAccountMasked: "XXXX7494",
  createdAt: Date.parse("2026-11-20T11:20:00+05:30"),
};

const SAMPLE_INCOMPLETE: Transaction = {
  ...SAMPLE_FAILED,
  id: "trxn-int-preview-incomplete",
  status: "incomplete",
  txnId: "FP-PREVIEW-INCOMPLETE-01",
  utr: "",
  note: "",
};

const ELEMENTS: { key: FailedElementKey; label: string }[] = [
  { key: "status", label: "Status" },
  { key: "amount", label: "Amount" },
  { key: "recipient", label: "Recipient" },
  { key: "sender", label: "Sender" },
  { key: "reference", label: "Reference" },
  { key: "actions", label: "Actions" },
  { key: "details", label: "More details" },
];

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const color = /^#[0-9a-fA-F]{6}$/.test(value) ? value : "#ffffff";
  return (
    <Field label={label}>
      <div className="flex items-center gap-2">
        <input type="color" value={color} onChange={(event) => onChange(event.target.value)} className="h-9 w-10 shrink-0 rounded-md border border-border bg-background" />
        <input type="text" value={value} onChange={(event) => onChange(event.target.value)} className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm" />
      </div>
    </Field>
  );
}

function RangeField({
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
  onChange: (value: number) => void;
}) {
  return (
    <Field label={`${label} · ${value}`}>
      <input type="range" min={min} max={max} value={value} onChange={(event) => onChange(Number(event.target.value))} className="w-full accent-primary" />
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
  onChange: (value: string) => void;
}) {
  return (
    <Field label={label}>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </Field>
  );
}

export function TrxnIntFailedDesigner() {
  const saved = useAppSettings();
  const save = useServerFn(adminSaveAllSettings);
  const [draft, setDraft] = useState<AppSettings>(saved);
  const [editing, setEditing] = useState<FailedPresetKey>(saved.trxnInt.activeFailed);
  const [screen, setScreen] = useState<PreviewScreen>("details");
  const [previewStatus, setPreviewStatus] = useState<PreviewStatus>("failed");
  const [selectedElement, setSelectedElement] = useState<FailedElementKey>("status");
  const [saving, setSaving] = useState(false);

  const dirty = useMemo(() =>
    draft.trxnInt.activeFailed !== saved.trxnInt.activeFailed
      || JSON.stringify(draft.trxnInt.failedPresets) !== JSON.stringify(saved.trxnInt.failedPresets),
  [draft.trxnInt.activeFailed, draft.trxnInt.failedPresets, saved.trxnInt.activeFailed, saved.trxnInt.failedPresets]);

  useEffect(() => {
    if (dirty) return;
    setDraft(saved);
    setEditing(saved.trxnInt.activeFailed);
  }, [dirty, saved]);

  const preset = draft.trxnInt.failedPresets[editing];
  const style = preset.style;

  const updatePreset = (update: (current: FailedTrxnIntPreset) => FailedTrxnIntPreset) => {
    setDraft((current) => ({
      ...current,
      trxnInt: {
        ...current.trxnInt,
        failedPresets: {
          ...current.trxnInt.failedPresets,
          [editing]: update(current.trxnInt.failedPresets[editing]),
        },
      },
    }));
  };

  const setStyle = <K extends keyof TrxnIntStyle>(key: K, value: TrxnIntStyle[K]) => {
    updatePreset((current) => ({ ...current, style: { ...current.style, [key]: value } }));
  };

  const setVisibility = (key: FailedVisibilityKey, value: boolean) => {
    if (key === "status" || key === "amount") return;
    updatePreset((current) => ({ ...current, visibility: { ...current.visibility, [key]: value } }));
  };

  const setPosition = (element: FailedElementKey, position: { x: number; y: number }) => {
    updatePreset((current) => ({
      ...current,
      positions: { ...current.positions, [element]: position },
    }));
  };

  const choosePreset = (key: FailedPresetKey) => {
    setEditing(key);
    setDraft((current) => ({ ...current, trxnInt: { ...current.trxnInt, activeFailed: key } }));
  };

  const resetPreset = () => {
    updatePreset(() => DEFAULT_TRXN_INT.failedPresets[editing]);
    toast.success(`${FAILED_TRXN_INT_PRESETS.find((item) => item.key === editing)?.label ?? "Preset"} reset in this draft`);
  };

  const discard = () => {
    setDraft(saved);
    setEditing(saved.trxnInt.activeFailed);
  };

  const saveChanges = async () => {
    setSaving(true);
    try {
      const result = await save({ data: { core: {}, extras: { trxnInt: draft.trxnInt } } });
      if (!result) throw new Error("The settings update was not returned.");
      applySettingsRecord(result);
      toast.success("Failed transaction layouts saved");
    } catch (error) {
      toast.error(`Could not save: ${error instanceof Error ? error.message : "Please try again."}`);
    } finally {
      setSaving(false);
    }
  };

  const previewTxn = previewStatus === "failed" ? SAMPLE_FAILED : SAMPLE_INCOMPLETE;
  const previewSettings: AppSettings = {
    ...draft,
    transactionInterface: "trxn-int",
    trxnInt: { ...draft.trxnInt, enabled: true, activeFailed: editing },
  };

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionTitle title="Failed Transaction Interfaces" subtitle="Six independent layouts for failed and incomplete demo transactions. Saved records and payment outcomes are not changed." />
          <div className="flex flex-wrap gap-2">
            {dirty && <Button type="button" variant="outline" onClick={discard}>Discard Changes</Button>}
            <Button type="button" variant="outline" onClick={resetPreset}><RotateCcw className="h-4 w-4" /> Reset to Default</Button>
            <PrimaryButton onClick={() => void saveChanges()} disabled={saving || !dirty}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save Changes
            </PrimaryButton>
          </div>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {FAILED_TRXN_INT_PRESETS.map((item) => (
            <Button
              key={item.key}
              type="button"
              variant={editing === item.key ? "default" : "outline"}
              onClick={() => choosePreset(item.key)}
              className="h-auto min-h-16 justify-start whitespace-normal px-3 py-2 text-left"
              aria-pressed={editing === item.key}
            >
              {item.label}
            </Button>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Card>
          <SectionTitle title={FAILED_TRXN_INT_PRESETS.find((item) => item.key === editing)?.label ?? "Failed preset"} subtitle="Changes remain a draft until saved." />
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <ColorField label="Background" value={style.bg} onChange={(value) => setStyle("bg", value)} />
            <ColorField label="Header background" value={style.headerBg} onChange={(value) => setStyle("headerBg", value)} />
            <ColorField label="Card background" value={style.cardBg} onChange={(value) => setStyle("cardBg", value)} />
            <ColorField label="Accent color" value={style.accent} onChange={(value) => setStyle("accent", value)} />
            <ColorField label="Text color" value={style.textColor} onChange={(value) => setStyle("textColor", value)} />
            <ColorField label="Muted text" value={style.mutedColor} onChange={(value) => setStyle("mutedColor", value)} />
            <SelectField label="Title font" value={style.titleFont} options={FONT_STACKS.map((font) => ({ value: font.key, label: font.label }))} onChange={(value) => setStyle("titleFont", value)} />
            <SelectField label="Amount font" value={style.amountFont} options={FONT_STACKS.map((font) => ({ value: font.key, label: font.label }))} onChange={(value) => setStyle("amountFont", value)} />
            <SelectField label="Failed icon" value={style.failedIcon} options={FAILED_ICONS.map((value) => ({ value, label: value }))} onChange={(value) => setStyle("failedIcon", value)} />
            <SelectField label="Icon style" value={style.iconStyle} options={["solid", "soft", "outline"].map((value) => ({ value, label: value }))} onChange={(value) => setStyle("iconStyle", value as TrxnIntStyle["iconStyle"])} />
            <RangeField label="Title size" min={12} max={30} value={style.titleSize} onChange={(value) => setStyle("titleSize", value)} />
            <RangeField label="Body size" min={10} max={20} value={style.bodySize} onChange={(value) => setStyle("bodySize", value)} />
            <RangeField label="Amount size" min={20} max={56} value={style.amountSize} onChange={(value) => setStyle("amountSize", value)} />
            <RangeField label="Spacing" min={4} max={32} value={style.spacing} onChange={(value) => setStyle("spacing", value)} />
            <RangeField label="Padding" min={6} max={32} value={style.padding} onChange={(value) => setStyle("padding", value)} />
            <RangeField label="Corner radius" min={0} max={32} value={style.radius} onChange={(value) => setStyle("radius", value)} />
          </div>

          <div className="mt-6 border-t border-border pt-4">
            <h3 className="mb-3 text-sm font-semibold">Element positioning</h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <SelectField label="Selected element" value={selectedElement} options={ELEMENTS.map((item) => ({ value: item.key, label: item.label }))} onChange={(value) => setSelectedElement(value as FailedElementKey)} />
              <RangeField label="Horizontal offset" min={-96} max={96} value={preset.positions[selectedElement].x} onChange={(value) => setPosition(selectedElement, { ...preset.positions[selectedElement], x: value })} />
              <RangeField label="Vertical offset" min={-96} max={96} value={preset.positions[selectedElement].y} onChange={(value) => setPosition(selectedElement, { ...preset.positions[selectedElement], y: value })} />
            </div>
          </div>

          <div className="mt-6 border-t border-border pt-4">
            <h3 className="mb-3 text-sm font-semibold">Visible components</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {FAILED_TRXN_INT_VISIBILITY.map((item) => {
                const required = item.key === "status" || item.key === "amount";
                return (
                  <label key={item.key} className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2 text-sm">
                    <span>{item.label}{required ? " · required" : ""}</span>
                    <input
                      type="checkbox"
                      checked={required || preset.visibility[item.key] !== false}
                      disabled={required}
                      onChange={(event) => setVisibility(item.key, event.target.checked)}
                      className="h-4 w-4 accent-primary"
                    />
                  </label>
                );
              })}
            </div>
          </div>
        </Card>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="mb-2 flex flex-wrap gap-2">
            <Button type="button" size="sm" variant={previewStatus === "failed" ? "default" : "outline"} onClick={() => setPreviewStatus("failed")}>Failed sample</Button>
            <Button type="button" size="sm" variant={previewStatus === "incomplete" ? "default" : "outline"} onClick={() => setPreviewStatus("incomplete")}>Incomplete sample</Button>
          </div>
          <div className="mb-2 flex gap-2" role="tablist" aria-label="Failed transaction preview screens">
            {(["details", "result", "receipt"] as const).map((item) => (
              <Button key={item} type="button" size="sm" variant={screen === item ? "default" : "outline"} role="tab" aria-selected={screen === item} onClick={() => setScreen(item)} className="capitalize">{item === "result" ? "Payment result" : item}</Button>
            ))}
          </div>
          <div className="mx-auto max-w-[360px] overflow-hidden rounded-[2rem] border-[10px] border-foreground/85 bg-background shadow-xl">
            <div className="max-h-[72vh] overflow-y-auto">
              {screen === "details" ? (
                <TrxnIntFailure
                  txn={previewTxn}
                  settings={previewSettings}
                  presetKey={editing}
                  previewMode
                  editable
                  selectedElement={selectedElement}
                  onPositionChange={setPosition}
                  onSelectElement={setSelectedElement}
                />
              ) : screen === "result" ? (
                <SuccessScreenRenderer txn={previewTxn} settings={previewSettings} previewMode />
              ) : (
                <FailedReceiptPreview txn={previewTxn} settings={previewSettings} />
              )}
            </div>
          </div>
          <p className="mt-2 text-center text-xs text-muted-foreground">Sample transactions only · not bank-confirmed</p>
        </div>
      </div>
    </div>
  );
}

function FailedReceiptPreview({ txn, settings }: { txn: Transaction; settings: AppSettings }) {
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
  return <div className="flex justify-center bg-muted/50 p-3"><img src={imageUrl} alt="Sample simulated failure receipt" className="h-auto max-h-[600px] max-w-full object-contain" /></div>;
}