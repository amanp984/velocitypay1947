import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Save, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { applySettingsRecord, useAppSettings, type AppSettings } from "@/lib/app-settings";
import { adminSaveAllSettings } from "@/lib/admin.functions";
import { splitForSave } from "./AppearanceManager";
import { Card, SectionTitle, Field, TextInput, PrimaryButton } from "./ui";
import { ColorField, NumField, SelectField, ToggleRow, PhoneFrame, opts } from "./designer-ui";
import { ReceiptIntScreen } from "@/components/upi/ReceiptIntScreen";
import { useTransactions, type Transaction } from "@/lib/upi-store";
import {
  FONT_STACKS,
  RECEIPT_PRESETS,
  RECEIPT_VISIBILITY,
  type ReceiptLabels,
  type ReceiptPresetKey,
  type ReceiptStyle,
  type ReceiptVisibilityKey,
} from "@/lib/receipt-int";

const SAMPLE: Transaction = {
  id: "sample",
  amount: 12499,
  type: "sent",
  status: "success",
  beneficiaryName: "Anjali Sarees",
  accountNumber: "912010056781051",
  upiId: "anjali.sarees@upi",
  bankId: "hdfc-bank",
  bankName: "HDFC Bank",
  utr: "420505363234",
  txnId: "FP93776885777D435AB63134",
  note: "Saree purchase",
  fromBankId: "federal-bank",
  fromBankName: "Federal Bank",
  fromAccountMasked: "XXXX7494",
  createdAt: Date.now(),
};

const LABEL_FIELDS: { key: keyof ReceiptLabels; label: string }[] = [
  { key: "statusTitle", label: "Status title" },
  { key: "subtitle", label: "Subtitle" },
  { key: "paidToLabel", label: "Paid-to label" },
  { key: "fromLabel", label: "From label" },
  { key: "txnIdLabel", label: "Transaction ID label" },
  { key: "utrLabel", label: "UPI reference label" },
  { key: "dateLabel", label: "Date label" },
  { key: "modeLabel", label: "Mode label" },
  { key: "modeValue", label: "Mode value" },
  { key: "shareLabel", label: "Share button text" },
  { key: "receiptLabel", label: "Receipt button text" },
  { key: "detailsLabel", label: "View details text" },
  { key: "doneLabel", label: "Done button text" },
  { key: "footerText", label: "Footer text" },
];

