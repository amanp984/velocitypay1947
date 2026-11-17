import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { RotateCcw, Save, Loader2, Upload, MoveUp, MoveDown, Smartphone } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PhonePeHome, PhonePeHistory, PhonePeReceiptPreview, PhonePeTransactionView } from "@/components/upi/PhonePeInterface";
import { useTransactions } from "@/lib/upi-store";
import { applySavedSettings, DEFAULT_PHONE_PE_CONFIG, normalizePhonePeConfig, useAppSettings, type PhonePeAction, type PhonePeConfig, type PhonePePromo, type PhonePeSectionId } from "@/lib/app-settings";
import { adminSaveAllSettings } from "@/lib/admin.functions";
import { splitForSave } from "@/components/admin/AppearanceManager";
import { Card, SectionTitle } from "@/components/admin/ui";
import { fileToCompressedDataUrl } from "@/lib/image-compress";

const PANES: Array<{ id: PhonePeSectionId | "colors" | "assets" | "advanced"; label: string }> = [
  { id: "home", label: "Home" }, { id: "history", label: "History" }, { id: "details", label: "Details" },
  { id: "success", label: "Success" }, { id: "receipt", label: "Receipt" }, { id: "navigation", label: "Navigation" },
  { id: "colors", label: "Colors & type" }, { id: "assets", label: "Assets & media" }, { id: "advanced", label: "Advanced" },
];

