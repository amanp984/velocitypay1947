import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Save, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { useAppSettings, type AppSettings } from "@/lib/app-settings";
import { adminSaveAllSettings } from "@/lib/admin.functions";
import { splitForSave } from "./AppearanceManager";
import { Card, SectionTitle, Field, TextInput, PrimaryButton } from "./ui";
import { ColorField, NumField, SelectField, ToggleRow, PhoneFrame, opts } from "./designer-ui";
import { BnhScreen } from "@/components/upi/BnhScreen";
import { usePrimaryAccount, useTransactions, type MyAccount, type Transaction } from "@/lib/upi-store";
import {
  BH_PRESETS,
  BH_VISIBILITY,
  FONT_STACKS,
  type BhLabels,
  type BhPresetKey,
  type BhStyle,
  type BhVisibilityKey,
} from "@/lib/bnh-int";

const SAMPLE_ACCOUNT: MyAccount = {
  id: "sample",
  bankId: "federal-bank",
  bankName: "Federal Bank",
  accountNumber: "912010056781051",
  holderName: "Aarav Sharma",
  balance: 84210.5,
  isPrimary: true,
  createdAt: Date.now(),
};

const SAMPLE_TXNS: Transaction[] = [1, 2, 3].map((i) => ({
  id: `sample-${i}`,
  amount: [12499, 640, 25000][i - 1],
  type: i === 2 ? "received" : "sent",
  status: (["success", "pending", "failed"] as const)[i - 1],
  beneficiaryName: ["Anjali Sarees", "Rohit Verma", "Metro Utilities"][i - 1],
  upiId: ["anjali.sarees@upi", "rohit@ybl", "metro@icici"][i - 1],
  bankId: "hdfc-bank",
  bankName: "HDFC Bank",
  utr: `4205053632${i}4`,
  txnId: `FP93776885777D435AB6313${i}`,
  fromBankId: "federal-bank",
  fromBankName: "Federal Bank",
  fromAccountMasked: "XXXX1051",
  createdAt: Date.now() - i * 3600_000 * 20,
}));

const LABEL_FIELDS: { key: keyof BhLabels; label: string }[] = [
  { key: "pageTitle", label: "Page name (tab title)" },
  { key: "balanceLabel", label: "Balance label" },
  { key: "listTitle", label: "Transactions title" },
  { key: "searchPlaceholder", label: "Search placeholder" },
  { key: "manageAccounts", label: "Manage accounts label" },
  { key: "emptyText", label: "Empty state text" },
  { key: "quickTiles", label: "Quick tiles (comma separated)" },
];

