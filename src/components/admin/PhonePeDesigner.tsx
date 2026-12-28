import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { RotateCcw, Upload, MoveUp, MoveDown, Smartphone, Lock, Eye, Copy, Trash2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PhonePeBottomNav, PhonePeEditorProvider, PhonePeFailureResult, PhonePeHome, PhonePeHistory, PhonePeReceiptPreview, PhonePeTransactionView } from "@/components/upi/PhonePeInterface";
import { applySavedSettings, applySettingsRecord, DEFAULT_PHONE_PE_CONFIG, isAllowedPhonePePoweredByImage, normalizePhonePeConfig, useAppSettings, type AppSettings, type PhonePeAction, type PhonePeConfig, type PhonePePromo, type PhonePeSectionId } from "@/lib/app-settings";
import { adminCreateBrandAssetUpload, adminDeletePhonePePoweredByImage, adminSaveAllSettings } from "@/lib/admin.functions";
import { supabase } from "@/integrations/supabase/client";
import { splitForSave } from "@/components/admin/AppearanceManager";
import { DEFAULT_TRANSACTION_INTERFACE } from "@/lib/transaction-interface";
import { Card, SectionTitle } from "@/components/admin/ui";
import { DesignerSaveBar } from "@/components/admin/DesignerSaveBar";
import { recordDesignerSnapshot, redoDesignerSnapshot, undoDesignerSnapshot, type DesignerHistory } from "@/lib/designer-history";
import { fileToCompressedDataUrl } from "@/lib/image-compress";
import { isRequiredPhonePeDisclosure, PHONE_PE_EDITOR_LAYERS, PHONE_PE_EDITOR_VIEWPORTS, resolvePhonePeEditorElement, setPhonePeEditorElement, type PhonePeEditorElement, type PhonePeEditorLayer, type PhonePeEditorScreen, type PhonePeEditorViewport } from "@/lib/phone-pe-visual-editor";
import { PHONE_PE_FAILURE_LABELS, type PhonePeFailureConfig } from "@/lib/phone-pe-failure";
import { FAILED_ICONS, FAILED_TRXN_INT_PRESETS, FAILED_TRXN_INT_VISIBILITY, FONT_STACKS, type FailedTrxnIntPreset } from "@/lib/trxn-int";

type PhonePePane = PhonePeSectionId | "colors" | "assets" | "advanced" | "failures" | "layer-manager";

const PANES: Array<{ id: PhonePePane; label: string }> = [
  { id: "home", label: "Home" }, { id: "history", label: "History" }, { id: "details", label: "Details" },
  { id: "success", label: "Success" }, { id: "receipt", label: "Receipt" }, { id: "navigation", label: "Navigation" },
  { id: "failures", label: "TRXN INT failures" },
  { id: "layer-manager", label: "Layer manager" },
  { id: "colors", label: "Colors & type" }, { id: "assets", label: "Assets & media" }, { id: "advanced", label: "Advanced" },
];