const COLOR_CHOICES = ["#5f259f", "#673ab7", "#7b1fa2", "#4527a0", "#3949ab", "#1e88e5", "#00897b", "#2e7d32", "#558b2f", "#c0a000", "#ef6c00", "#d84315", "#c62828", "#ad1457", "#37474f"];
const PREVIEW_TRANSACTION: import("@/lib/upi-store").Transaction = { id: "phone-pe-preview-only", amount: 845, type: "sent", status: "success", beneficiaryName: "Preview recipient", accountNumber: "1234567890", bankId: "", bankName: "", utr: "DEMO-REFERENCE", txnId: "DEMO-TRANSACTION", fromAccountMasked: "XXXX 4321", fromBankName: "Preview source bank", createdAt: 1_798_848_000_000 };
export function PhonePeDesigner() {
  const saved = useAppSettings();
  const transactions = useTransactions();
  const save = useServerFn(adminSaveAllSettings);
  const [draft, setDraft] = useState(saved);
  const [pane, setPane] = useState<typeof PANES[number]["id"]>("home");
  const [preview, setPreview] = useState<"home" | "history" | "details" | "success" | "receipt">("home");
  const [saving, setSaving] = useState(false);
  const config = draft.phonePeConfig;
  const dirty = useMemo(() => JSON.stringify(draft.phonePeConfig) !== JSON.stringify(saved.phonePeConfig) || draft.phonePePresetAvailable !== saved.phonePePresetAvailable || draft.uiPreset !== saved.uiPreset, [draft.phonePeConfig, draft.phonePePresetAvailable, draft.uiPreset, saved.phonePeConfig, saved.phonePePresetAvailable, saved.uiPreset]);

  useEffect(() => {
    if (!dirty) setDraft(saved);
    // The draft intentionally stays independent while it has unsaved PHONE PE changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved]);

  const patchConfig = (patch: Partial<PhonePeConfig>) => setDraft((current) => ({ ...current, phonePeConfig: { ...current.phonePeConfig, ...patch } }));
  const patchNested = <K extends "sections" | "homeContent" | "colors" | "typography" | "layout" | "copy" | "receipt">(key: K, patch: Partial<PhonePeConfig[K]>) => setDraft((current) => ({ ...current, phonePeConfig: { ...current.phonePeConfig, [key]: { ...(current.phonePeConfig[key] as object), ...patch } } }));
  const updateAction = (id: string, patch: Partial<PhonePeAction>) => patchConfig({ actions: config.actions.map((action) => action.id === id ? { ...action, ...patch } : action) });
  const updatePromo = (id: string, patch: Partial<PhonePePromo>) => patchConfig({ promos: config.promos.map((promo) => promo.id === id ? { ...promo, ...patch } : promo) });

  const saveChanges = async () => {
    setSaving(true);
    try {
      const normalized = normalizePhonePeConfig(config);
      const next = { ...draft, phonePeConfig: normalized };
      await save({ data: splitForSave(next) });
      applySavedSettings(next);
      setDraft(next);
      toast.success("PHONE PE settings saved");
    } catch (error) {
      toast.error(`Could not save PHONE PE settings: ${error instanceof Error ? error.message : "Please try again."}`);
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setDraft((current) => ({ ...current, phonePeConfig: DEFAULT_PHONE_PE_CONFIG, phonePePresetAvailable: true }));
  };

  const activeTxn = transactions[0] ?? PREVIEW_TRANSACTION;
  const renderPreview = () => {
    if (preview === "home") return <PhonePeHome settings={draft} previewMode />;
    if (preview === "history") return <PhonePeHistory settings={draft} txns={transactions} previewMode />;
    if (preview === "receipt") return <PhonePeReceiptPreview settings={draft} txn={activeTxn} previewMode />;
    return <PhonePeTransactionView settings={draft} txn={activeTxn} mode={preview === "details" ? "details" : "success"} previewMode />;
  };

  return <div className="space-y-4 pb-10">
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <SectionTitle title="PHONE PE — Complete Interface Designer" subtitle="Independent settings and previews. Transactions remain in the existing account history." />
        <div className="flex shrink-0 gap-2">
          <Button type="button" variant="outline" onClick={reset}><RotateCcw className="h-4 w-4" />Reset to Default</Button>
          <Button type="button" onClick={() => void saveChanges()} disabled={!dirty || saving}>{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Save Changes</Button>
        </div>
      </div>
      <label className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3 text-sm"><span>PHONE PE available in interface choices</span><input type="checkbox" checked={draft.phonePePresetAvailable} onChange={(event) => setDraft((current) => ({ ...current, phonePePresetAvailable: event.target.checked, uiPreset: !event.target.checked && current.uiPreset === "phone-pe" ? "classic" : current.uiPreset }))} className="h-4 w-4 accent-primary" /></label>
      <label className="mt-3 flex items-center justify-between gap-3 text-sm"><span>Use PHONE PE for customer screens</span><input type="checkbox" checked={draft.uiPreset === "phone-pe"} onChange={(event) => setDraft((current) => ({ ...current, uiPreset: event.target.checked ? "phone-pe" : current.uiPreset === "phone-pe" ? "classic" : current.uiPreset }))} className="h-4 w-4 accent-primary" /></label>
      <label className="mt-3 flex items-center justify-between gap-3 text-sm"><span>Enable PHONE PE screens</span><input type="checkbox" checked={config.enabled} onChange={(event) => patchConfig({ enabled: event.target.checked })} className="h-4 w-4 accent-primary" /></label>
    </Card>

    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_390px]">
      <div className="min-w-0 space-y-4">
        <nav aria-label="PHONE PE designer sections" className="no-scrollbar flex gap-2 overflow-x-auto pb-1">{PANES.map((item) => <Button key={item.id} type="button" size="sm" variant={pane === item.id ? "default" : "outline"} onClick={() => setPane(item.id)} className="shrink-0">{item.label}</Button>)}</nav>
        <div className="space-y-4">{renderControls(pane, config, patchConfig, patchNested, updateAction, updatePromo)}</div>
      </div>

      <aside className="xl:sticky xl:top-4">
        <Card className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="inline-flex items-center gap-2 text-sm font-semibold"><Smartphone className="h-4 w-4" />Live preview</h3><span className="text-[10px] text-muted-foreground">PHONE PE only</span></div>
          <div className="no-scrollbar flex gap-1 overflow-x-auto">{(["home", "history", "details", "success", "receipt"] as const).map((view) => <Button key={view} type="button" size="sm" variant={preview === view ? "default" : "ghost"} onClick={() => setPreview(view)} className="shrink-0 px-2 text-xs">{view === "details" ? "Details" : view === "success" ? "Success" : view[0].toUpperCase() + view.slice(1)}</Button>)}</div>
          <div className="mx-auto h-[min(74dvh,740px)] min-h-[500px] max-h-[740px] w-full max-w-[360px] overflow-y-auto rounded-[1.5rem] border-4 border-foreground/80 bg-background shadow-card">
            <div className="min-h-full">{renderPreview()}</div>
          </div>
          <p className="text-center text-[11px] text-muted-foreground">{transactions.length ? "Preview uses the latest saved customer transaction." : "Preview only · no customer transaction data is changed."}</p>
        </Card>
      </aside>
    </div>
  </div>;
}

function renderControls(
  pane: typeof PANES[number]["id"], config: PhonePeConfig,
  patchConfig: (patch: Partial<PhonePeConfig>) => void,
  patchNested: <K extends "sections" | "homeContent" | "colors" | "typography" | "layout" | "copy" | "receipt">(key: K, patch: Partial<PhonePeConfig[K]>) => void,
  updateAction: (id: string, patch: Partial<PhonePeAction>) => void,
  updatePromo: (id: string, patch: Partial<PhonePePromo>) => void,
) {
  if (["home", "history", "details", "success", "receipt", "navigation"].includes(pane)) {
    const section = pane as PhonePeSectionId;
    const title = PANES.find((item) => item.id === pane)?.label ?? "Section";
    return <>
      <Card>
        <SectionTitle title={`${title} Designer`} subtitle="Edits apply only to this saved interface." />
        <Toggle label={`Show ${title} section`} checked={config.sections[section]} onChange={(checked) => patchNested("sections", { [section]: checked })} />
      </Card>
      {pane === "home" && <>
        <Card>
          <SectionTitle title="Promotional home banner" />
          <TextField label="Banner heading" value={config.copy.heroTitle} onChange={(value) => patchNested("copy", { heroTitle: value })} />
          <TextField label="Eyebrow" value={config.copy.heroEyebrow} onChange={(value) => patchNested("copy", { heroEyebrow: value })} />
          <TextField label="Subtitle" value={config.copy.heroSubtitle} onChange={(value) => patchNested("copy", { heroSubtitle: value })} />
          <TextField label="Button text" value={config.copy.heroButton} onChange={(value) => patchNested("copy", { heroButton: value })} />
          <ImageUpload onFile={(heroImageUrl) => patchNested("layout", { heroImageUrl })} /><TextField label="Hero image URL (optional)" value={config.layout.heroImageUrl} onChange={(heroImageUrl) => patchNested("layout", { heroImageUrl })} placeholder="https://… or uploaded image" />
          <SliderField label="Hero height" value={config.layout.heroHeight} min={140} max={440} step={4} onChange={(heroHeight) => patchNested("layout", { heroHeight })} />
        </Card>
        <Card>
          <SectionTitle title="Home sections and titles" />
          <Toggle label="Money transfers" checked={config.homeContent.transfers} onChange={(transfers) => patchNested("homeContent", { transfers })} />
          <TextField label="Transfers title" value={config.copy.transfersTitle} onChange={(transfersTitle) => patchNested("copy", { transfersTitle })} />
          <Toggle label="Promotional cards" checked={config.homeContent.offers} onChange={(offers) => patchNested("homeContent", { offers })} />
          <TextField label="Offers title" value={config.copy.offersTitle} onChange={(offersTitle) => patchNested("copy", { offersTitle })} />
          <Toggle label="Recharge & bills" checked={config.homeContent.bills} onChange={(bills) => patchNested("homeContent", { bills })} />
          <TextField label="Bills title" value={config.copy.billsTitle} onChange={(billsTitle) => patchNested("copy", { billsTitle })} />
          <Toggle label="Loans" checked={config.homeContent.loans} onChange={(loans) => patchNested("homeContent", { loans })} />
          <TextField label="Loans title" value={config.copy.loansTitle} onChange={(loansTitle) => patchNested("copy", { loansTitle })} />
          <Toggle label="Gold, silver & platinum" checked={config.homeContent.metals} onChange={(metals) => patchNested("homeContent", { metals })} />
          <TextField label="Metals title" value={config.copy.metalsTitle} onChange={(metalsTitle) => patchNested("copy", { metalsTitle })} />
          <SliderField label="Home grid columns" value={config.layout.homeColumns} min={2} max={5} step={1} onChange={(homeColumns) => patchNested("layout", { homeColumns })} />
          <SliderField label="Header height" value={config.layout.headerHeight} min={44} max={96} step={2} onChange={(headerHeight) => patchNested("layout", { headerHeight })} />
        </Card>
        <Card><SectionTitle title="Money transfer actions" />{config.actions.map((action) => <div key={action.id} className="grid gap-2 border-b border-border py-3 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_140px_auto]"><TextField label="Label" value={action.label} onChange={(label) => updateAction(action.id, { label })} /><SelectField label="Icon" value={action.icon} choices={[["Smartphone", "Mobile"], ["Landmark", "Bank"], ["Wallet", "Wallet"], ["Eye", "View"], ["House", "Home"], ["Search", "Search"], ["QrCode", "QR code"], ["Bell", "Alerts"], ["Clock3", "History"], ["Coins", "Coins"], ["Lightbulb", "Bills"], ["CreditCard", "Card"], ["ReceiptText", "Receipt"], ["HelpCircle", "Help"]]} onChange={(icon) => updateAction(action.id, { icon })} /><Toggle label="Visible" checked={action.enabled} onChange={(enabled) => updateAction(action.id, { enabled })} /></div>)}</Card>
      </>}
      {pane === "history" && <Card><SectionTitle title="History screen" /><TextField label="Heading" value={config.copy.historyTitle} onChange={(historyTitle) => patchNested("copy", { historyTitle })} /><Toggle label="Show statement download" checked={config.sections.history} onChange={(enabled) => patchNested("sections", { history: enabled })} /></Card>}
      {pane === "details" && <Card><SectionTitle title="Transaction detail fields" /><Toggle label="Recipient and bank information" checked={config.receipt.showRecipient} onChange={(showRecipient) => patchNested("receipt", { showRecipient })} /><Toggle label="Source bank information" checked={config.receipt.showSource} onChange={(showSource) => patchNested("receipt", { showSource })} /><Toggle label="Transaction ID and reference details" checked={config.receipt.showTransaction} onChange={(showTransaction) => patchNested("receipt", { showTransaction })} /></Card>}
      {pane === "success" && <Card><SectionTitle title="Payment result screen" /><TextField label="Demo receipt disclosure" value={config.receipt.footer} onChange={(footer) => patchNested("receipt", { footer })} /><Toggle label="Show success icon" checked={config.receipt.showSuccessIcon} onChange={(showSuccessIcon) => patchNested("receipt", { showSuccessIcon })} /><Toggle label="Show promotional media" checked={config.receipt.showPromo} onChange={(showPromo) => patchNested("receipt", { showPromo })} /></Card>}
      {pane === "receipt" && <Card><SectionTitle title="Receipt design" /><HexField label="Header / success color" value={config.receipt.headerColor} onChange={(headerColor) => patchNested("receipt", { headerColor })} /><HexField label="Receipt background" value={config.receipt.backgroundColor} onChange={(backgroundColor) => patchNested("receipt", { backgroundColor })} /><HexField label="Success icon color" value={config.receipt.successIconColor} onChange={(successIconColor) => patchNested("receipt", { successIconColor })} /><Toggle label="Show recipient details" checked={config.receipt.showRecipient} onChange={(showRecipient) => patchNested("receipt", { showRecipient })} /><Toggle label="Show source bank" checked={config.receipt.showSource} onChange={(showSource) => patchNested("receipt", { showSource })} /><Toggle label="Show transaction details" checked={config.receipt.showTransaction} onChange={(showTransaction) => patchNested("receipt", { showTransaction })} /><Toggle label="Show promotional media" checked={config.receipt.showPromo} onChange={(showPromo) => patchNested("receipt", { showPromo })} /><SliderField label="Receipt font scale" value={config.receipt.fontSizeScale} min={0.75} max={1.5} step={0.05} onChange={(fontSizeScale) => patchNested("receipt", { fontSizeScale })} /><SliderField label="Receipt width" value={config.receipt.width} min={360} max={1600} step={20} onChange={(width) => patchNested("receipt", { width })} /><SliderField label="Receipt height" value={config.receipt.height} min={600} max={2400} step={20} onChange={(height) => patchNested("receipt", { height })} /><SliderField label="Share image scale" value={config.receipt.shareScale} min={1} max={3} step={1} onChange={(shareScale) => patchNested("receipt", { shareScale })} /><TextField label="Receipt disclosure" value={config.receipt.footer} onChange={(footer) => patchNested("receipt", { footer })} /></Card>}
      {pane === "navigation" && <Card><SectionTitle title="Bottom navigation" /><SliderField label="Navigation bar height" value={config.layout.navHeight} min={52} max={100} step={2} onChange={(navHeight) => patchNested("layout", { navHeight })} />{config.navigation.map((item, index) => <div key={item.id} className="grid gap-2 border-b border-border py-3 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_120px_120px]"><TextField label="Tab label" value={item.label} onChange={(label) => patchConfig({ navigation: config.navigation.map((current) => current.id === item.id ? { ...current, label } : current) })} /><SelectField label="Icon" value={item.icon} choices={[["House", "Home"], ["Search", "Search"], ["QrCode", "QR code"], ["Bell", "Alerts"], ["Clock3", "History"], ["Landmark", "Bank"], ["Wallet", "Wallet"], ["Smartphone", "Mobile"], ["Eye", "View"], ["Coins", "Coins"]]} onChange={(icon) => patchConfig({ navigation: config.navigation.map((current) => current.id === item.id ? { ...current, icon } : current) })} /><MoveControl label={item.label} onUp={() => { if (index > 0) { const next = [...config.navigation]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; patchConfig({ navigation: next }); } }} onDown={() => { if (index < config.navigation.length - 1) { const next = [...config.navigation]; [next[index + 1], next[index]] = [next[index], next[index + 1]]; patchConfig({ navigation: next }); } }} /> </div>)}</Card>}
    </>;
  }
  if (pane === "colors") return <>
    <Card><SectionTitle title="Color palette" subtitle="Choose a palette swatch or enter a custom HEX color." /><Toggle label="Enable colors and typography settings" checked={config.sections.appearance} onChange={(appearance) => patchNested("sections", { appearance })} /><ColorPresets colors={COLOR_CHOICES} onPick={(primary) => patchNested("colors", { primary })} />{(["primary", "secondary", "background", "card", "text", "success", "error"] as const).map((key) => <HexField key={key} label={`${key[0].toUpperCase()}${key.slice(1)} color`} value={config.colors[key]} onChange={(value) => patchNested("colors", { [key]: value })} />)}</Card>
    <Card><SectionTitle title="Typography & spacing" /><SelectField label="Font family" value={config.typography.fontKey} choices={[["roboto", "Roboto"], ["manrope", "Manrope"], ["jakarta", "Plus Jakarta Sans"], ["system", "System"]]} onChange={(fontKey) => patchNested("typography", { fontKey })} /><SliderField label="Font size" value={config.typography.fontSize} min={12} max={22} step={1} onChange={(fontSize) => patchNested("typography", { fontSize })} /><SliderField label="Icon size" value={config.typography.iconSize} min={14} max={36} step={1} onChange={(iconSize) => patchNested("typography", { iconSize })} /><SliderField label="Card radius" value={config.layout.cardRadius} min={0} max={36} step={1} onChange={(cardRadius) => patchNested("layout", { cardRadius })} /><SliderField label="Button radius" value={config.layout.buttonRadius} min={0} max={36} step={1} onChange={(buttonRadius) => patchNested("layout", { buttonRadius })} /><SliderField label="Section spacing" value={config.layout.sectionSpacing} min={8} max={48} step={2} onChange={(sectionSpacing) => patchNested("layout", { sectionSpacing })} /></Card>
  </>;
  if (pane === "assets") return <><Card><SectionTitle title="Promotional media" subtitle="Use uploaded images or HTTPS video URLs. Media is displayed as configured and is not generated." /><div className="flex justify-end"><Button type="button" variant="outline" onClick={() => patchConfig({ promos: [...config.promos, { id: `promo-${Date.now()}`, title: "", subtitle: "", mediaUrl: "", mediaType: "image", enabled: true }] })}>Add promotion</Button></div>{config.promos.map((promo, index) => <div key={promo.id} className="space-y-2 border-t border-border py-4"><div className="flex items-center justify-between gap-2"><strong className="text-sm">Promotion {index + 1}</strong><MoveControl label={`Promotion ${index + 1}`} onUp={() => { if (index > 0) { const next = [...config.promos]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; patchConfig({ promos: next }); } }} onDown={() => { if (index < config.promos.length - 1) { const next = [...config.promos]; [next[index + 1], next[index]] = [next[index], next[index + 1]]; patchConfig({ promos: next }); } }} /></div><TextField label="Title" value={promo.title} onChange={(title) => updatePromo(promo.id, { title })} /><TextField label="Subtitle" value={promo.subtitle} onChange={(subtitle) => updatePromo(promo.id, { subtitle })} /><SelectField label="Media type" value={promo.mediaType} choices={[["image", "Image"], ["video", "Video"]]} onChange={(mediaType) => updatePromo(promo.id, { mediaType: mediaType === "video" ? "video" : "image" })} />{promo.mediaType === "image" && <ImageUpload onFile={(mediaUrl) => updatePromo(promo.id, { mediaUrl })} />}<TextField label="Media URL" value={promo.mediaUrl} onChange={(mediaUrl) => updatePromo(promo.id, { mediaUrl })} placeholder={promo.mediaType === "video" ? "HTTPS video URL" : "HTTPS image URL or uploaded image"} /><Toggle label="Enabled" checked={promo.enabled} onChange={(enabled) => updatePromo(promo.id, { enabled })} /><Button type="button" variant="outline" size="sm" onClick={() => patchConfig({ promos: config.promos.filter((item) => item.id !== promo.id) })}>Remove</Button></div>)}</Card><Card><SectionTitle title="Promotion rotation" /><Toggle label="Choose a random enabled promotion" checked={config.layout.randomPromo} onChange={(randomPromo) => patchNested("layout", { randomPromo })} /><p className="text-xs text-muted-foreground">Use the up/down controls above to set the fixed rotation order.</p></Card></>;
  return <Card><SectionTitle title="Advanced layout" /><SliderField label="Header height" value={config.layout.headerHeight} min={44} max={96} step={2} onChange={(headerHeight) => patchNested("layout", { headerHeight })} /><SliderField label="Hero height" value={config.layout.heroHeight} min={140} max={440} step={4} onChange={(heroHeight) => patchNested("layout", { heroHeight })} /><SliderField label="Card radius" value={config.layout.cardRadius} min={0} max={36} step={1} onChange={(cardRadius) => patchNested("layout", { cardRadius })} /><SliderField label="Button radius" value={config.layout.buttonRadius} min={0} max={36} step={1} onChange={(buttonRadius) => patchNested("layout", { buttonRadius })} /><SliderField label="Section spacing" value={config.layout.sectionSpacing} min={8} max={48} step={2} onChange={(sectionSpacing) => patchNested("layout", { sectionSpacing })} /><SliderField label="Bottom navigation height" value={config.layout.navHeight} min={52} max={100} step={2} onChange={(navHeight) => patchNested("layout", { navHeight })} /><SelectField label="Animation speed" value={config.layout.animationSpeed} choices={[["none", "None"], ["fast", "Fast"], ["normal", "Normal"], ["slow", "Slow"]]} onChange={(animationSpeed) => patchNested("layout", { animationSpeed: animationSpeed === "none" || animationSpeed === "fast" || animationSpeed === "slow" ? animationSpeed : "normal" })} /><SliderField label="Home grid columns" value={config.layout.homeColumns} min={2} max={5} step={1} onChange={(homeColumns) => patchNested("layout", { homeColumns })} /></Card>;
}

function ImageUpload({ onFile }: { onFile: (url: string) => void }) {
  const read = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!/^image\/(?:png|jpeg|webp)$/.test(file.type) || file.size > 8_000_000) {
      toast.error("Choose a PNG, JPEG or WebP image under 8 MB.");
      event.target.value = "";
      return;
    }
    try {
      onFile(await fileToCompressedDataUrl(file, 640));
    } catch {
      toast.error("Could not read this image.");
    }
    event.target.value = "";
  };
  return <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-primary"><Upload className="h-4 w-4" />Upload image<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={read} /></label>;
}

function TextField({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string }) { return <label className="block py-1"><span className="mb-1 block text-xs font-medium text-muted-foreground">{label}</span><input value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} className="w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-sm" /></label>; }
function HexField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) { return <label className="grid grid-cols-[minmax(0,1fr)_3rem_minmax(0,8rem)] items-center gap-2 py-1"><span className="truncate text-xs font-medium text-muted-foreground">{label}</span><input type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#ffffff"} onChange={(event) => onChange(event.target.value)} aria-label={`${label} picker`} className="h-9 w-12 rounded border border-input bg-background p-1" /><input value={value} onChange={(event) => onChange(event.target.value)} aria-label={`${label} HEX`} className="min-w-0 rounded-md border border-input bg-background px-2 py-2 text-sm" /></label>; }
function SliderField({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (value: number) => void }) { return <label className="block py-2"><span className="mb-1 flex items-center justify-between gap-2 text-xs"><span>{label}</span><span className="tabular-nums text-muted-foreground">{value}</span></span><input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} className="w-full accent-primary" /></label>; }
function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) { return <label className="flex items-center justify-between gap-3 border-b border-border py-2.5 text-sm last:border-b-0"><span>{label}</span><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 shrink-0 accent-primary" /></label>; }
function SelectField({ label, value, choices, onChange }: { label: string; value: string; choices: string[][]; onChange: (value: string) => void }) { return <label className="block py-1"><span className="mb-1 block text-xs font-medium text-muted-foreground">{label}</span><select value={value} onChange={(event) => onChange(event.target.value)} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">{choices.map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select></label>; }
function ColorPresets({ colors, onPick }: { colors: string[]; onPick: (value: string) => void }) { return <div className="mb-3 flex flex-wrap gap-2">{colors.map((color) => <button key={color} type="button" title={color} aria-label={`Use ${color}`} onClick={() => onPick(color)} className="h-8 w-8 rounded-full border border-border" style={{ backgroundColor: color }} />)}</div>; }
function MoveControl({ label, onUp, onDown }: { label: string; onUp: () => void; onDown: () => void }) { return <div className="flex items-center gap-1"><Button type="button" variant="ghost" size="icon" aria-label={`Move ${label} up`} onClick={onUp}><MoveUp className="h-4 w-4" /></Button><Button type="button" variant="ghost" size="icon" aria-label={`Move ${label} down`} onClick={onDown}><MoveDown className="h-4 w-4" /></Button></div>; }
