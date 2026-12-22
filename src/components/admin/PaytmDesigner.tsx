import { useEffect, useMemo, useRef, useState, type ChangeEvent, type PointerEvent as ReactPointerEvent } from "react";
import { LockKeyhole, MoveDown, MoveUp, RotateCcw, Smartphone, Upload, Eye, EyeOff } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/admin/ui";
import { DesignerSaveBar } from "@/components/admin/DesignerSaveBar";
import { recordDesignerSnapshot, redoDesignerSnapshot, undoDesignerSnapshot, type DesignerHistory } from "@/lib/designer-history";
import { adminCreateBrandAssetUpload, adminSaveAllSettings } from "@/lib/admin.functions";
import { applySettingsRecord, useAppSettings, type AppSettings } from "@/lib/app-settings";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_PAYTM_CONFIG, getPaytmScreenLayers, isRequiredPaytmDisclosure, normalizePaytmConfig, PAYTM_SCREEN_IDS, reflowPaytmFailureLayers, translatePaytmLayerGroup, type PaytmConfig, type PaytmDesignerSectionId, type PaytmFailurePresetId, type PaytmLayer, type PaytmScreenId } from "@/lib/paytm-config";
import { splitForSave } from "./AppearanceManager";
import { PaytmPreviewCanvas } from "@/components/upi/PaytmInterface";

const SECTIONS: Array<{ id: PaytmDesignerSectionId; label: string; screen?: PaytmScreenId; screens?: PaytmScreenId[] }> = [
  { id: "home", label: "PAYTM Home Designer", screen: "home" },
  { id: "profile", label: "QR & Profile", screen: "profile" },
  { id: "branding", label: "Header & Branding" },
  { id: "pay-anyone", label: "Pay Anyone", screen: "pay-anyone" },
  { id: "scan-qr", label: "Scan QR", screen: "scan-qr" },
  { id: "bank-transfer", label: "Bank Account Transfer", screen: "bank-transfer" },
  { id: "account-management", label: "Account Management Designer", screen: "account-management" },
  { id: "payment-confirmation", label: "Payment Flow Designer", screens: ["payment-confirmation", "payment-amount", "payment-pin"] },
  { id: "success", label: "Success Screen Designer", screen: "success" },
  { id: "failed", label: "Failed Screen Designer", screen: "failed" },
  { id: "pending", label: "Pending Screen Designer", screen: "pending" },
  { id: "history", label: "Transaction History", screen: "history" },
  { id: "details", label: "Transaction Details", screen: "details" },
  { id: "receipt", label: "Receipt Design", screen: "receipt" },
  { id: "navigation", label: "Bottom Navigation", screen: "navigation" },
  { id: "appearance", label: "Typography & Colors" },
  { id: "assets", label: "Image & Icon Manager" },
  { id: "position-editor", label: "Component Position Editor" },
  { id: "layer-manager", label: "Layer Manager" },
];

const ICON_CHOICES = ["House", "Send", "QrCode", "Clock3", "Wallet", "UserRound", "UserRoundPlus", "Users", "Smartphone", "Zap", "Search", "Bell", "Landmark", "ReceiptText", "ArrowRight", "ArrowLeft", "ScanLine", "ShieldCheck", "LockKeyhole", "CircleCheck", "CircleX", "Clock", "CircleAlert", "TriangleAlert", "Ban", "OctagonX", "CircleHelp", "RefreshCw", "CreditCard", "Building2", "Copy", "Share2"];
const FONT_CHOICES = ["system", "roboto", "manrope", "jakarta", "inter"] as const;
const FAILURE_IDS: PaytmFailurePresetId[] = ["failed1", "failed2", "failed3", "failed4", "failed5", "failed6"];
const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const ALLOWED_LOGO_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

function useObjectUrl(file: File | null) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!file) {
      setUrl("");
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  return url;
}

type PaytmDraftSnapshot = { config: PaytmConfig; logoFile: File | null };
type DragState = { id: string; mode: "move" | "resize"; startX: number; startY: number; x: number; y: number; width: number; height: number; origins: Record<string, { x: number; y: number }>; changed: boolean };