/** B&H — Balance & History interface designer with live mobile preview. */
export function BnhDesigner() {
  const saved = useAppSettings();
  const save = useServerFn(adminSaveAllSettings);
  const realTxns = useTransactions();
  const realAccount = usePrimaryAccount();

  const [draft, setDraft] = useState<AppSettings>(saved);
  const [editing, setEditing] = useState<BhPresetKey>(saved.bhInt.active);
  const [tab, setTab] = useState<"style" | "visibility" | "text">("style");
  const [saving, setSaving] = useState(false);

  const dirty = useMemo(
    () => JSON.stringify(draft.bhInt) !== JSON.stringify(saved.bhInt),
    [draft.bhInt, saved.bhInt],
  );
  useEffect(() => {
    if (!dirty) setDraft(saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved]);

  const cfg = draft.bhInt;
  const preset = cfg.presets[editing];
  const st = preset.style;

  const setCfg = (patch: Partial<typeof cfg>) => setDraft((d) => ({ ...d, bhInt: { ...d.bhInt, ...patch } }));

  const patchPreset = (patch: Partial<typeof preset>) =>
    setDraft((d) => ({
      ...d,
      bhInt: {
        ...d.bhInt,
        presets: { ...d.bhInt.presets, [editing]: { ...d.bhInt.presets[editing], ...patch } },
      },
    }));

  const setStyle = <K extends keyof BhStyle>(key: K, value: BhStyle[K]) =>
    patchPreset({ style: { ...preset.style, [key]: value } });
  const setVis = (key: BhVisibilityKey, value: boolean) =>
    patchPreset({ visibility: { ...preset.visibility, [key]: value } });
  const setLabel = (key: keyof BhLabels, value: string) =>
    patchPreset({ labels: { ...preset.labels, [key]: value } });

  const doSave = async () => {
    setSaving(true);
    try {
      await save({ data: splitForSave(draft) });
      toast.success("B&H interface saved — live for every user");
    } catch {
      toast.error("Could not save");
    } finally {
      setSaving(false);
    }
  };

  // Preview always shows the preset currently being edited.
  const previewSettings: AppSettings = { ...draft, bhInt: { ...cfg, active: editing } };

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionTitle
            title="B&H — Balance & History Designer"
            subtitle="Pure UI control for the Balance & History screen. Transactions, balances and payment logic are untouched."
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
          label="Use B&H interfaces on the customer Balance & History screen"
          checked={cfg.enabled}
          onChange={(v) => setCfg({ enabled: v })}
        />

        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {BH_PRESETS.map((p) => {
            const isActive = cfg.active === p.key;
            const isEditing = editing === p.key;
            return (
              <button
                key={p.key}
                onClick={() => {
                  setEditing(p.key);
                  setCfg({ active: p.key });
                }}
                className={`rounded-xl border p-3 text-left ${
                  isEditing ? "border-primary bg-primary/5" : "border-border"
                }`}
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
                  <ColorField label="Header background" value={st.headerBg} onChange={(v) => setStyle("headerBg", v)} />
                  <ColorField label="Header text" value={st.headerText} onChange={(v) => setStyle("headerText", v)} />
                  <ColorField label="Card background" value={st.cardBg} onChange={(v) => setStyle("cardBg", v)} />
                  <ColorField label="Text" value={st.textColor} onChange={(v) => setStyle("textColor", v)} />
                  <ColorField label="Muted text" value={st.mutedColor} onChange={(v) => setStyle("mutedColor", v)} />
                  <ColorField label="Accent" value={st.accent} onChange={(v) => setStyle("accent", v)} />
                  <ColorField label="Balance gradient from" value={st.balanceFrom} onChange={(v) => setStyle("balanceFrom", v)} />
                  <ColorField label="Balance gradient to" value={st.balanceTo} onChange={(v) => setStyle("balanceTo", v)} />
                  <ColorField label="Balance text" value={st.balanceText} onChange={(v) => setStyle("balanceText", v)} />
                </div>
              </Card>

              <Card>
                <p className="mb-3 text-sm font-medium">Typography & spacing</p>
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
                  <NumField label="Balance size" value={st.amountSize} min={18} max={54} onChange={(v) => setStyle("amountSize", v)} />
                  <NumField label="Body size" value={st.bodySize} min={10} max={20} onChange={(v) => setStyle("bodySize", v)} />
                  <NumField label="Corner radius" value={st.radius} min={0} max={36} onChange={(v) => setStyle("radius", v)} />
                  <NumField label="Card padding" value={st.padding} min={8} max={32} onChange={(v) => setStyle("padding", v)} />
                  <NumField label="Section spacing" value={st.spacing} min={6} max={40} onChange={(v) => setStyle("spacing", v)} />
                  <NumField label="Row height" value={st.rowGap} min={6} max={28} onChange={(v) => setStyle("rowGap", v)} />
                </div>
              </Card>

              <Card>
                <p className="mb-3 text-sm font-medium">Layout & effects</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <SelectField
                    label="Transaction list style"
                    value={st.listStyle}
                    options={opts(["rows", "cards", "timeline", "minimal"])}
                    onChange={(v) => setStyle("listStyle", v as BhStyle["listStyle"])}
                  />
                  <SelectField
                    label="Banner position"
                    value={st.bannerPosition}
                    options={[
                      { value: "top", label: "Top of page" },
                      { value: "belowBalance", label: "Below balance card" },
                      { value: "bottom", label: "Bottom of page" },
                    ]}
                    onChange={(v) => setStyle("bannerPosition", v as BhStyle["bannerPosition"])}
                  />
                  <SelectField
                    label="Content alignment"
                    value={st.align}
                    options={opts(["left", "center"])}
                    onChange={(v) => setStyle("align", v as BhStyle["align"])}
                  />
                  <SelectField
                    label="Avatar shape"
                    value={st.avatarShape}
                    options={opts(["circle", "rounded", "square"])}
                    onChange={(v) => setStyle("avatarShape", v as BhStyle["avatarShape"])}
                  />
                  <SelectField
                    label="Status badge style"
                    value={st.badgeStyle}
                    options={opts(["soft", "solid", "outline", "dot"])}
                    onChange={(v) => setStyle("badgeStyle", v as BhStyle["badgeStyle"])}
                  />
                  <SelectField
                    label="Filter chip style"
                    value={st.chipStyle}
                    options={opts(["pill", "square", "soft"])}
                    onChange={(v) => setStyle("chipStyle", v as BhStyle["chipStyle"])}
                  />
                  <SelectField
                    label="Search box style"
                    value={st.searchStyle}
                    options={opts(["rounded", "outline", "filled"])}
                    onChange={(v) => setStyle("searchStyle", v as BhStyle["searchStyle"])}
                  />
                  <SelectField
                    label="Shadow"
                    value={st.shadow}
                    options={opts(["none", "sm", "md", "lg"])}
                    onChange={(v) => setStyle("shadow", v as BhStyle["shadow"])}
                  />
                  <SelectField
                    label="List animation"
                    value={st.animation}
                    options={opts(["none", "fade", "slide", "pop"])}
                    onChange={(v) => setStyle("animation", v as BhStyle["animation"])}
                  />
                </div>
              </Card>
            </>
          )}

          {tab === "visibility" && (
            <Card>
              <p className="mb-3 text-sm font-medium">Show / hide sections</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {BH_VISIBILITY.map((v) => (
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
              <p className="mb-3 text-sm font-medium">Labels & page name</p>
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
          <BnhScreen
            settings={previewSettings}
            account={realAccount ?? SAMPLE_ACCOUNT}
            txns={realTxns.length ? realTxns : SAMPLE_TXNS}
            previewMode
          />
        </PhoneFrame>
      </div>
    </div>
  );
}