const COLOR_CHOICES = ["#5f259f", "#673ab7", "#7b1fa2", "#4527a0", "#3949ab", "#1e88e5", "#00897b", "#2e7d32", "#558b2f", "#c0a000", "#ef6c00", "#d84315", "#c62828", "#ad1457", "#37474f"];
const PREVIEW_TRANSACTION: import("@/lib/upi-store").Transaction = { id: "phone-pe-preview-only", amount: 20_000, type: "sent", status: "success", beneficiaryName: "Medikonda Anish", accountNumber: "3902", bankId: "", bankName: "Andhra Bank", utr: "DEMO-REFERENCE", txnId: "T2612222033373019547727", fromAccountMasked: "XXXX 9460", fromBankName: "Preview source bank", createdAt: 1_797_951_780_000 };
const PREVIEW_FAILED_TRANSACTION: import("@/lib/upi-store").Transaction = { ...PREVIEW_TRANSACTION, id: "phone-pe-failure-preview-only", status: "failed", txnId: "T6491830467720591148325", utr: "", note: "Sample only: recipient bank did not respond." };
const PREVIEW_HISTORY_TRANSACTIONS: import("@/lib/upi-store").Transaction[] = [
  PREVIEW_TRANSACTION,
  { ...PREVIEW_TRANSACTION, id: "phone-pe-received-preview-only", amount: 875, type: "received", beneficiaryName: "Preview payer", bankName: "Preview recipient bank", txnId: "T4183027650914582374168", fromBankName: "Preview incoming bank", fromAccountMasked: "XXXX 1234", createdAt: 1_798_761_600_000 },
  PREVIEW_FAILED_TRANSACTION,
  { ...PREVIEW_TRANSACTION, id: "phone-pe-pending-preview-only", amount: 16000, type: "received", status: "pending", beneficiaryName: "Pending preview recipient", txnId: "T9075261432086709453158", note: "Sample only: pending test status.", createdAt: 1_798_675_200_000 },
  { ...PREVIEW_TRANSACTION, id: "phone-pe-processing-preview-only", amount: 500, status: "processing", beneficiaryName: "Processing preview recipient", txnId: "T5839402176670312859046", note: "Sample only: processing test status.", createdAt: 1_798_588_800_000 },
  { ...PREVIEW_TRANSACTION, id: "phone-pe-incomplete-preview-only", amount: 250, type: "received", status: "incomplete", beneficiaryName: "Incomplete preview recipient", txnId: "T7924603185702364910583", note: "Sample only: incomplete test status.", createdAt: 1_798_502_400_000 },
];
type PhonePeDraftSnapshot = Pick<AppSettings, "phonePeConfig" | "phonePePresetAvailable" | "uiPreset" | "transactionInterface">;
export function PhonePeDesigner() {
  const saved = useAppSettings();
  const save = useServerFn(adminSaveAllSettings);
  const preparePoweredByUpload = useServerFn(adminCreateBrandAssetUpload);
  const deletePoweredByImage = useServerFn(adminDeletePhonePePoweredByImage);
  const [draft, setDraft] = useState(saved);
  const [pane, setPane] = useState<PhonePePane>("home");
  const [preview, setPreview] = useState<PhonePeEditorScreen>("home");
  const [viewport, setViewport] = useState<PhonePeEditorViewport>("standardMobile");
  const [zoom, setZoom] = useState(100);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [layerQuery, setLayerQuery] = useState("");
  const [groupSelection, setGroupSelection] = useState<string[]>([]);
  const [groupName, setGroupName] = useState("group-one");
  const [history, setHistory] = useState<DesignerHistory<PhonePeDraftSnapshot>>({ past: [], future: [] });
  const [guide, setGuide] = useState({ x: false, y: false });
  const [saving, setSaving] = useState(false);
  const [poweredByImageFile, setPoweredByImageFile] = useState<File | null>(null);
  const poweredByImagePreviewUrl = useObjectUrl(poweredByImageFile);
  const pointerEdit = useRef(false);
  const config = draft.phonePeConfig;
  const snapshot = (): PhonePeDraftSnapshot => ({ phonePeConfig: draft.phonePeConfig, phonePePresetAvailable: draft.phonePePresetAvailable, uiPreset: draft.uiPreset, transactionInterface: draft.transactionInterface });
  const dirty = useMemo(() => JSON.stringify(draft.phonePeConfig) !== JSON.stringify(saved.phonePeConfig) || draft.phonePePresetAvailable !== saved.phonePePresetAvailable || draft.uiPreset !== saved.uiPreset || draft.transactionInterface !== saved.transactionInterface || poweredByImageFile !== null, [draft.phonePeConfig, draft.phonePePresetAvailable, draft.transactionInterface, draft.uiPreset, poweredByImageFile, saved.phonePeConfig, saved.phonePePresetAvailable, saved.transactionInterface, saved.uiPreset]);

  useEffect(() => {
    if (!dirty) setDraft(saved);
    // The draft intentionally stays independent while it has unsaved PHONE PE changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved]);

  const recordChange = () => setHistory((current) => recordDesignerSnapshot(current, snapshot()));
  const pickPoweredByImage = (file?: File) => {
    if (!file) return;
    if (!isAllowedPhonePePoweredByImage(file)) {
      const validType = ["image/png", "image/jpeg", "image/webp"].includes(file.type);
      toast.error(validType ? "Choose an image smaller than 2 MB." : "Choose a PNG, JPG, JPEG, or WebP image.");
      return;
    }
    setPoweredByImageFile(file);
  };
  const removePoweredByImage = () => {
    recordChange();
    setPoweredByImageFile(null);
    setDraft((current) => ({
      ...current,
      phonePePoweredByImageUrl: "",
      phonePeConfig: {
        ...current.phonePeConfig,
        receipt: { ...current.phonePeConfig.receipt, poweredByImagePath: "" },
      },
    }));
  };
  const uploadPoweredByImage = async (file: File) => {
    const upload = await preparePoweredByUpload({ data: { kind: "phonepe-powered-by", contentType: file.type, size: file.size } });
    const bucket = supabase.storage.from("app-branding");
    const { error: uploadError } = await bucket.uploadToSignedUrl(upload.path, upload.token, file, { contentType: file.type, cacheControl: "604800" });
    if (uploadError) {
      await deletePoweredByImage({ data: { path: upload.path } }).catch(() => undefined);
      throw new Error("Could not upload the selected image.");
    }
    const { data, error } = await bucket.createSignedUrl(upload.path, 60 * 60 * 24 * 7);
    if (error || !data?.signedUrl) {
      await deletePoweredByImage({ data: { path: upload.path } }).catch(() => undefined);
      throw new Error("The uploaded image could not be opened.");
    }
    return { path: upload.path, url: data.signedUrl };
  };
  const beginPointerEdit = () => {
    if (pointerEdit.current) return;
    recordChange();
    pointerEdit.current = true;
  };
  const endPointerEdit = () => { pointerEdit.current = false; };
  const patchConfig = (patch: Partial<PhonePeConfig>) => {
    recordChange();
    setDraft((current) => ({ ...current, phonePeConfig: { ...current.phonePeConfig, ...patch } }));
  };
  const patchNested = <K extends "sections" | "homeContent" | "history" | "colors" | "typography" | "layout" | "copy" | "receipt">(key: K, patch: Partial<PhonePeConfig[K]>) => {
    recordChange();
    setDraft((current) => ({ ...current, phonePeConfig: { ...current.phonePeConfig, [key]: { ...(current.phonePeConfig[key] as object), ...patch } } }));
  };
  const updateAction = (id: string, patch: Partial<PhonePeAction>) => patchConfig({ actions: config.actions.map((action) => action.id === id ? { ...action, ...patch } : action) });
  const updatePromo = (id: string, patch: Partial<PhonePePromo>) => patchConfig({ promos: config.promos.map((promo) => promo.id === id ? { ...promo, ...patch } : promo) });
  const updateEditorElement = (id: string, patch: Partial<PhonePeEditorElement>) => {
    const target = resolvePhonePeEditorElement(config.editor, preview, id, viewport);
    const onlyUnlock = Object.keys(patch).length === 1 && Object.prototype.hasOwnProperty.call(patch, "locked");
    if (isRequiredPhonePeDisclosure(id) || (target.locked && !onlyUnlock)) return;
    if (!pointerEdit.current) recordChange();
    const sourceElement = resolvePhonePeEditorElement(config.editor, preview, id, viewport);
    const groupId = sourceElement.groupId;
    const deltaX = typeof patch.x === "number" ? patch.x - (sourceElement.x ?? 0) : 0;
    const deltaY = typeof patch.y === "number" ? patch.y - (sourceElement.y ?? 0) : 0;
    const groupedIds = groupId && (deltaX !== 0 || deltaY !== 0)
      ? [...PHONE_PE_EDITOR_LAYERS[preview], ...(preview === "home" ? config.actions.flatMap((action) => [{ id: `home.action.${action.id}.icon`, label: `${action.label} icon`, kind: "content" as const }, { id: `home.action.${action.id}.label`, label: `${action.label} label`, kind: "text" as const }]) : [])].flatMap((layer) => {
        const duplicateCount = resolvePhonePeEditorElement(config.editor, preview, layer.id, viewport).duplicateCount ?? 0;
        return [layer.id, ...Array.from({ length: Math.min(5, duplicateCount) }, (_, index) => `${layer.id}--copy-${index + 1}`)];
      }).filter((candidateId) => candidateId !== id && resolvePhonePeEditorElement(config.editor, preview, candidateId, viewport).groupId === groupId)
      : [];
    setDraft((current) => {
      let editor = setPhonePeEditorElement(current.phonePeConfig.editor, preview, id, patch, viewport);
      for (const candidateId of groupedIds) {
        const member = resolvePhonePeEditorElement(current.phonePeConfig.editor, preview, candidateId, viewport);
        if (member.locked) continue;
        editor = setPhonePeEditorElement(editor, preview, candidateId, {
          x: (member.x ?? 0) + deltaX,
          y: (member.y ?? 0) + deltaY,
          ...(patch.xUnit ? { xUnit: patch.xUnit } : {}),
          ...(patch.yUnit ? { yUnit: patch.yUnit } : {}),
        }, viewport);
      }
      return { ...current, phonePeConfig: { ...current.phonePeConfig, editor } };
    });
  };
  const actionLayers: PhonePeEditorLayer[] = preview === "home" ? config.actions.flatMap((action) => [
    { id: `home.action.${action.id}.icon`, label: `${action.label} icon`, kind: "content" },
    { id: `home.action.${action.id}.label`, label: `${action.label} label`, kind: "text" },
  ]) : [];
  const registeredLayers: PhonePeEditorLayer[] = pane === "failures" ? [] : [...PHONE_PE_EDITOR_LAYERS[preview], ...actionLayers];
  const layerEntries = registeredLayers.flatMap((layer) => {
    const count = resolvePhonePeEditorElement(config.editor, preview, layer.id, viewport).duplicateCount ?? 0;
    return [layer, ...Array.from({ length: Math.min(5, count) }, (_, index) => ({ ...layer, id: `${layer.id}--copy-${index + 1}`, label: `${layer.label} copy ${index + 1}` }))];
  });
  const selectedElement = selectedId ? resolvePhonePeEditorElement(config.editor, preview, selectedId, viewport) : {};
  const selectedLayer = selectedId ? layerEntries.find((layer) => layer.id === selectedId) : undefined;
  const groupSelectedLayers = () => {
    const safeGroupName = groupName.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);
    if (groupSelection.length < 2 || !safeGroupName) return;
    recordChange();
    setDraft((current) => {
      let editor = current.phonePeConfig.editor;
      for (const id of groupSelection) {
        const element = resolvePhonePeEditorElement(editor, preview, id, viewport);
        if (!element.locked) editor = setPhonePeEditorElement(editor, preview, id, { groupId: safeGroupName }, viewport);
      }
      return { ...current, phonePeConfig: { ...current.phonePeConfig, editor } };
    });
    setGroupSelection([]);
  };
  const ungroupSelectedLayers = () => {
    const selectedGroup = selectedElement.groupId;
    const ids = groupSelection.length ? groupSelection : selectedGroup ? layerEntries.filter((layer) => resolvePhonePeEditorElement(config.editor, preview, layer.id, viewport).groupId === selectedGroup).map((layer) => layer.id) : selectedId ? [selectedId] : [];
    if (!ids.length) return;
    recordChange();
    setDraft((current) => {
      let editor = current.phonePeConfig.editor;
      for (const id of ids) editor = setPhonePeEditorElement(editor, preview, id, { groupId: "" }, viewport);
      return { ...current, phonePeConfig: { ...current.phonePeConfig, editor } };
    });
    setGroupSelection([]);
  };
  const restoreSnapshot = (value: PhonePeDraftSnapshot) => setDraft((current) => ({ ...current, ...value }));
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
  const resetCurrentScreen = () => {
    recordChange();
    setDraft((current) => {
    const editor = current.phonePeConfig.editor;
    const overrides = { ...editor.overrides };
    if (overrides[viewport]) {
      const viewportMap = { ...overrides[viewport] };
      delete viewportMap[preview];
      overrides[viewport] = viewportMap;
    }
    return { ...current, phonePeConfig: { ...current.phonePeConfig, editor: { ...editor, elements: { ...editor.elements, [preview]: {} }, overrides } } };
    });
  };

  const saveChanges = async (source: typeof draft = draft) => {
    setSaving(true);
    const oldImagePath = saved.phonePeConfig.receipt.poweredByImagePath;
    let nextImagePath = source.phonePeConfig.receipt.poweredByImagePath;
    let nextImageUrl = source.phonePePoweredByImageUrl;
    try {
      const normalized = normalizePhonePeConfig(source.phonePeConfig);
      let next = { ...source, phonePeConfig: normalized };
      if (poweredByImageFile) {
        const uploaded = await uploadPoweredByImage(poweredByImageFile);
        nextImagePath = uploaded.path;
        nextImageUrl = uploaded.url;
        next = {
          ...next,
          phonePePoweredByImageUrl: uploaded.url,
          phonePeConfig: {
            ...next.phonePeConfig,
            receipt: { ...next.phonePeConfig.receipt, poweredByImagePath: uploaded.path },
          },
        };
      } else {
        nextImagePath = normalized.receipt.poweredByImagePath;
        nextImageUrl = nextImagePath ? source.phonePePoweredByImageUrl : "";
        next = { ...next, phonePePoweredByImageUrl: nextImageUrl };
      }
      const result = await save({ data: splitForSave(next, saved) });
      if (!result) throw new Error("The settings update was not returned.");
      const published = applySettingsRecord(result);
      const savedSettings = { ...published, phonePePoweredByImageUrl: nextImageUrl };
      applySavedSettings(savedSettings);
      setDraft(savedSettings);
      setPoweredByImageFile(null);
      setHistory({ past: [], future: [] });
      if (oldImagePath && oldImagePath !== nextImagePath) {
        try {
          await deletePoweredByImage({ data: { path: oldImagePath } });
        } catch {
          toast.error("Settings saved, but the previous image could not be removed from storage.");
        }
      }
      toast.success("PHONE PE settings saved");
    } catch (error) {
      toast.error(`Could not save PHONE PE settings: ${error instanceof Error ? error.message : "Please try again."}`);
    } finally {
      setSaving(false);
    }
  };

  const activateInterface = () => {
    const next = { ...draft, uiPreset: "phone-pe", phonePeConfig: { ...config, enabled: true } };
    setDraft(next);
    void saveChanges(next);
  };

  const resetToDefault = () => {
    const next = { ...draft, uiPreset: "classic", transactionInterface: DEFAULT_TRANSACTION_INTERFACE };
    setDraft(next);
    void saveChanges(next);
  };

  const reset = () => {
    recordChange();
    setPoweredByImageFile(null);
    setDraft((current) => ({ ...current, phonePeConfig: DEFAULT_PHONE_PE_CONFIG, phonePePresetAvailable: true }));
  };
  const discardChanges = () => {
    setPoweredByImageFile(null);
    setDraft((current) => ({ ...current, phonePeConfig: saved.phonePeConfig, phonePePoweredByImageUrl: saved.phonePePoweredByImageUrl, phonePePresetAvailable: saved.phonePePresetAvailable, uiPreset: saved.uiPreset, transactionInterface: saved.transactionInterface }));
    setHistory({ past: [], future: [] });
    toast.info("PHONE PE draft discarded");
  };

  const activeTxn = PREVIEW_TRANSACTION;
  const poweredByImageUrl = poweredByImagePreviewUrl || (config.receipt.poweredByImagePath ? draft.phonePePoweredByImageUrl : "");
  const previewSettings = { ...draft, phonePePoweredByImageUrl: poweredByImageUrl };
  const renderPreview = () => {
    if (pane === "failures") {
      const failureSettings = {
        ...draft,
        trxnInt: {
          ...draft.trxnInt,
          enabled: true,
          activeFailed: config.failure.active,
          failedPresets: config.failure.presets,
        },
      };
      return <PhonePeFailureResult txn={PREVIEW_FAILED_TRANSACTION} settings={failureSettings} previewMode />;
    }
    if (preview === "home") return <PhonePeHome settings={previewSettings} recentTransaction={PREVIEW_TRANSACTION} previewMode />;
    if (preview === "history") return <PhonePeHistory settings={previewSettings} txns={PREVIEW_HISTORY_TRANSACTIONS} previewMode />;
    if (preview === "receipt") return <PhonePeReceiptPreview settings={previewSettings} txn={activeTxn} previewMode />;
    if (preview === "navigation") return <PhonePeBottomNav settings={previewSettings} previewMode />;
    return <PhonePeTransactionView settings={previewSettings} txn={activeTxn} mode={preview === "details" ? "details" : "success"} previewMode />;
  };
  const editorValue = { config: config.editor, screen: preview, viewport, selectedId, editable: true, onSelect: setSelectedId, onChange: updateEditorElement, onGuideChange: setGuide, onGestureStart: beginPointerEdit, onGestureEnd: endPointerEdit };

  return <div className="space-y-4 pb-10">
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <SectionTitle title="PHONE PE — Complete Interface Designer" subtitle="Independent settings and previews. Transactions remain in the existing account history." />
        <div className="flex shrink-0 gap-2">
          <Button type="button" variant="outline" onClick={() => void resetToDefault()} disabled={saving}><RotateCcw className="h-4 w-4" />Reset to Default</Button>
          <Button type="button" variant="outline" onClick={reset} disabled={saving}>Reset PHONE PE design</Button>
          <Button type="button" onClick={activateInterface} disabled={saving || (saved.uiPreset === "phone-pe" && saved.phonePeConfig.enabled && !dirty)}>Activate Interface</Button>
        </div>
      </div>
      <label className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3 text-sm"><span>PHONE PE available in interface choices</span><input type="checkbox" checked={draft.phonePePresetAvailable} onChange={(event) => { recordChange(); setDraft((current) => ({ ...current, phonePePresetAvailable: event.target.checked, uiPreset: !event.target.checked && current.uiPreset === "phone-pe" ? "classic" : current.uiPreset })); }} className="h-4 w-4 accent-primary" /></label>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
        <div><p className="text-sm font-medium">Customer interface</p><p className="text-xs text-muted-foreground">Preview is local until you activate the interface.</p></div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant={draft.uiPreset === "phone-pe" ? "default" : "outline"} onClick={() => { recordChange(); setDraft((current) => ({ ...current, uiPreset: "phone-pe", phonePeConfig: { ...current.phonePeConfig, enabled: true } })); }}>Preview PHONE PE</Button>
          <span className="self-center text-xs text-muted-foreground">Saved: {saved.uiPreset === "phone-pe" && saved.phonePeConfig.enabled ? "PHONE PE" : saved.uiPreset}</span>
        </div>
      </div>
      <label className="mt-3 flex items-center justify-between gap-3 text-sm"><span>Enable PHONE PE screens</span><input type="checkbox" checked={config.enabled} onChange={(event) => patchConfig({ enabled: event.target.checked })} className="h-4 w-4 accent-primary" /></label>
    </Card>

    <div className="grid items-start gap-4 xl:grid-cols-[minmax(190px,0.65fr)_minmax(320px,1fr)_minmax(300px,0.9fr)]">
      <aside className="space-y-4 xl:sticky xl:top-4">
        <Card className="space-y-3">
      <SectionTitle title="Screens & layers" subtitle="Select an item from the layers list or directly on the live preview." />
          <nav aria-label="PHONE PE designer sections" className="grid grid-cols-2 gap-1">{PANES.map((item) => <Button key={item.id} type="button" size="sm" variant={pane === item.id ? "default" : "ghost"} onClick={() => { setPane(item.id); setSelectedId(null); }} className="h-auto min-h-9 justify-start whitespace-normal px-2 text-left text-xs">{item.label}</Button>)}</nav>
          {pane !== "failures" && <>
            <label className="block text-xs text-muted-foreground">Search elements<input aria-label="Search elements" value={layerQuery} onChange={(event) => setLayerQuery(event.target.value)} placeholder="Find a layer" className="mt-1 w-full rounded-md border border-input bg-background px-2 py-2 text-sm text-foreground" /></label>
            <div className="max-h-[55dvh] space-y-1 overflow-y-auto border-y border-border py-2" role="tree" aria-label="PHONE PE element tree">{layerEntries.filter((layer) => layer.label.toLowerCase().includes(layerQuery.toLowerCase())).map((layer) => {
                const element = resolvePhonePeEditorElement(config.editor, preview, layer.id, viewport);
                const required = isRequiredPhonePeDisclosure(layer.id);
              return <div key={layer.id} className={`flex items-center gap-1 rounded-sm px-1 ${selectedId === layer.id ? "bg-primary/10 text-primary" : "hover:bg-muted"}`}>
                <input type="checkbox" aria-label={`Select ${element.label ?? layer.label} for grouping`} checked={groupSelection.includes(layer.id)} disabled={required || element.locked || layer.movable === false} onChange={(event) => setGroupSelection((current) => event.target.checked ? [...new Set([...current, layer.id])] : current.filter((id) => id !== layer.id))} className="shrink-0" />
                <button type="button" role="treeitem" aria-selected={selectedId === layer.id} onClick={() => setSelectedId(layer.id)} className="min-w-0 flex-1 truncate px-1 py-2 text-left text-xs">{element.label ?? layer.label}</button>
                <Button type="button" variant="ghost" size="icon" aria-label={`${element.visible === false ? "Show" : "Hide"} ${element.label ?? layer.label}`} disabled={required || element.locked} onClick={() => updateEditorElement(layer.id, { visible: element.visible === false })} className="h-8 w-8 shrink-0"><Eye className="h-3.5 w-3.5" /></Button>
                <Button type="button" variant="ghost" size="icon" aria-label={`${element.locked ? "Unlock" : "Lock"} ${element.label ?? layer.label}`} disabled={required} onClick={() => updateEditorElement(layer.id, { locked: !element.locked })} className="h-8 w-8 shrink-0"><Lock className="h-3.5 w-3.5" /></Button>
              </div>;
            })}</div>
          </>}
        </Card>
      </aside>

      <main className="min-w-0 xl:sticky xl:top-4">
        <Card className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="inline-flex items-center gap-2 text-sm font-semibold"><Smartphone className="h-4 w-4" />Live preview</h3><span className="text-[10px] text-muted-foreground">PHONE PE only</span></div>
          <div className="flex gap-1 overflow-x-auto">{PHONE_PE_EDITOR_VIEWPORTS.map((size) => <Button key={size} type="button" size="sm" variant={viewport === size ? "default" : "ghost"} onClick={() => setViewport(size)} className="shrink-0 px-2 text-xs">{size.replace(/([A-Z])/g, " $1")}</Button>)}</div>
          <div className="flex items-center justify-end gap-2"><span className="text-xs text-muted-foreground">Preview zoom {zoom}%</span><Button type="button" size="sm" variant="outline" aria-label="Zoom out" disabled={zoom <= 60} onClick={() => setZoom((value) => Math.max(60, value - 10))}>−</Button><Button type="button" size="sm" variant="outline" aria-label="Zoom in" disabled={zoom >= 140} onClick={() => setZoom((value) => Math.min(140, value + 10))}>+</Button><Button type="button" size="sm" variant="ghost" onClick={() => setZoom(100)}>Reset</Button></div>
          {pane !== "failures" && <div className="no-scrollbar flex gap-1 overflow-x-auto">{(["home", "history", "details", "success", "receipt", "navigation"] as const).map((view) => <Button key={view} type="button" size="sm" variant={preview === view ? "default" : "ghost"} onClick={() => { setPreview(view); setSelectedId(null); }} className="shrink-0 px-2 text-xs">{view === "details" ? "Details" : view === "success" ? "Success" : view[0].toUpperCase() + view.slice(1)}</Button>)}</div>}
          <div className="flex gap-2"><Button type="button" variant="outline" size="sm" onClick={resetCurrentScreen}><RotateCcw className="h-4 w-4" />Reset screen</Button></div>
          <div className="relative mx-auto h-[min(74dvh,740px)] min-h-[500px] max-h-[740px] w-full overflow-auto rounded-[1.5rem] border-4 border-foreground/80 bg-background shadow-card">
            <PhonePeEditorProvider value={editorValue}><div className="min-h-full" style={{ transform: `scale(${zoom / 100})`, transformOrigin: "top center" }}>{renderPreview()}</div></PhonePeEditorProvider>
            {(guide.x || guide.y) && <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${guide.x ? "border-x-2 border-dashed border-primary" : ""} ${guide.y ? "border-y-2 border-dashed border-primary" : ""}`} />}
          </div>
          <p className="text-center text-[11px] text-muted-foreground">Preview uses fixed sample transactions; saved customer records are never read or changed.</p>
        </Card>
      </main>

      <aside className="min-w-0 space-y-4">
        {pane !== "failures" && <Card className="space-y-3">
          <SectionTitle title="Selected element" subtitle={selectedId ? `Editing ${registeredLayers.find((layer) => layer.id === selectedId)?.label ?? selectedId}` : "Select an item from the element tree or preview."} />
          <label className="block text-xs text-muted-foreground">Layer name<input aria-label="Layer name" value={selectedElement.label ?? ""} disabled={!selectedId || selectedElement.locked || (!!selectedId && isRequiredPhonePeDisclosure(selectedId))} onChange={(event) => selectedId && updateEditorElement(selectedId, { label: event.target.value })} className="mt-1 w-full rounded-md border border-input bg-background px-2 py-2 text-sm text-foreground" /></label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{(["x", "y", "width", "height", "margin", "padding", "rotation", "zIndex", "fontSize", "fontWeight", "borderRadius", "letterSpacing", "lineHeight", "maxWidth"] as const).map((key) => <label key={key} className="block text-xs capitalize text-muted-foreground">{key}<input aria-label={key} type="number" value={selectedElement[key] ?? ""} disabled={!selectedId || selectedElement.locked || (!!selectedId && isRequiredPhonePeDisclosure(selectedId)) || (selectedLayer?.movable === false && (key === "x" || key === "y"))} onChange={(event) => selectedId && updateEditorElement(selectedId, { [key]: event.target.value === "" ? undefined : Number(event.target.value) })} className="mt-1 w-full rounded-md border border-input bg-background px-2 py-2 text-sm text-foreground" /></label>)}</div>
          <div className="grid gap-2 sm:grid-cols-2"><SelectField label="Horizontal position unit" value={selectedElement.xUnit ?? "px"} choices={[["px", "Pixels"], ["%", "Percent"]]} onChange={(xUnit) => selectedId && updateEditorElement(selectedId, { xUnit: xUnit === "%" ? "%" : "px" })} /><SelectField label="Vertical position unit" value={selectedElement.yUnit ?? "px"} choices={[["px", "Pixels"], ["%", "Percent"]]} onChange={(yUnit) => selectedId && updateEditorElement(selectedId, { yUnit: yUnit === "%" ? "%" : "px" })} /></div>
          <div className="grid gap-2 sm:grid-cols-2"><SelectField label="Width unit" value={selectedElement.widthUnit ?? "px"} choices={[["px", "Pixels"], ["%", "Percent"]]} onChange={(widthUnit) => selectedId && updateEditorElement(selectedId, { widthUnit: widthUnit === "%" ? "%" : "px" })} /><SelectField label="Height unit" value={selectedElement.heightUnit ?? "px"} choices={[["px", "Pixels"], ["%", "Percent"]]} onChange={(heightUnit) => selectedId && updateEditorElement(selectedId, { heightUnit: heightUnit === "%" ? "%" : "px" })} /></div>
          <div className="grid gap-2 sm:grid-cols-2"><SelectField label="Horizontal alignment" value={selectedElement.align ?? "stretch"} choices={[["stretch", "Default"], ["start", "Left"], ["center", "Center"], ["end", "Right"]]} onChange={(align) => selectedId && updateEditorElement(selectedId, { align: align as PhonePeEditorElement["align"] })} /><SelectField label="Vertical alignment" value={selectedElement.verticalAlign ?? "start"} choices={[["start", "Top"], ["center", "Middle"], ["end", "Bottom"]]} onChange={(verticalAlign) => selectedId && updateEditorElement(selectedId, { verticalAlign: verticalAlign as PhonePeEditorElement["verticalAlign"] })} /></div>
          <SelectField label="Layer font family" value={selectedElement.fontFamily ?? "roboto"} choices={[["roboto", "Roboto"], ["manrope", "Manrope"], ["jakarta", "Plus Jakarta Sans"], ["system", "System"]]} onChange={(fontFamily) => selectedId && updateEditorElement(selectedId, { fontFamily })} />
          <label className="flex items-center justify-between gap-3 text-xs text-muted-foreground"><span>Italic</span><input aria-label="Italic" type="checkbox" checked={selectedElement.italic === true} disabled={!selectedId || selectedElement.locked || (!!selectedId && isRequiredPhonePeDisclosure(selectedId))} onChange={(event) => selectedId && updateEditorElement(selectedId, { italic: event.target.checked })} className="h-4 w-4 accent-primary" /></label>
          <SelectField label="Text wrapping" value={selectedElement.textWrap ?? "wrap"} choices={[["wrap", "Wrap"], ["nowrap", "No wrap"]]} onChange={(textWrap) => selectedId && updateEditorElement(selectedId, { textWrap: textWrap as PhonePeEditorElement["textWrap"] })} />
          <label className="block text-xs text-muted-foreground">Layer text<input aria-label="Layer text" value={selectedElement.content ?? ""} disabled={!selectedId || selectedElement.locked || (!!selectedId && isRequiredPhonePeDisclosure(selectedId)) || registeredLayers.find((layer) => layer.id === selectedId)?.kind !== "text"} onChange={(event) => selectedId && updateEditorElement(selectedId, { content: event.target.value })} className="mt-1 w-full rounded-md border border-input bg-background px-2 py-2 text-sm text-foreground" /></label>
          <SelectField label="Image fit" value={selectedElement.imageFit ?? "contain"} choices={[["contain", "Contain"], ["cover", "Cover"], ["fill", "Fill"]]} onChange={(imageFit) => selectedId && updateEditorElement(selectedId, { imageFit: imageFit as PhonePeEditorElement["imageFit"] })} />
          <div className="grid gap-2 sm:grid-cols-2"><HexField label="Text color" value={selectedElement.color ?? ""} onChange={(color) => selectedId && updateEditorElement(selectedId, { color: color || undefined })} /><HexField label="Background color" value={selectedElement.backgroundColor ?? ""} onChange={(backgroundColor) => selectedId && updateEditorElement(selectedId, { backgroundColor: backgroundColor || undefined })} /><HexField label="Border color" value={selectedElement.borderColor ?? ""} onChange={(borderColor) => selectedId && updateEditorElement(selectedId, { borderColor: borderColor || undefined })} /><SelectField label="Shadow" value={selectedElement.shadow ?? "none"} choices={[["none", "None"], ["sm", "Small"], ["md", "Medium"], ["lg", "Large"]]} onChange={(shadow) => selectedId && updateEditorElement(selectedId, { shadow: shadow as PhonePeEditorElement["shadow"] })} /></div>
          <div className="grid gap-2 sm:grid-cols-2"><SelectField label="Text case" value={selectedElement.textTransform ?? "none"} choices={[["none", "As written"], ["uppercase", "Uppercase"], ["lowercase", "Lowercase"], ["capitalize", "Capitalize"]]} onChange={(textTransform) => selectedId && updateEditorElement(selectedId, { textTransform: textTransform as PhonePeEditorElement["textTransform"] })} /><SelectField label="Text decoration" value={selectedElement.textDecoration ?? "none"} choices={[["none", "None"], ["underline", "Underline"], ["line-through", "Strike through"]]} onChange={(textDecoration) => selectedId && updateEditorElement(selectedId, { textDecoration: textDecoration as PhonePeEditorElement["textDecoration"] })} /></div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="icon" aria-label="Move layer forward" disabled={!selectedId} onClick={() => selectedId && updateEditorElement(selectedId, { zIndex: (selectedElement.zIndex ?? 0) + 1 })}><MoveUp className="h-4 w-4" /></Button>
            <Button type="button" variant="outline" size="icon" aria-label="Move layer backward" disabled={!selectedId} onClick={() => selectedId && updateEditorElement(selectedId, { zIndex: (selectedElement.zIndex ?? 0) - 1 })}><MoveDown className="h-4 w-4" /></Button>
            <Button type="button" variant="outline" disabled={!selectedId || selectedElement.locked || (!!selectedId && isRequiredPhonePeDisclosure(selectedId))} onClick={() => selectedId && updateEditorElement(selectedId, { zIndex: 50 })}>Bring to front</Button>
            <Button type="button" variant="outline" disabled={!selectedId || selectedElement.locked || (!!selectedId && isRequiredPhonePeDisclosure(selectedId))} onClick={() => selectedId && updateEditorElement(selectedId, { zIndex: -50 })}>Send to back</Button>
            <Button type="button" variant="outline" size="sm" disabled={!selectedId} onClick={() => selectedId && updateEditorElement(selectedId, { locked: !selectedElement.locked })}><Lock className="h-4 w-4" />{selectedElement.locked ? "Unlock" : "Lock"}</Button>
            <Button type="button" variant="outline" size="sm" disabled={!selectedId} onClick={() => selectedId && updateEditorElement(selectedId, { visible: selectedElement.visible === false })}><Eye className="h-4 w-4" />{selectedElement.visible === false ? "Show" : "Hide"}</Button>
            <Button type="button" variant="outline" size="sm" disabled={!selectedId || selectedId.includes("--copy-")} onClick={() => selectedId && updateEditorElement(selectedId, { duplicateCount: Math.min(5, (config.editor.elements[preview][selectedId]?.duplicateCount ?? 0) + 1) })}><Copy className="h-4 w-4" />Duplicate</Button>
            <Button type="button" variant="outline" size="sm" disabled={!selectedId || !selectedId.includes("--copy-")} onClick={() => { if (!selectedId) return; const baseId = selectedId.replace(/--copy-\d+$/, ""); updateEditorElement(baseId, { duplicateCount: Math.max(0, (config.editor.elements[preview][baseId]?.duplicateCount ?? 0) - 1) }); setSelectedId(baseId); }}><Trash2 className="h-4 w-4" />Remove copy</Button>
          </div>
        </Card>}
        <div className="space-y-4">
          {pane === "failures" ? <PhonePeFailureControls config={config.failure} onChange={(failure) => patchConfig({ failure })} /> : pane === "layer-manager" ? <Card className="space-y-3"><SectionTitle title="Layer Manager" subtitle="Select layers in the tree to group them. Grouped items move together while each item remains separately editable." /><TextField label="Group name" value={groupName} onChange={setGroupName} /><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" disabled={groupSelection.length < 2} onClick={groupSelectedLayers}>Group selected ({groupSelection.length})</Button><Button type="button" variant="outline" disabled={!selectedId && groupSelection.length === 0} onClick={ungroupSelectedLayers}>Ungroup selected</Button></div><p className="text-xs text-muted-foreground">Required simulation notices and locked elements cannot be grouped or moved.</p></Card> : renderControls(pane, config, patchConfig, patchNested, updateAction, updatePromo, poweredByImageUrl, poweredByImageFile?.name ?? "", pickPoweredByImage, removePoweredByImage)}
        </div>
      </aside>
    </div>
    <DesignerSaveBar dirty={dirty} saving={saving} canUndo={history.past.length > 0} canRedo={history.future.length > 0} onSave={() => void saveChanges()} onDiscard={discardChanges} onUndo={undo} onRedo={redo} />
  </div>;
}

function renderControls(
  pane: Exclude<PhonePePane, "failures">, config: PhonePeConfig,
  patchConfig: (patch: Partial<PhonePeConfig>) => void,
  patchNested: <K extends "sections" | "homeContent" | "history" | "colors" | "typography" | "layout" | "copy" | "receipt">(key: K, patch: Partial<PhonePeConfig[K]>) => void,
  updateAction: (id: string, patch: Partial<PhonePeAction>) => void,
  updatePromo: (id: string, patch: Partial<PhonePePromo>) => void,
  poweredByImageUrl: string,
  poweredByImageFileName: string,
  onPoweredByImagePick: (file?: File) => void,
  onPoweredByImageRemove: () => void,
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
      {pane === "history" && <>
        <Card><SectionTitle title="History screen" /><TextField label="Heading" value={config.copy.historyTitle} onChange={(historyTitle) => patchNested("copy", { historyTitle })} /><Toggle label="Show help shortcut" checked={config.history.showHelp} onChange={(showHelp) => patchNested("history", { showHelp })} /><Toggle label="Show statement download" checked={config.history.showStatements} onChange={(showStatements) => patchNested("history", { showStatements })} /><Toggle label="Show search field" checked={config.history.showSearch} onChange={(showSearch) => patchNested("history", { showSearch })} /><Toggle label="Show transaction filters" checked={config.history.showFilters} onChange={(showFilters) => patchNested("history", { showFilters })} /><Toggle label="Show simulation notice" checked={config.history.showSimulationNotice} onChange={(showSimulationNotice) => patchNested("history", { showSimulationNotice })} /><Toggle label="Show monthly totals" checked={config.history.showMonthlyTotals} onChange={(showMonthlyTotals) => patchNested("history", { showMonthlyTotals })} /><Toggle label="Show transaction status" checked={config.history.showStatus} onChange={(showStatus) => patchNested("history", { showStatus })} /><Toggle label="Show recipient account" checked={config.history.showRecipientAccount} onChange={(showRecipientAccount) => patchNested("history", { showRecipientAccount })} /><Toggle label="Show recipient bank" checked={config.history.showRecipientBank} onChange={(showRecipientBank) => patchNested("history", { showRecipientBank })} /><Toggle label="Show debited-from account" checked={config.history.showSource} onChange={(showSource) => patchNested("history", { showSource })} /><SliderField label="Transaction row spacing" value={config.history.rowPadding} min={12} max={36} step={2} onChange={(rowPadding) => patchNested("history", { rowPadding })} /></Card>
        <Card><SectionTitle title="History colors" /><HexField label="Page background" value={config.history.pageBackground} onChange={(pageBackground) => patchNested("history", { pageBackground })} /><HexField label="Search background" value={config.history.searchBackground} onChange={(searchBackground) => patchNested("history", { searchBackground })} /></Card>
      </>}
      {pane === "details" && <>
        <Card><SectionTitle title="Transaction detail fields" /><Toggle label="Show bank logos in History, details, and receipts" checked={config.receipt.showLogo} onChange={(showLogo) => patchNested("receipt", { showLogo })} /><Toggle label="Recipient and bank information" checked={config.receipt.showRecipient} onChange={(showRecipient) => patchNested("receipt", { showRecipient })} /><Toggle label="Banking information and demo verification" checked={config.receipt.showBankingInfo} onChange={(showBankingInfo) => patchNested("receipt", { showBankingInfo })} /><Toggle label="Source bank information" checked={config.receipt.showSource} onChange={(showSource) => patchNested("receipt", { showSource })} /><Toggle label="Transaction ID and reference details" checked={config.receipt.showTransaction} onChange={(showTransaction) => patchNested("receipt", { showTransaction })} /><Toggle label="Date and time" checked={config.receipt.showDateTime} onChange={(showDateTime) => patchNested("receipt", { showDateTime })} /><Toggle label="Payment method" checked={config.receipt.showPaymentMethod} onChange={(showPaymentMethod) => patchNested("receipt", { showPaymentMethod })} /><Toggle label="Transaction status" checked={config.receipt.showStatus} onChange={(showStatus) => patchNested("receipt", { showStatus })} /><Toggle label="Show support card" checked={config.receipt.showSupport} onChange={(showSupport) => patchNested("receipt", { showSupport })} /><Toggle label="Show fingerprint security card" checked={config.receipt.showSecurityPromo} onChange={(showSecurityPromo) => patchNested("receipt", { showSecurityPromo })} /></Card>
        <Card><SectionTitle title="Support and security information" subtitle="Security copy explicitly describes the demo's biometric limitations." /><TextField label="Support heading" value={config.copy.supportTitle} onChange={(supportTitle) => patchNested("copy", { supportTitle })} /><TextField label="Support description" value={config.copy.supportDescription} onChange={(supportDescription) => patchNested("copy", { supportDescription })} /><TextField label="Security heading" value={config.copy.securityTitle} onChange={(securityTitle) => patchNested("copy", { securityTitle })} /><TextField label="Security description" value={config.copy.securityDescription} onChange={(securityDescription) => patchNested("copy", { securityDescription })} /><TextField label="Security action label" value={config.copy.securityAction} onChange={(securityAction) => patchNested("copy", { securityAction })} /></Card>
        <Card><SectionTitle title="Transaction field labels" subtitle="Labels apply to PHONE PE details and exported receipts." />{(Object.keys(config.receipt.labels) as Array<keyof PhonePeConfig["receipt"]["labels"]>).map((key) => <TextField key={key} label={key.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase())} value={config.receipt.labels[key]} onChange={(value) => patchNested("receipt", { labels: { ...config.receipt.labels, [key]: value } })} />)}</Card>
        <Card><SectionTitle title="Detail spacing and shape" /><SliderField label="Card radius" value={config.layout.cardRadius} min={0} max={36} step={1} onChange={(cardRadius) => patchNested("layout", { cardRadius })} /><SliderField label="Section spacing" value={config.layout.sectionSpacing} min={8} max={48} step={2} onChange={(sectionSpacing) => patchNested("layout", { sectionSpacing })} /><SliderField label="Detail text size" value={config.typography.fontSize} min={12} max={22} step={1} onChange={(fontSize) => patchNested("typography", { fontSize })} /><SliderField label="Icon size" value={config.typography.iconSize} min={14} max={36} step={1} onChange={(iconSize) => patchNested("typography", { iconSize })} /><HexField label="Header color" value={config.receipt.headerColor} onChange={(headerColor) => patchNested("receipt", { headerColor })} /><HexField label="Details card background" value={config.receipt.backgroundColor} onChange={(backgroundColor) => patchNested("receipt", { backgroundColor })} /><HexField label="Page background" value={config.receipt.pageBackground} onChange={(pageBackground) => patchNested("receipt", { pageBackground })} /></Card>
        <Card><SectionTitle title="Detail actions" />{(Object.keys(config.receipt.actionsVisible) as Array<keyof PhonePeConfig["receipt"]["actionsVisible"]>).map((key) => <Toggle key={key} label={key.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase())} checked={config.receipt.actionsVisible[key]} onChange={(enabled) => patchNested("receipt", { actionsVisible: { ...config.receipt.actionsVisible, [key]: enabled } })} />)}</Card>
        <Card><SectionTitle title="Powered-by footer" /><TextField label="Powered-by label" value={config.receipt.labels.poweredBy} onChange={(poweredBy) => patchNested("receipt", { labels: { ...config.receipt.labels, poweredBy } })} /><PoweredByImageField imageUrl={poweredByImageUrl} fileName={poweredByImageFileName} onPick={onPoweredByImagePick} onRemove={onPoweredByImageRemove} /><TextField label="Additional footer text" value={config.receipt.footer} onChange={(footer) => patchNested("receipt", { footer })} /></Card>
      </>}
      {pane === "success" && <Card><SectionTitle title="Payment result screen" /><TextField label="Demo receipt disclosure" value={config.receipt.footer} onChange={(footer) => patchNested("receipt", { footer })} /><Toggle label="Show success icon" checked={config.receipt.showSuccessIcon} onChange={(showSuccessIcon) => patchNested("receipt", { showSuccessIcon })} /><Toggle label="Show promotional media" checked={config.receipt.showPromo} onChange={(showPromo) => patchNested("receipt", { showPromo })} /></Card>}
      {pane === "receipt" && <Card><SectionTitle title="Receipt design" /><HexField label="Header / success color" value={config.receipt.headerColor} onChange={(headerColor) => patchNested("receipt", { headerColor })} /><HexField label="Receipt background" value={config.receipt.backgroundColor} onChange={(backgroundColor) => patchNested("receipt", { backgroundColor })} /><HexField label="Success icon color" value={config.receipt.successIconColor} onChange={(successIconColor) => patchNested("receipt", { successIconColor })} /><Toggle label="Show bank logos" checked={config.receipt.showLogo} onChange={(showLogo) => patchNested("receipt", { showLogo })} /><Toggle label="Show recipient details" checked={config.receipt.showRecipient} onChange={(showRecipient) => patchNested("receipt", { showRecipient })} /><Toggle label="Show source bank" checked={config.receipt.showSource} onChange={(showSource) => patchNested("receipt", { showSource })} /><Toggle label="Show transaction details" checked={config.receipt.showTransaction} onChange={(showTransaction) => patchNested("receipt", { showTransaction })} /><Toggle label="Show promotional media" checked={config.receipt.showPromo} onChange={(showPromo) => patchNested("receipt", { showPromo })} /><SliderField label="Receipt font scale" value={config.receipt.fontSizeScale} min={0.75} max={1.5} step={0.05} onChange={(fontSizeScale) => patchNested("receipt", { fontSizeScale })} /><SliderField label="Receipt width" value={config.receipt.width} min={360} max={1600} step={20} onChange={(width) => patchNested("receipt", { width })} /><SliderField label="Receipt height" value={config.receipt.height} min={600} max={2400} step={20} onChange={(height) => patchNested("receipt", { height })} /><SliderField label="Share image scale" value={config.receipt.shareScale} min={1} max={3} step={1} onChange={(shareScale) => patchNested("receipt", { shareScale })} /><TextField label="Receipt disclosure" value={config.receipt.footer} onChange={(footer) => patchNested("receipt", { footer })} /></Card>}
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

function PhonePeFailureControls({ config, onChange }: { config: PhonePeFailureConfig; onChange: (config: PhonePeFailureConfig) => void }) {
  const active = config.active;
  const preset = config.presets[active];
  const updateFailure = (patch: Partial<PhonePeFailureConfig>) => onChange({ ...config, ...patch });
  const updatePreset = (patch: Partial<FailedTrxnIntPreset>) => onChange({
    ...config,
    presets: {
      ...config.presets,
      [active]: {
        ...preset,
        ...patch,
        style: { ...preset.style, ...patch.style },
        visibility: { ...preset.visibility, ...patch.visibility },
        positions: { ...preset.positions, ...patch.positions },
      },
    },
  });
  const updateStyle = <K extends keyof FailedTrxnIntPreset["style"]>(key: K, value: FailedTrxnIntPreset["style"][K]) => {
    updatePreset({ style: { ...preset.style, [key]: value } });
  };

  return <>
    <Card>
      <SectionTitle title="PHONE PE · TRXN INT failure layouts" subtitle="These six layouts are saved only with PHONE PE. The payment's saved outcome is never changed." />
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {FAILED_TRXN_INT_PRESETS.map(({ key }) => <Button key={key} type="button" variant={active === key ? "default" : "outline"} onClick={() => updateFailure({ active: key })} className="h-auto min-h-14 justify-start whitespace-normal text-left" aria-pressed={active === key}>{config.titles[key] || PHONE_PE_FAILURE_LABELS[key]}</Button>)}
      </div>
      <TextField label="Failure heading" value={config.titles[active]} onChange={(title) => updateFailure({ titles: { ...config.titles, [active]: title } })} />
    </Card>
    <Card>
      <SectionTitle title="Selected failure appearance" subtitle={`Layout: ${FAILED_TRXN_INT_PRESETS.find((item) => item.key === active)?.layout ?? "failure"}`} />
      <div className="grid gap-2 sm:grid-cols-2">
        <HexField label="Page background" value={preset.style.bg} onChange={(value) => updateStyle("bg", value)} />
        <HexField label="Header background" value={preset.style.headerBg} onChange={(value) => updateStyle("headerBg", value)} />
        <HexField label="Card background" value={preset.style.cardBg} onChange={(value) => updateStyle("cardBg", value)} />
        <HexField label="Accent color" value={preset.style.accent} onChange={(value) => updateStyle("accent", value)} />
        <HexField label="Text color" value={preset.style.textColor} onChange={(value) => updateStyle("textColor", value)} />
        <HexField label="Muted text" value={preset.style.mutedColor} onChange={(value) => updateStyle("mutedColor", value)} />
      </div>
      <SelectField label="Title font" value={preset.style.titleFont} choices={FONT_STACKS.map((font) => [font.key, font.label])} onChange={(value) => updateStyle("titleFont", value)} />
      <SelectField label="Amount font" value={preset.style.amountFont} choices={FONT_STACKS.map((font) => [font.key, font.label])} onChange={(value) => updateStyle("amountFont", value)} />
      <SelectField label="Failure icon" value={preset.style.failedIcon} choices={FAILED_ICONS.map((icon) => [icon, icon])} onChange={(value) => updateStyle("failedIcon", value)} />
      <SelectField label="Icon style" value={preset.style.iconStyle} choices={[["solid", "Solid"], ["soft", "Soft"], ["outline", "Outline"]]} onChange={(value) => updateStyle("iconStyle", value as FailedTrxnIntPreset["style"]["iconStyle"])} />
      <div className="grid gap-2 sm:grid-cols-2">
        <SliderField label="Title size" value={preset.style.titleSize} min={12} max={30} step={1} onChange={(value) => updateStyle("titleSize", value)} />
        <SliderField label="Amount size" value={preset.style.amountSize} min={20} max={56} step={1} onChange={(value) => updateStyle("amountSize", value)} />
        <SliderField label="Body size" value={preset.style.bodySize} min={10} max={20} step={1} onChange={(value) => updateStyle("bodySize", value)} />
        <SliderField label="Spacing" value={preset.style.spacing} min={4} max={32} step={1} onChange={(value) => updateStyle("spacing", value)} />
        <SliderField label="Padding" value={preset.style.padding} min={6} max={32} step={1} onChange={(value) => updateStyle("padding", value)} />
        <SliderField label="Corner radius" value={preset.style.radius} min={0} max={32} step={1} onChange={(value) => updateStyle("radius", value)} />
      </div>
      <div className="mt-3 border-t border-border pt-3">
        <SectionTitle title="Visible details" subtitle="Status and amount remain visible to preserve the actual result." />
        <div className="grid gap-x-4 sm:grid-cols-2">{FAILED_TRXN_INT_VISIBILITY.map(({ key, label }) => {
          const required = key === "status" || key === "amount";
          return <label key={key} className="flex items-center justify-between gap-3 border-b border-border py-2 text-sm"><span>{label}{required ? " · required" : ""}</span><input type="checkbox" checked={required || preset.visibility[key] !== false} disabled={required} onChange={(event) => updatePreset({ visibility: { ...preset.visibility, [key]: event.target.checked } })} className="h-4 w-4 shrink-0 accent-primary" /></label>;
        })}</div>
      </div>
    </Card>
  </>;
}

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

function PoweredByImageField({ imageUrl, fileName, onPick, onRemove }: {
  imageUrl: string;
  fileName: string;
  onPick: (file?: File) => void;
  onRemove: () => void;
}) {
  return <div className="space-y-2 border-t border-border pt-3">
    <div>
      <p className="text-sm font-medium">Powered By Image</p>
      <p className="mt-1 text-xs text-muted-foreground">PNG, JPG, JPEG, or WebP · Max 2 MB. Save changes to apply.</p>
    </div>
    {imageUrl ? <div className="flex min-h-16 items-center gap-3 rounded-md border border-border p-2">
      <img src={imageUrl} alt="Powered By image preview" width={240} height={72} className="mx-auto block h-auto max-h-14 max-w-full w-auto object-contain" />
      <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{fileName || "Current saved image"}</span>
    </div> : <p className="rounded-md border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">No image uploaded. The app name will be used as the fallback.</p>}
    <div className="flex flex-wrap items-center gap-2">
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-xs font-medium hover:bg-muted">
        <Upload className="h-4 w-4" />{imageUrl ? "Replace image" : "Upload image"}
        <input type="file" aria-label="Powered By Image upload" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => {
          onPick(event.currentTarget.files?.[0]);
          event.currentTarget.value = "";
        }} />
      </label>
      {imageUrl && <Button type="button" variant="outline" size="sm" aria-label="Remove Powered By Image" onClick={onRemove}>Remove</Button>}
    </div>
  </div>;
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
function Toggle({ label, checked, onChange, disabled = false }: { label: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean }) { return <label className="flex items-center justify-between gap-3 border-b border-border py-2.5 text-sm last:border-b-0"><span>{label}</span><input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 shrink-0 accent-primary disabled:opacity-50" /></label>; }
function SelectField({ label, value, choices, onChange }: { label: string; value: string; choices: string[][]; onChange: (value: string) => void }) { return <label className="block py-1"><span className="mb-1 block text-xs font-medium text-muted-foreground">{label}</span><select value={value} onChange={(event) => onChange(event.target.value)} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">{choices.map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select></label>; }
function ColorPresets({ colors, onPick }: { colors: string[]; onPick: (value: string) => void }) { return <div className="mb-3 flex flex-wrap gap-2">{colors.map((color) => <button key={color} type="button" title={color} aria-label={`Use ${color}`} onClick={() => onPick(color)} className="h-8 w-8 rounded-full border border-border" style={{ backgroundColor: color }} />)}</div>; }
function MoveControl({ label, onUp, onDown }: { label: string; onUp: () => void; onDown: () => void }) { return <div className="flex items-center gap-1"><Button type="button" variant="ghost" size="icon" aria-label={`Move ${label} up`} onClick={onUp}><MoveUp className="h-4 w-4" /></Button><Button type="button" variant="ghost" size="icon" aria-label={`Move ${label} down`} onClick={onDown}><MoveDown className="h-4 w-4" /></Button></div>; }