export function PaytmDesigner() {
  const saved = useAppSettings();
  const saveSettings = useServerFn(adminSaveAllSettings);
  const prepareLogoUpload = useServerFn(adminCreateBrandAssetUpload);
  const saveMutation = useMutation({ mutationFn: saveSettings });
  const logoUploadMutation = useMutation({ mutationFn: prepareLogoUpload });
  const [config, setConfig] = useState<PaytmConfig>(saved.paytmConfig);
  const [history, setHistory] = useState<DesignerHistory<PaytmDraftSnapshot>>({ past: [], future: [] });
  const [section, setSection] = useState<PaytmDesignerSectionId>("home");
  const [previewScreen, setPreviewScreen] = useState<PaytmScreenId>("home");
  const [previewWidth, setPreviewWidth] = useState(390);
  const [zoom, setZoom] = useState(100);
  const [inlineEditingId, setInlineEditingId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [groupSelection, setGroupSelection] = useState<string[]>([]);
  const [groupName, setGroupName] = useState("group-one");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const drag = useRef<DragState | null>(null);
  const logoPreviewUrl = useObjectUrl(logoFile);
  const dirty = useMemo(() => JSON.stringify(config) !== JSON.stringify(saved.paytmConfig) || logoFile !== null, [config, logoFile, saved.paytmConfig]);

  useEffect(() => {
    if (!dirty) setConfig(saved.paytmConfig);
    // Keep an unsaved PAYTM draft independent of realtime changes from sibling designers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved.paytmConfig]);

  const currentSection = SECTIONS.find((item) => item.id === section);
  const fixedScreen = currentSection?.screen;
  const currentScreen = currentSection?.screens
    ? currentSection.screens.includes(previewScreen) ? previewScreen : currentSection.screens[0] ?? "payment-confirmation"
    : fixedScreen ?? previewScreen;
  const layers = getPaytmScreenLayers(config, currentScreen);
  const selected = selectedId ? layers.find((layer) => layer.id === selectedId) ?? null : null;
  const currentFailure = config.failurePresets[config.activeFailurePreset];
  const previewSettings: AppSettings = logoPreviewUrl
    ? { ...saved, paytmConfig: { ...config, branding: { ...config.branding, logoUrl: logoPreviewUrl } } }
    : { ...saved, paytmConfig: config };

  const snapshot = (): PaytmDraftSnapshot => ({ config, logoFile });
  const recordChange = () => setHistory((current) => recordDesignerSnapshot(current, snapshot()));
  const mutateConfig = (update: (current: PaytmConfig) => PaytmConfig, record = true) => {
    if (record) recordChange();
    setConfig(update);
  };
  const restoreSnapshot = (value: PaytmDraftSnapshot) => { setConfig(value.config); setLogoFile(value.logoFile); };
  const undo = () => {
    const result = undoDesignerSnapshot(history, snapshot());
    if (!result) return;
    setHistory(result.history);
    restoreSnapshot(result.value);
  };
  const redo = () => {
    const result = redoDesignerSnapshot(history, snapshot());
    if (!result) return;
    setHistory(result.history);
    restoreSnapshot(result.value);
  };
  const discardChanges = () => {
    setConfig(saved.paytmConfig);
    setLogoFile(null);
    setHistory({ past: [], future: [] });
    toast.info("PAYTM draft discarded");
  };
  const setDraftConfig = (patch: Partial<PaytmConfig>) => mutateConfig((current) => normalizePaytmConfig({ ...current, ...patch }));
  const updateCurrentLayers = (transform: (items: PaytmLayer[]) => PaytmLayer[], record = true) => mutateConfig((current) => {
    const currentLayers = getPaytmScreenLayers(current, currentScreen);
    const nextLayers = transform(currentLayers);
    if (currentScreen === "failed") {
      return { ...current, failurePresets: { ...current.failurePresets, [current.activeFailurePreset]: { ...current.failurePresets[current.activeFailurePreset], layers: nextLayers } } };
    }
    return { ...current, screens: { ...current.screens, [currentScreen]: nextLayers } };
  }, record);
  const updateLayer = (id: string, patch: Partial<PaytmLayer>) => updateCurrentLayers((currentLayers) => currentLayers.map((layer) => {
    if (layer.id !== id) return layer;
    const safePatch = isRequiredPaytmDisclosure(id)
      ? { ...patch, content: layer.content, x: layer.x, y: layer.y, width: layer.width, height: layer.height, rotation: layer.rotation, groupId: layer.groupId, zIndex: 99, color: layer.color, backgroundColor: layer.backgroundColor, borderColor: layer.borderColor, borderWidth: layer.borderWidth, shadow: layer.shadow, padding: layer.padding, margin: layer.margin, align: layer.align, visible: true, locked: true }
      : patch;
    return { ...layer, ...safePatch };
  }));

  const startDrag = (id: string, mode: DragState["mode"], event: ReactPointerEvent<HTMLElement>) => {
    const element = getPaytmScreenLayers(config, currentScreen).find((item) => item.id === id);
    if (!element || element.locked || isRequiredPaytmDisclosure(id) || event.button > 0) return;
    event.preventDefault();
    setSelectedId(id);
    const movingLayers = element.groupId ? getPaytmScreenLayers(config, currentScreen).filter((item) => item.groupId === element.groupId) : [element];
    const origins = Object.fromEntries(movingLayers.map((item) => [item.id, { x: item.x, y: item.y }]));
    drag.current = { id, mode, startX: event.clientX, startY: event.clientY, x: element.x, y: element.y, width: element.width, height: element.height, origins, changed: false };
  };

  const handlePointerDown = (id: string, event: ReactPointerEvent<HTMLElement>) => startDrag(id, "move", event);
  const handleResizePointerDown = (id: string, event: ReactPointerEvent<HTMLButtonElement>) => startDrag(id, "resize", event);
  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    const active = drag.current;
    const bounds = canvasRef.current?.getBoundingClientRect();
    if (!active || !bounds || bounds.width <= 0 || bounds.height <= 0) return;
    const dx = (event.clientX - active.startX) / bounds.width * 100;
    const dy = (event.clientY - active.startY) / bounds.height * 100;
    if (!active.changed && (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01)) {
      recordChange();
      active.changed = true;
    }
    if (active.mode === "move") {
      updateCurrentLayers((currentLayers) => translatePaytmLayerGroup(currentLayers, active.id, dx, dy, active.origins), false);
    } else {
      updateCurrentLayers((currentLayers) => currentLayers.map((item) => item.id === active.id ? { ...item, width: Math.max(4, Math.min(100 - active.x, active.width + dx)), height: Math.max(3, Math.min(100 - active.y, active.height + dy)) } : item), false);
    }
  };
  const handlePointerUp = () => { drag.current = null; };

  const toggleGroupLayer = (id: string, checked: boolean) => setGroupSelection((current) => checked ? [...new Set([...current, id])] : current.filter((item) => item !== id));
  const groupSelectedLayers = () => {
    const safeGroupName = groupName.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);
    if (groupSelection.length < 2 || !safeGroupName) return;
    updateCurrentLayers((currentLayers) => currentLayers.map((item) => groupSelection.includes(item.id) && !item.locked && !isRequiredPaytmDisclosure(item.id) ? { ...item, groupId: safeGroupName } : item));
    setGroupSelection([]);
  };
  const ungroupSelectedLayers = () => {
    const selectedGroup = selected?.groupId;
    const ids = new Set(groupSelection.length ? groupSelection : selectedGroup ? layers.filter((item) => item.groupId === selectedGroup).map((item) => item.id) : selectedId ? [selectedId] : []);
    updateCurrentLayers((currentLayers) => currentLayers.map((item) => ids.has(item.id) ? { ...item, groupId: "" } : item));
    setGroupSelection([]);
  };

  const chooseLogo = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!ALLOWED_LOGO_TYPES.has(file.type)) {
      toast.error("Choose a PNG, JPEG, or WebP logo.");
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      toast.error("Choose a logo smaller than 2 MB.");
      return;
    }
    recordChange();
    setLogoFile(file);
  };

  const save = async (activate: boolean) => {
    if (saving) return;
    setSaving(true);
    try {
      let nextConfig = normalizePaytmConfig(config);
      if (logoFile) {
        const upload = await logoUploadMutation.mutateAsync({ data: { kind: "paytm-logo", contentType: logoFile.type } });
        const { error: uploadError } = await supabase.storage.from("app-branding").uploadToSignedUrl(upload.path, upload.token, logoFile, { contentType: logoFile.type, cacheControl: "604800" });
        if (uploadError) throw uploadError;
        const { data, error } = await supabase.storage.from("app-branding").createSignedUrl(upload.path, 60 * 60 * 24 * 7);
        if (error || !data?.signedUrl) throw new Error("The PAYTM logo could not be opened.");
        nextConfig = { ...nextConfig, branding: { ...nextConfig.branding, logoPath: upload.path, logoUrl: data.signedUrl } };
      }
      const next = { ...saved, paytmConfig: nextConfig, ...(activate ? { uiPreset: "paytm" } : {}) };
      const result = await saveMutation.mutateAsync({ data: splitForSave(next, saved) });
      if (!result) throw new Error("The settings update was not returned.");
      const published = applySettingsRecord(result);
      setConfig(published.paytmConfig);
      setLogoFile(null);
      setHistory({ past: [], future: [] });
      toast.success(activate ? "PAYTM-inspired interface activated" : "PAYTM settings saved");
    } catch (error) {
      toast.error(`Could not save PAYTM settings: ${error instanceof Error ? error.message : "Please try again."}`);
    } finally {
      setSaving(false);
    }
  };

  const resetDesign = () => {
    mutateConfig(() => normalizePaytmConfig(DEFAULT_PAYTM_CONFIG));
    setLogoFile(null);
    setSelectedId(null);
  };

  const duplicateSelectedAsDecoration = () => {
    if (!selected || isRequiredPaytmDisclosure(selected.id)) return;
    const id = `custom.${crypto.randomUUID()}`;
    const copy: PaytmLayer = {
      ...selected,
      id,
      label: `${selected.label} copy`.slice(0, 60),
      kind: "decoration",
      content: selected.binding ? "Decorative text" : selected.content,
      x: Math.min(100 - selected.width, selected.x + 2),
      y: Math.min(100 - selected.height, selected.y + 2),
      groupId: "",
      zIndex: Math.min(99, Math.max(...layers.map((layer) => layer.zIndex), 0) + 1),
      visible: true,
      locked: false,
    };
    delete copy.binding;
    delete copy.to;
    updateCurrentLayers((currentLayers) => [...currentLayers, copy]);
    setSelectedId(id);
  };
  const deleteSelectedDecoration = () => {
    if (!selected || selected.kind !== "decoration" || !selected.id.startsWith("custom.")) return;
    updateCurrentLayers((currentLayers) => currentLayers.filter((item) => item.id !== selected.id));
    setSelectedId(null);
  };
  const moveSelectedLayer = (direction: "forward" | "backward" | "front" | "back") => {
    if (!selected || isRequiredPaytmDisclosure(selected.id)) return;
    const max = Math.max(...layers.map((layer) => layer.zIndex), 0);
    const min = Math.min(...layers.map((layer) => layer.zIndex), 0);
    const next = direction === "front" ? Math.min(99, max + 1) : direction === "back" ? Math.max(0, min - 1) : direction === "forward" ? Math.min(99, selected.zIndex + 1) : Math.max(0, selected.zIndex - 1);
    updateLayer(selected.id, { zIndex: next });
  };

  const deactivate = async () => {
    if (saved.uiPreset !== "paytm") return;
    setSaving(true);
    try {
      const next = { ...saved, uiPreset: "classic" };
      const result = await saveMutation.mutateAsync({ data: splitForSave(next, saved) });
      if (!result) throw new Error("The settings update was not returned.");
      applySettingsRecord(result);
      toast.success("Returned to the default interface");
    } catch (error) {
      toast.error(`Could not change the active interface: ${error instanceof Error ? error.message : "Please try again."}`);
    } finally {
      setSaving(false);
    }
  };

  const availableScreens = PAYTM_SCREEN_IDS;
  const updateColor = (key: keyof PaytmConfig["colors"], value: string) => mutateConfig((current) => ({ ...current, colors: { ...current.colors, [key]: value } }));

  return <div className="space-y-4 pb-10">
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <SectionTitle title="PAYTM-inspired Interface Designer" subtitle="Independent presentation settings. Payment records and outcomes remain unchanged and clearly labeled as test data." />
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={resetDesign} disabled={saving}><RotateCcw className="h-4 w-4" />Reset PAYTM design</Button>
          {saved.uiPreset === "paytm" && <Button type="button" variant="outline" onClick={() => void deactivate()} disabled={saving}>Return to Default</Button>}
          <Button type="button" onClick={() => void save(true)} disabled={saving || (saved.uiPreset === "paytm" && !dirty)}><Smartphone className="h-4 w-4" />Activate Interface</Button>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
        <span>Current customer interface: <strong>{saved.uiPreset === "paytm" ? "PAYTM-inspired" : saved.uiPreset}</strong></span>
        <span>PHONE PE settings are stored separately and will not be changed here.</span>
      </div>
    </Card>

    <div className="grid items-start gap-4 xl:grid-cols-[minmax(190px,0.68fr)_minmax(320px,1fr)_minmax(300px,0.9fr)]">
      <aside className="space-y-4 xl:sticky xl:top-4">
        <Card className="space-y-3">
          <SectionTitle title="Screens & controls" subtitle="Choose one screen, then edit its individual layers." />
          <nav aria-label="PAYTM designer sections" className="grid grid-cols-2 gap-1">{SECTIONS.map((item) => <Button key={item.id} type="button" size="sm" variant={section === item.id ? "default" : "ghost"} onClick={() => { setSection(item.id); setSelectedId(null); setGroupSelection([]); if (item.screen) setPreviewScreen(item.screen); else if (item.screens) setPreviewScreen(item.screens[0] ?? "home"); }} className="h-auto min-h-9 justify-start whitespace-normal px-2 text-left text-xs">{item.label}</Button>)}</nav>
          {!currentSection?.screen && <label className="block text-xs text-muted-foreground">Preview screen<select aria-label="Preview screen" value={currentScreen} onChange={(event) => { setPreviewScreen(event.target.value as PaytmScreenId); setSelectedId(null); }} className="mt-1 w-full rounded-md border border-input bg-background px-2 py-2 text-sm text-foreground">{(currentSection?.screens ?? availableScreens).map((screen) => <option key={screen} value={screen}>{SECTIONS.find((item) => item.screen === screen)?.label ?? screen}</option>)}</select></label>}
          {currentScreen === "failed" && <label className="block text-xs text-muted-foreground">Failure preset<select aria-label="Failure preset" value={config.activeFailurePreset} onChange={(event) => { setDraftConfig({ activeFailurePreset: event.target.value as PaytmFailurePresetId }); setSelectedId(null); }} className="mt-1 w-full rounded-md border border-input bg-background px-2 py-2 text-sm text-foreground">{FAILURE_IDS.map((id) => <option key={id} value={id}>{config.failurePresets[id].label}</option>)}</select></label>}
          <div className="max-h-[55dvh] space-y-1 overflow-y-auto border-y border-border py-2" role="tree" aria-label="PAYTM element tree">{layers.map((layer) => { const requiredDisclosure = isRequiredPaytmDisclosure(layer.id); return <div key={layer.id} className={`flex items-center gap-1 rounded-sm px-1 ${selectedId === layer.id ? "bg-primary/10 text-primary" : "hover:bg-muted"}`}>
            <input type="checkbox" aria-label={`Select ${layer.label} for grouping`} checked={groupSelection.includes(layer.id)} disabled={requiredDisclosure} onChange={(event) => toggleGroupLayer(layer.id, event.target.checked)} className="shrink-0" />
            <button type="button" role="treeitem" aria-selected={selectedId === layer.id} onClick={() => setSelectedId(layer.id)} className="min-w-0 flex-1 truncate px-1 py-2 text-left text-xs">{layer.label}</button>
            <Button type="button" variant="ghost" size="icon" aria-label={requiredDisclosure ? `Required disclosure ${layer.label}` : `${layer.visible ? "Hide" : "Show"} ${layer.label}`} disabled={requiredDisclosure} onClick={() => updateLayer(layer.id, { visible: !layer.visible })} className="h-8 w-8 shrink-0">{layer.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}</Button>
            <Button type="button" variant="ghost" size="icon" aria-label={requiredDisclosure ? `Required disclosure locked ${layer.label}` : `${layer.locked ? "Unlock" : "Lock"} ${layer.label}`} disabled={requiredDisclosure} onClick={() => updateLayer(layer.id, { locked: !layer.locked })} className="h-8 w-8 shrink-0"><LockKeyhole className="h-3.5 w-3.5" /></Button>
          </div>; })}</div>
        </Card>
      </aside>

      <main className="min-w-0 xl:sticky xl:top-4">
        <Card className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="inline-flex items-center gap-2 text-sm font-semibold"><Smartphone className="h-4 w-4" />Live preview</h3><span className="text-[10px] text-muted-foreground">PAYTM configuration only</span></div>
          {!fixedScreen && <div className="flex gap-1 overflow-x-auto">{(currentSection?.screens ?? PAYTM_SCREEN_IDS).map((screen) => <Button key={screen} type="button" size="sm" variant={currentScreen === screen ? "default" : "ghost"} onClick={() => { setPreviewScreen(screen); setSelectedId(null); }} className="shrink-0 px-2 text-xs">{SECTIONS.find((item) => item.screen === screen)?.label ?? screen}</Button>)}</div>}
          <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex flex-wrap gap-1" aria-label="Preview size">{[[320, "Small"], [390, "Standard"], [430, "Large"], [768, "Desktop"]].map(([width, label]) => <Button key={width} type="button" size="sm" variant={previewWidth === width ? "default" : "outline"} onClick={() => setPreviewWidth(Number(width))}>{label}</Button>)}</div><div className="flex items-center gap-1"><span className="mr-1 text-[10px] text-muted-foreground">Zoom {zoom}%</span><Button type="button" size="sm" variant="outline" aria-label="Zoom out" disabled={zoom <= 60} onClick={() => setZoom((value) => Math.max(60, value - 10))}>−</Button><Button type="button" size="sm" variant="outline" aria-label="Zoom in" disabled={zoom >= 140} onClick={() => setZoom((value) => Math.min(140, value + 10))}>+</Button><Button type="button" size="sm" variant="ghost" onClick={() => setZoom(100)}>Reset zoom</Button></div></div>
          <div className="flex justify-end"><Button type="button" variant="outline" size="sm" onClick={() => { mutateConfig((current) => {
            if (currentScreen === "failed") return { ...current, failurePresets: { ...current.failurePresets, [current.activeFailurePreset]: { ...current.failurePresets[current.activeFailurePreset], layers: DEFAULT_PAYTM_CONFIG.failurePresets[current.activeFailurePreset].layers.map((layer) => ({ ...layer })) } } };
            return { ...current, screens: { ...current.screens, [currentScreen]: DEFAULT_PAYTM_CONFIG.screens[currentScreen].map((layer) => ({ ...layer })) } };
          }); setSelectedId(null); }}><RotateCcw className="h-4 w-4" />Reset screen</Button></div>
          <div className="max-w-full overflow-auto py-2"><PaytmPreviewCanvas
            settings={previewSettings}
            screen={currentScreen}
            previewMode
            previewWidth={previewWidth}
            zoom={zoom}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onInlineTextChange={(id, content) => updateLayer(id, { content })}
            onPointerDown={handlePointerDown}
            onResizePointerDown={handleResizePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            canvasRef={(node) => { canvasRef.current = node; }}
          /></div>
          <p className="text-center text-[11px] text-muted-foreground">Fixed sample-only preview. Customer records and payment outcomes are never edited here.</p>
        </Card>
      </main>

      <aside className="min-w-0 space-y-4">
        {section === "branding" && <Card className="space-y-3">
          <SectionTitle title="Branding & App Name" subtitle="PAYTM’s presentation uses your own app name and uploaded branding, not an official service mark." />
          <TextInput label="App display name" value={config.branding.displayName} placeholder={saved.appName} onChange={(displayName) => setDraftConfig({ branding: { ...config.branding, displayName } })} />
          <TextInput label="Tagline" value={config.branding.tagline} onChange={(tagline) => setDraftConfig({ branding: { ...config.branding, tagline } })} />
          <ColorInput label="Header background" value={config.branding.headerBackground} onChange={(headerBackground) => setDraftConfig({ branding: { ...config.branding, headerBackground } })} />
          <LogoUpload logoUrl={logoPreviewUrl || config.branding.logoUrl || saved.appLogoUrl} onPick={chooseLogo} onClear={() => { setLogoFile(null); setDraftConfig({ branding: { ...config.branding, logoPath: "", logoUrl: "" } }); }} />
        </Card>}

        {section === "appearance" && <Card className="space-y-3">
          <SectionTitle title="Colors & Typography" subtitle="These values are saved only in PAYTM configuration." />
          {(Object.keys(config.colors) as Array<keyof PaytmConfig["colors"]>).map((key) => <ColorInput key={key} label={key} value={config.colors[key]} onChange={(value) => updateColor(key, value)} />)}
          <label className="block text-xs text-muted-foreground">Font family<select aria-label="Font family" value={config.typography.fontKey} onChange={(event) => setDraftConfig({ typography: { ...config.typography, fontKey: event.target.value as PaytmConfig["typography"]["fontKey"] } })} className="mt-1 w-full rounded-md border border-input bg-background px-2 py-2 text-sm text-foreground">{FONT_CHOICES.map((font) => <option key={font} value={font}>{font}</option>)}</select></label>
          <NumberInput label="Base font size" value={config.typography.baseSize} min={12} max={24} onChange={(baseSize) => setDraftConfig({ typography: { ...config.typography, baseSize } })} />
          <NumberInput label="Card corner radius" value={config.layout.cardRadius} min={0} max={40} onChange={(cardRadius) => setDraftConfig({ layout: { ...config.layout, cardRadius } })} />
          <NumberInput label="Button corner radius" value={config.layout.buttonRadius} min={0} max={40} onChange={(buttonRadius) => setDraftConfig({ layout: { ...config.layout, buttonRadius } })} />
          <NumberInput label="Bottom navigation height" value={config.layout.navHeight} min={52} max={88} onChange={(navHeight) => setDraftConfig({ layout: { ...config.layout, navHeight } })} />
        </Card>}

        {section === "assets" && <Card className="space-y-3">
          <SectionTitle title="Icons & Images" subtitle="Use existing interface icons and your own uploaded logo. No generated assets are used." />
          <LogoUpload logoUrl={logoPreviewUrl || config.branding.logoUrl || saved.appLogoUrl} onPick={chooseLogo} onClear={() => { setLogoFile(null); setDraftConfig({ branding: { ...config.branding, logoPath: "", logoUrl: "" } }); }} />
          {selected && <IconInput value={selected.iconName} onChange={(iconName) => updateLayer(selected.id, { iconName })} />}
          <p className="text-xs text-muted-foreground">Select any icon layer in the tree to change its icon. Uploads are stored privately and are available only after the Admin-authorized upload succeeds.</p>
        </Card>}

        {section === "failed" && <Card className="space-y-3">
          <SectionTitle title="Six independent failure layouts" subtitle="Each preset keeps its own copy, icon, accent, layout, and editable layers." />
          {FAILURE_IDS.map((id) => <button key={id} type="button" aria-pressed={config.activeFailurePreset === id} onClick={() => { setDraftConfig({ activeFailurePreset: id }); setSelectedId(null); }} className={`w-full rounded-lg border px-3 py-2 text-left text-sm ${config.activeFailurePreset === id ? "border-primary bg-primary/5 text-primary" : "border-border"}`}>{config.failurePresets[id].label}</button>)}
          <TextInput label="Preset name" value={currentFailure.label} onChange={(label) => mutateConfig((current) => patchFailurePreset(current, current.activeFailurePreset, { label }))} />
          <TextInput label="Status title" value={currentFailure.statusTitle} onChange={(statusTitle) => mutateConfig((current) => patchFailurePreset(current, current.activeFailurePreset, { statusTitle }))} />
          <TextInput label="Failure reason" value={currentFailure.reason} onChange={(reason) => mutateConfig((current) => patchFailurePreset(current, current.activeFailurePreset, { reason }))} />
          <TextInput label="Retry direction" value={currentFailure.retryLabel} onChange={(retryLabel) => mutateConfig((current) => patchFailurePreset(current, current.activeFailurePreset, { retryLabel }))} />
          <TextInput label="Support direction" value={currentFailure.supportText} onChange={(supportText) => mutateConfig((current) => patchFailurePreset(current, current.activeFailurePreset, { supportText }))} />
          <label className="block text-xs text-muted-foreground">Layout<select aria-label="Failure layout" value={currentFailure.layout} onChange={(event) => mutateConfig((current) => patchFailurePreset(current, current.activeFailurePreset, { layout: event.target.value as typeof currentFailure.layout }))} className="mt-1 w-full rounded-md border border-input bg-background px-2 py-2 text-sm text-foreground">{["centered", "compact", "banner", "card", "steps", "support"].map((layout) => <option key={layout} value={layout}>{layout}</option>)}</select></label>
          <IconInput value={currentFailure.iconName} onChange={(iconName) => mutateConfig((current) => patchFailurePreset(current, current.activeFailurePreset, { iconName }))} />
          <ColorInput label="Failure accent" value={currentFailure.accentColor} onChange={(accentColor) => mutateConfig((current) => patchFailurePreset(current, current.activeFailurePreset, { accentColor }))} />
          <p className="text-xs text-muted-foreground">Displayed failure layouts do not change the transaction’s saved status or retry automatically.</p>
        </Card>}

        {section === "position-editor" && <Card className="space-y-3">
          <SectionTitle title="Component Position Editor" subtitle={selected ? `Adjust ${selected.label} without moving its parent.` : "Select an individual layer in the tree to edit its position."} />
          {selected && <div className="grid grid-cols-2 gap-2">{(["x", "y", "width", "height", "rotation", "margin", "padding"] as const).map((key) => <NumberInput key={key} label={key} value={selected[key]} min={key === "rotation" ? -180 : 0} max={key === "rotation" ? 180 : 100} onChange={(value) => updateLayer(selected.id, { [key]: value })} />)}</div>}
        </Card>}

        {section === "layer-manager" && <Card className="space-y-3">
          <SectionTitle title="Layer Manager" subtitle="Select layers in the tree, then group them; grouped layers move together and can be ungrouped later." />
          <TextInput label="Group name" value={groupName} onChange={setGroupName} />
          <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" disabled={groupSelection.length < 2} onClick={groupSelectedLayers}>Group selected ({groupSelection.length})</Button><Button type="button" variant="outline" disabled={!selectedId && groupSelection.length === 0} onClick={ungroupSelectedLayers}>Ungroup selected</Button></div>
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" disabled={!selected || isRequiredPaytmDisclosure(selected.id)} onClick={() => moveSelectedLayer("forward")}>Bring forward</Button>
            <Button type="button" variant="outline" disabled={!selected || isRequiredPaytmDisclosure(selected.id)} onClick={() => moveSelectedLayer("backward")}>Send backward</Button>
            <Button type="button" variant="outline" disabled={!selected || isRequiredPaytmDisclosure(selected.id)} onClick={() => moveSelectedLayer("front")}>Bring to front</Button>
            <Button type="button" variant="outline" disabled={!selected || isRequiredPaytmDisclosure(selected.id)} onClick={() => moveSelectedLayer("back")}>Send to back</Button>
            <Button type="button" variant="outline" disabled={!selected || isRequiredPaytmDisclosure(selected.id)} onClick={duplicateSelectedAsDecoration}>Duplicate as decoration</Button>
            <Button type="button" variant="outline" disabled={selected?.kind !== "decoration" || !selected.id.startsWith("custom.")} onClick={deleteSelectedDecoration}>Delete decoration</Button>
          </div>
          <p className="text-xs text-muted-foreground">Locked elements and required test disclosures cannot be grouped or moved.</p>
        </Card>}

        {selected && section !== "position-editor" && <Card className="space-y-3">
          <SectionTitle title="Selected element" subtitle={`Editing ${selected.label}; moving this layer never moves its parent.`} />
          <TextInput label="Layer name" value={selected.label} onChange={(label) => updateLayer(selected.id, { label })} />
          <TextInput label={selected.binding ? "Saved value (read-only)" : "Text / word"} value={selected.content} disabled={!!selected.binding || isRequiredPaytmDisclosure(selected.id)} onChange={(content) => updateLayer(selected.id, { content })} />
          {selected.binding && <p className="text-xs text-muted-foreground">This value is linked to the saved transaction or current account. The editor cannot change financial records.</p>}
          {isRequiredPaytmDisclosure(selected.id) && <p className="text-xs text-muted-foreground">Required test-payment disclosures stay visible and cannot be edited or hidden.</p>}
          <div className="grid grid-cols-2 gap-2">{(["x", "y", "width", "height", "rotation", "margin", "padding", "zIndex", "fontSize", "borderRadius", "borderWidth", "iconSize", "letterSpacing", "lineHeight", "maxWidth"] as const).map((key) => <NumberInput key={key} label={key} value={selected[key] ?? (key === "lineHeight" ? 1.2 : key === "maxWidth" ? 100 : 0)} disabled={isRequiredPaytmDisclosure(selected.id)} min={key === "rotation" ? -180 : key === "width" ? 4 : key === "height" ? 3 : key === "fontSize" ? 8 : key === "lineHeight" ? 0.7 : key === "letterSpacing" ? -2 : 0} max={key === "rotation" ? 180 : key === "borderWidth" ? 8 : key === "x" || key === "y" || key === "width" || key === "height" || key === "maxWidth" ? 100 : key === "fontSize" ? 44 : key === "iconSize" ? 72 : key === "lineHeight" ? 3 : key === "letterSpacing" ? 20 : 99} step={key === "lineHeight" || key === "letterSpacing" ? 0.1 : 1} onChange={(value) => updateLayer(selected.id, { [key]: value })} />)}</div>
          <label className="block text-xs text-muted-foreground">Element font<select aria-label="Element font" value={selected.fontKey} onChange={(event) => updateLayer(selected.id, { fontKey: event.target.value as PaytmLayer["fontKey"] })} className="mt-1 w-full rounded-md border border-input bg-background px-2 py-2 text-sm text-foreground">{FONT_CHOICES.map((font) => <option key={font} value={font}>{font}</option>)}</select></label>
          <label className="block text-xs text-muted-foreground">Font weight<select aria-label="Font weight" value={selected.fontWeight} onChange={(event) => updateLayer(selected.id, { fontWeight: Number(event.target.value) as PaytmLayer["fontWeight"] })} className="mt-1 w-full rounded-md border border-input bg-background px-2 py-2 text-sm text-foreground">{[400, 500, 600, 700, 800].map((weight) => <option key={weight} value={weight}>{weight}</option>)}</select></label>
          <div className="grid grid-cols-2 gap-2"><ColorInput label="Text color" value={selected.color} disabled={isRequiredPaytmDisclosure(selected.id)} onChange={(color) => updateLayer(selected.id, { color })} /><ColorInput label="Background" value={selected.backgroundColor === "transparent" ? "#ffffff" : selected.backgroundColor} disabled={isRequiredPaytmDisclosure(selected.id)} onChange={(backgroundColor) => updateLayer(selected.id, { backgroundColor })} /><ColorInput label="Border" value={selected.borderColor === "transparent" ? "#ffffff" : selected.borderColor} disabled={isRequiredPaytmDisclosure(selected.id)} onChange={(borderColor) => updateLayer(selected.id, { borderColor })} /></div>
          <label className="block text-xs text-muted-foreground">Alignment<select aria-label="Layer alignment" disabled={isRequiredPaytmDisclosure(selected.id)} value={selected.align} onChange={(event) => updateLayer(selected.id, { align: event.target.value as PaytmLayer["align"] })} className="mt-1 w-full rounded-md border border-input bg-background px-2 py-2 text-sm text-foreground">{["left", "center", "right"].map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
          <label className="block text-xs text-muted-foreground">Vertical alignment<select aria-label="Vertical alignment" disabled={isRequiredPaytmDisclosure(selected.id)} value={selected.verticalAlign ?? "top"} onChange={(event) => updateLayer(selected.id, { verticalAlign: event.target.value as PaytmLayer["verticalAlign"] })} className="mt-1 w-full rounded-md border border-input bg-background px-2 py-2 text-sm text-foreground">{["top", "center", "bottom"].map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
          <label className="flex items-center justify-between gap-3 text-xs text-muted-foreground"><span>Italic</span><input aria-label="Italic" type="checkbox" disabled={isRequiredPaytmDisclosure(selected.id)} checked={selected.italic === true} onChange={(event) => updateLayer(selected.id, { italic: event.target.checked })} className="h-4 w-4 accent-primary" /></label>
          <label className="block text-xs text-muted-foreground">Text wrapping<select aria-label="Text wrapping" disabled={isRequiredPaytmDisclosure(selected.id)} value={selected.textWrap ?? "wrap"} onChange={(event) => updateLayer(selected.id, { textWrap: event.target.value === "nowrap" ? "nowrap" : "wrap" })} className="mt-1 w-full rounded-md border border-input bg-background px-2 py-2 text-sm text-foreground"><option value="wrap">Wrap</option><option value="nowrap">No wrap</option></select></label>
          <label className="block text-xs text-muted-foreground">Shadow<select aria-label="Layer shadow" disabled={isRequiredPaytmDisclosure(selected.id)} value={selected.shadow} onChange={(event) => updateLayer(selected.id, { shadow: event.target.value as PaytmLayer["shadow"] })} className="mt-1 w-full rounded-md border border-input bg-background px-2 py-2 text-sm text-foreground">{["none", "soft", "medium", "strong"].map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
          <IconInput value={selected.iconName} onChange={(iconName) => updateLayer(selected.id, { iconName })} />
          <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" size="icon" aria-label="Move layer forward" disabled={isRequiredPaytmDisclosure(selected.id)} onClick={() => moveSelectedLayer("forward")}><MoveUp className="h-4 w-4" /></Button><Button type="button" variant="outline" size="icon" aria-label="Move layer backward" disabled={isRequiredPaytmDisclosure(selected.id)} onClick={() => moveSelectedLayer("backward")}><MoveDown className="h-4 w-4" /></Button><Button type="button" variant="outline" disabled={isRequiredPaytmDisclosure(selected.id)} onClick={() => updateLayer(selected.id, { locked: !selected.locked })}><LockKeyhole className="h-4 w-4" />{isRequiredPaytmDisclosure(selected.id) ? "Required" : selected.locked ? "Unlock" : "Lock"}</Button><Button type="button" variant="outline" disabled={isRequiredPaytmDisclosure(selected.id)} onClick={() => updateLayer(selected.id, { visible: !selected.visible })}>{selected.visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}{isRequiredPaytmDisclosure(selected.id) ? "Always visible" : selected.visible ? "Hide" : "Show"}</Button></div>
        </Card>}

        {section === "navigation" && <Card className="space-y-3">
          <SectionTitle title="Navigation labels" subtitle="Routes stay connected to the existing app." />
          {config.navigation.map((item) => {
            const layer = config.screens.navigation.find((entry) => entry.id === `nav.${item.id}`);
            return <div key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2"><TextInput label={`${item.id} label`} value={layer?.content ?? item.label} onChange={(content) => updateLayer(`nav.${item.id}`, { content })} /><IconInput compact value={layer?.iconName ?? item.iconName} onChange={(iconName) => updateLayer(`nav.${item.id}`, { iconName })} /></div>;
          })}
        </Card>}
      </aside>
    </div>
    <DesignerSaveBar dirty={dirty} saving={saving} canUndo={history.past.length > 0} canRedo={history.future.length > 0} onSave={() => void save(false)} onDiscard={discardChanges} onUndo={undo} onRedo={redo} />
  </div>;
}

function patchFailurePreset(config: PaytmConfig, id: PaytmFailurePresetId, patch: Partial<PaytmConfig["failurePresets"][PaytmFailurePresetId]>) {
  const preset = config.failurePresets[id];
  const next = { ...preset, ...patch };
  let layers = patch.layout && patch.layout !== preset.layout
    ? reflowPaytmFailureLayers(preset.layers, patch.layout, next.accentColor)
    : preset.layers;
  layers = layers.map((layer) => ({
    ...layer,
    ...(patch.statusTitle !== undefined && layer.id === "failure.title" ? { content: patch.statusTitle } : {}),
    ...(patch.reason !== undefined && layer.id === "failure.reason" ? { content: patch.reason } : {}),
    ...(patch.retryLabel !== undefined && layer.id === "failure.retry" ? { content: patch.retryLabel } : {}),
    ...(patch.supportText !== undefined && layer.id === "failure.support" ? { content: patch.supportText } : {}),
    ...(patch.iconName !== undefined && layer.id === "failure.icon" ? { iconName: patch.iconName } : {}),
    ...(patch.accentColor !== undefined && layer.id === "failure.icon" ? { color: patch.accentColor } : {}),
    ...(patch.accentColor !== undefined && layer.id === "failure.reason" && (next.layout === "card" || next.layout === "support") ? { borderColor: patch.accentColor } : {}),
    ...(patch.accentColor !== undefined && layer.id === "failure.title" && next.layout === "banner" ? { backgroundColor: patch.accentColor } : {}),
  }));
  return { ...config, failurePresets: { ...config.failurePresets, [id]: { ...next, layers } } };
}

function TextInput({ label, value, placeholder, disabled, onChange }: { label: string; value: string; placeholder?: string; disabled?: boolean; onChange: (value: string) => void }) {
  return <label className="block text-xs text-muted-foreground">{label}<input value={value} placeholder={placeholder} disabled={disabled} onChange={(event) => onChange(event.target.value)} className="mt-1 w-full rounded-md border border-input bg-background px-2 py-2 text-sm text-foreground disabled:opacity-60" /></label>;
}

function NumberInput({ label, value, min, max, step = 1, disabled, onChange }: { label: string; value: number; min: number; max: number; step?: number; disabled?: boolean; onChange: (value: number) => void }) {
  return <label className="block text-xs capitalize text-muted-foreground">{label}<input type="number" value={value} min={min} max={max} step={step} disabled={disabled} onChange={(event) => onChange(Math.max(min, Math.min(max, Number(event.target.value) || min)))} className="mt-1 w-full rounded-md border border-input bg-background px-2 py-2 text-sm text-foreground disabled:opacity-60" /></label>;
}

function ColorInput({ label, value, disabled, onChange }: { label: string; value: string; disabled?: boolean; onChange: (value: string) => void }) {
  return <label className="flex items-center justify-between gap-2 text-xs capitalize text-muted-foreground">{label}<input type="color" value={value.startsWith("#") && value.length === 7 ? value : "#ffffff"} disabled={disabled} onChange={(event) => onChange(event.target.value)} className="h-9 w-12 rounded border border-input bg-background p-1 disabled:opacity-60" /></label>;
}

function IconInput({ value, onChange, compact = false }: { value: string; onChange: (value: string) => void; compact?: boolean }) {
  return <label className="block text-xs text-muted-foreground">Icon<select aria-label="Icon" value={value} onChange={(event) => onChange(event.target.value)} className={`${compact ? "mt-1" : "mt-1 w-full"} rounded-md border border-input bg-background px-2 py-2 text-sm text-foreground`}>{ICON_CHOICES.map((icon) => <option key={icon} value={icon}>{icon}</option>)}</select></label>;
}

function LogoUpload({ logoUrl, onPick, onClear }: { logoUrl: string; onPick: (event: ChangeEvent<HTMLInputElement>) => void; onClear: () => void }) {
  return <div className="space-y-2 rounded-lg border border-dashed border-border p-3"><div className="flex min-h-16 items-center gap-3">{logoUrl ? <img src={logoUrl} alt="PAYTM interface logo preview" className="h-12 w-12 rounded-md object-contain" /> : <span className="grid h-12 w-12 place-items-center rounded-md bg-muted text-sm font-semibold">Logo</span>}<p className="text-xs text-muted-foreground">Upload your own logo. PNG, JPEG, or WebP; up to 2 MB.</p></div><div className="flex gap-2"><label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-xs font-medium text-foreground"><Upload className="h-4 w-4" />Choose logo<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={onPick} /></label>{logoUrl && <Button type="button" variant="outline" size="sm" onClick={onClear}>Remove</Button>}</div></div>;
}