/** RECEIPT — post-payment success receipt designer with live preview. */
export function ReceiptDesigner() {
  const saved = useAppSettings();
  const save = useServerFn(adminSaveAllSettings);
  const txns = useTransactions();

  const [draft, setDraft] = useState<AppSettings>(saved);
  const [editing, setEditing] = useState<ReceiptPresetKey>(saved.receiptInt.active);
  const [tab, setTab] = useState<"style" | "visibility" | "text">("style");
  const [saving, setSaving] = useState(false);

  const dirty = useMemo(
    () => JSON.stringify(draft.receiptInt) !== JSON.stringify(saved.receiptInt),
    [draft.receiptInt, saved.receiptInt],
  );
  useEffect(() => {
    if (!dirty) setDraft(saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved]);

  const cfg = draft.receiptInt;
  const preset = cfg.presets[editing];
  const st = preset.style;

  const setCfg = (patch: Partial<typeof cfg>) =>
    setDraft((d) => ({ ...d, receiptInt: { ...d.receiptInt, ...patch } }));
  const patchPreset = (patch: Partial<typeof preset>) =>
    setDraft((d) => ({
      ...d,
      receiptInt: {
        ...d.receiptInt,
        presets: { ...d.receiptInt.presets, [editing]: { ...d.receiptInt.presets[editing], ...patch } },
      },
    }));
  const setStyle = <K extends keyof ReceiptStyle>(key: K, value: ReceiptStyle[K]) =>
    patchPreset({ style: { ...preset.style, [key]: value } });
  const setVis = (key: ReceiptVisibilityKey, value: boolean) =>
    patchPreset({ visibility: { ...preset.visibility, [key]: value } });
  const setLabel = (key: keyof ReceiptLabels, value: string) =>
    patchPreset({ labels: { ...preset.labels, [key]: value } });

  const doSave = async () => {
    setSaving(true);
    try {
      const result = await save({ data: splitForSave(draft, saved) });
      if (!result) throw new Error("The settings update was not returned.");
      applySettingsRecord(result);
      toast.success("Receipt interface saved — live after every payment");
    } catch {
      toast.error("Could not save");
    } finally {
      setSaving(false);
    }
  };

  const previewSettings: AppSettings = { ...draft, receiptInt: { ...cfg, active: editing } };

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionTitle
            title="RECEIPT — Payment Receipt Designer"
            subtitle="Controls the screen shown after a successful payment. No payment, UTR or transaction logic is affected."
          />
          <div className="flex items-center gap-2">
            {dirty && (
              <button
                onClick={() => setDraft(saved)}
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

        <ToggleRow
          label="Use RECEIPT interfaces for the payment success screen"
          checked={cfg.enabled}
          onChange={(v) => setCfg({ enabled: v })}
        />

        <div className="mt-4 grid gap-2 sm:grid-cols-4">
          {RECEIPT_PRESETS.map((p) => {
            const isActive = cfg.active === p.key;
            const isEditing = editing === p.key;
            return (
              <button
                key={p.key}
                onClick={() => {
                  setEditing(p.key);
                  setCfg({ active: p.key });
                }}
                className={`rounded-xl border p-3 text-left ${isEditing ? "border-primary bg-primary/5" : "border-border"}`}
              >
                <p className="text-sm font-semibold">{p.label}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{p.hint}</p>
                {isActive && <p className="mt-1 text-[10px] font-semibold text-primary">LIVE</p>}
              </button>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4">
          <div className="flex gap-2">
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
            <>
              <Card>
                <p className="mb-3 text-sm font-medium">Colours</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <ColorField label="Page background" value={st.bg} onChange={(v) => setStyle("bg", v)} />
                  <ColorField label="Hero background" value={st.heroBg} onChange={(v) => setStyle("heroBg", v)} />
                  <ColorField label="Hero text" value={st.heroText} onChange={(v) => setStyle("heroText", v)} />
                  <ColorField label="Card background" value={st.cardBg} onChange={(v) => setStyle("cardBg", v)} />
                  <ColorField label="Text" value={st.textColor} onChange={(v) => setStyle("textColor", v)} />
                  <ColorField label="Muted text" value={st.mutedColor} onChange={(v) => setStyle("mutedColor", v)} />
                  <ColorField label="Accent" value={st.accent} onChange={(v) => setStyle("accent", v)} />
                  <ColorField label="Icon background" value={st.iconBg} onChange={(v) => setStyle("iconBg", v)} />
                  <ColorField label="Icon colour" value={st.iconColor} onChange={(v) => setStyle("iconColor", v)} />
                  <ColorField label="Button colour" value={st.buttonColor} onChange={(v) => setStyle("buttonColor", v)} />
                  <ColorField label="Button text" value={st.buttonTextColor} onChange={(v) => setStyle("buttonTextColor", v)} />
                </div>
              </Card>

              <Card>
                <p className="mb-3 text-sm font-medium">Typography, size & spacing</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <SelectField
                    label="Title font"
                    value={st.titleFont}
                    options={FONT_STACKS.map((f) => ({ value: f.key, label: f.label }))}
                    onChange={(v) => setStyle("titleFont", v)}
                  />
                  <SelectField
                    label="Body font"
                    value={st.bodyFont}
                    options={FONT_STACKS.map((f) => ({ value: f.key, label: f.label }))}
                    onChange={(v) => setStyle("bodyFont", v)}
                  />
                  <NumField label="Title size" value={st.titleSize} min={14} max={34} onChange={(v) => setStyle("titleSize", v)} />
                  <NumField label="Amount size" value={st.amountSize} min={20} max={60} onChange={(v) => setStyle("amountSize", v)} />
                  <NumField label="Body size" value={st.bodySize} min={10} max={20} onChange={(v) => setStyle("bodySize", v)} />
                  <NumField label="Icon size" value={st.iconSize} min={40} max={140} onChange={(v) => setStyle("iconSize", v)} />
                  <NumField label="Corner radius" value={st.radius} min={0} max={36} onChange={(v) => setStyle("radius", v)} />
                  <NumField label="Card padding" value={st.padding} min={8} max={34} onChange={(v) => setStyle("padding", v)} />
                  <NumField label="Section spacing" value={st.spacing} min={6} max={40} onChange={(v) => setStyle("spacing", v)} />
                </div>
              </Card>

              <Card>
                <p className="mb-3 text-sm font-medium">Layout & effects</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <SelectField
                    label="Alignment"
                    value={st.align}
                    options={opts(["left", "center"])}
                    onChange={(v) => setStyle("align", v as ReceiptStyle["align"])}
                  />
                  <SelectField
                    label="Icon shape"
                    value={st.iconShape}
                    options={opts(["circle", "rounded", "square"])}
                    onChange={(v) => setStyle("iconShape", v as ReceiptStyle["iconShape"])}
                  />
                  <SelectField
                    label="Button style"
                    value={st.buttonStyle}
                    options={opts(["solid", "outline", "soft", "pill"])}
                    onChange={(v) => setStyle("buttonStyle", v as ReceiptStyle["buttonStyle"])}
                  />
                  <SelectField
                    label="Shadow"
                    value={st.shadow}
                    options={opts(["none", "sm", "md", "lg"])}
                    onChange={(v) => setStyle("shadow", v as ReceiptStyle["shadow"])}
                  />
                  <SelectField
                    label="Entry animation"
                    value={st.animation}
                    options={opts(["none", "fade", "slide", "pop"])}
                    onChange={(v) => setStyle("animation", v as ReceiptStyle["animation"])}
                  />
                </div>
              </Card>
            </>
          )}

          {tab === "visibility" && (
            <Card>
              <p className="mb-3 text-sm font-medium">Show / hide sections</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {RECEIPT_VISIBILITY.map((v) => (
                  <ToggleRow
                    key={v.key}
                    label={v.label}
                    checked={preset.visibility[v.key]}
                    onChange={(val) => setVis(v.key, val)}
                  />
                ))}
              </div>
            </Card>
          )}

          {tab === "text" && (
            <Card>
              <p className="mb-3 text-sm font-medium">Labels</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {LABEL_FIELDS.map((f) => (
                  <Field key={f.key} label={f.label}>
                    <TextInput value={preset.labels[f.key]} onChange={(e) => setLabel(f.key, e.target.value)} />
                  </Field>
                ))}
              </div>
            </Card>
          )}
        </div>

        <PhoneFrame title="Live preview">
          <ReceiptIntScreen txn={txns[0] ?? SAMPLE} settings={previewSettings} previewMode />
        </PhoneFrame>
      </div>
    </div>
  );
}
