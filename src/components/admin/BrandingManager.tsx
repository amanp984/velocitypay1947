import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Redo2, RotateCcw, Save, Undo2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { HomeScreenRenderer } from "@/components/upi/HomeScreen";
import { adminCreateBrandAssetUpload, adminSaveAllSettings } from "@/lib/admin.functions";
import { applySettingsRecord, buildBrandingSettingsPatch, DEFAULT_APP_NAME, DEFAULT_BRANDING_CONFIG, normalizeBrandingConfig, useAppSettings, type AppSettings, type BrandingConfig } from "@/lib/app-settings";
import { supabase } from "@/integrations/supabase/client";
import { Card, Field, PrimaryButton, SectionTitle, TextInput } from "./ui";

type BrandSnapshot = Pick<AppSettings, "appName" | "appLogoUrl" | "branding"> & {
  logoFile: File | null;
  faviconFile: File | null;
};
type DragTarget = "logo" | "name" | "resize";
type DragState = {
  target: DragTarget;
  startX: number;
  startY: number;
  initialX: number;
  initialY: number;
  initialSize: number;
  initial: BrandSnapshot;
  moved: boolean;
};

const MAX_FILE_BYTES = 2 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/x-icon",
  "image/vnd.microsoft.icon",
]);

function snapshot(settings: AppSettings, logoFile: File | null, faviconFile: File | null): BrandSnapshot {
  return { appName: settings.appName, appLogoUrl: settings.appLogoUrl, branding: settings.branding, logoFile, faviconFile };
}

function restoredSettings(settings: AppSettings, previous: BrandSnapshot): AppSettings {
  return { ...settings, appName: previous.appName, appLogoUrl: previous.appLogoUrl, branding: previous.branding };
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

export function BrandingManager() {
  const saved = useAppSettings();
  const saveSettings = useServerFn(adminSaveAllSettings);
  const prepareUpload = useServerFn(adminCreateBrandAssetUpload);
  const [draft, setDraft] = useState<AppSettings>(saved);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [faviconFile, setFaviconFile] = useState<File | null>(null);
  const [undoStack, setUndoStack] = useState<BrandSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<BrandSnapshot[]>([]);
  const [selected, setSelected] = useState<"logo" | "name" | null>("logo");
  const [saving, setSaving] = useState(false);
  const drag = useRef<DragState | null>(null);
  const previewHeaderRef = useRef<HTMLDivElement>(null);
  const logoPreview = useObjectUrl(logoFile);
  const faviconPreview = useObjectUrl(faviconFile);

  const dirty = useMemo(
    () => draft.appName !== saved.appName
      || draft.appLogoUrl !== saved.appLogoUrl
      || JSON.stringify(draft.branding) !== JSON.stringify(saved.branding)
      || logoFile !== null
      || faviconFile !== null,
    [draft.appName, draft.appLogoUrl, draft.branding, faviconFile, logoFile, saved.appLogoUrl, saved.appName, saved.branding],
  );

  useEffect(() => {
    if (!dirty) setDraft(saved);
  }, [dirty, saved]);

  useEffect(() => {
    if (!dirty) return;
    const preventLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", preventLeave);
    return () => window.removeEventListener("beforeunload", preventLeave);
  }, [dirty]);

  const commit = (next: AppSettings) => {
    setUndoStack((past) => [...past.slice(-39), snapshot(draft, logoFile, faviconFile)]);
    setRedoStack([]);
    setDraft(next);
  };

  const patchBranding = (patch: Partial<BrandingConfig>) => {
    commit({ ...draft, branding: normalizeBrandingConfig({ ...draft.branding, ...patch }) });
  };

  const discard = () => {
    setDraft(saved);
    setLogoFile(null);
    setFaviconFile(null);
    setUndoStack([]);
    setRedoStack([]);
  };

  const undo = () => {
    const previous = undoStack.at(-1);
    if (!previous) return;
    setRedoStack((future) => [...future, snapshot(draft, logoFile, faviconFile)]);
    setUndoStack((past) => past.slice(0, -1));
    setDraft((current) => restoredSettings(current, previous));
    setLogoFile(previous.logoFile);
    setFaviconFile(previous.faviconFile);
  };

  const redo = () => {
    const next = redoStack.at(-1);
    if (!next) return;
    setUndoStack((past) => [...past, snapshot(draft, logoFile, faviconFile)]);
    setRedoStack((future) => future.slice(0, -1));
    setDraft((current) => restoredSettings(current, next));
    setLogoFile(next.logoFile);
    setFaviconFile(next.faviconFile);
  };

  const reset = () => {
    commit({
      ...draft,
      appName: DEFAULT_APP_NAME,
      appLogoUrl: "",
      footerName: DEFAULT_APP_NAME,
      receiptBankName: DEFAULT_APP_NAME,
      branding: DEFAULT_BRANDING_CONFIG,
    });
    setLogoFile(null);
    setFaviconFile(null);
  };

  const pickFile = (kind: "logo" | "favicon", file?: File) => {
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      toast.error("Choose a PNG, JPEG, WebP, or ICO image.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      toast.error("Choose an image smaller than 2 MB.");
      return;
    }
    setUndoStack((past) => [...past.slice(-39), snapshot(draft, logoFile, faviconFile)]);
    setRedoStack([]);
    if (kind === "logo") setLogoFile(file);
    else setFaviconFile(file);
  };

  const uploadFile = async (file: File, kind: "logo" | "favicon") => {
    const upload = await prepareUpload({ data: { kind, contentType: file.type } });
    const { error: uploadError } = await supabase.storage
      .from("app-branding")
      .uploadToSignedUrl(upload.path, upload.token, file, { contentType: file.type, cacheControl: "604800" });
    if (uploadError) throw uploadError;
    const { data, error } = await supabase.storage
      .from("app-branding")
      .createSignedUrl(upload.path, 60 * 60 * 24 * 7);
    if (error || !data?.signedUrl) throw new Error("The uploaded image could not be opened.");
    return { path: upload.path, url: data.signedUrl };
  };

  const save = async () => {
    if (!dirty || saving) return;
    if (!draft.appName.trim()) {
      toast.error("Enter an application name before saving.");
      return;
    }
    setSaving(true);
    try {
      let next = { ...draft, appName: draft.appName.trim(), branding: normalizeBrandingConfig(draft.branding) };
      if (logoFile) {
        const logo = await uploadFile(logoFile, "logo");
        next = { ...next, appLogoUrl: logo.url, branding: { ...next.branding, logoPath: logo.path } };
      }
      if (faviconFile) {
        const favicon = await uploadFile(faviconFile, "favicon");
        next = {
          ...next,
          branding: {
            ...next.branding,
            faviconPath: favicon.path,
            faviconUrl: favicon.url,
            faviconMimeType: faviconFile.type,
          },
        };
      }
      const result = await saveSettings({
        data: buildBrandingSettingsPatch(next),
      });
      const published = applySettingsRecord(result);
      setDraft(published);
      setLogoFile(null);
      setFaviconFile(null);
      setUndoStack([]);
      setRedoStack([]);
      toast.success("Branding saved and applied across the app.");
    } catch (error) {
      toast.error(`Could not save branding: ${(error as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  const beginDrag = (event: ReactPointerEvent<HTMLElement>, target: DragTarget) => {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    setSelected(target === "resize" ? "logo" : target);
    drag.current = {
      target,
      startX: event.clientX,
      startY: event.clientY,
      initialX: target === "logo" || target === "resize" ? draft.branding.logoX : draft.branding.nameX,
      initialY: target === "name" ? draft.branding.nameY : draft.branding.logoY,
      initialSize: draft.branding.logoSize,
      initial: snapshot(draft, logoFile, faviconFile),
      moved: false,
    };
  };

  const moveDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const active = drag.current;
    const bounds = previewHeaderRef.current?.getBoundingClientRect();
    if (!active || !bounds || bounds.width === 0 || bounds.height === 0) return;
    const dx = event.clientX - active.startX;
    const dy = event.clientY - active.startY;
    if (Math.abs(dx) < 2 && Math.abs(dy) < 2) return;
    active.moved = true;
    setDraft((current) => {
      const branding = { ...current.branding };
      if (active.target === "resize") {
        branding.logoSize = Math.min(96, Math.max(24, active.initialSize + dx));
      } else if (active.target === "logo") {
        branding.logoX = Math.min(100, Math.max(0, active.initialX + (dx / bounds.width) * 100));
        branding.logoY = Math.min(100, Math.max(0, active.initialY + (dy / bounds.height) * 100));
      } else {
        branding.nameX = Math.min(100, Math.max(0, active.initialX + (dx / bounds.width) * 100));
        branding.nameY = Math.min(100, Math.max(0, active.initialY + (dy / bounds.height) * 100));
      }
      return { ...current, branding: normalizeBrandingConfig(branding) };
    });
  };

  const endDrag = () => {
    const active = drag.current;
    if (active?.moved) {
      setUndoStack((past) => [...past.slice(-39), active.initial]);
      setRedoStack([]);
    }
    drag.current = null;
  };

  const previewSettings: AppSettings = {
    ...draft,
    appLogoUrl: logoPreview || draft.appLogoUrl,
    branding: {
      ...draft.branding,
      faviconUrl: faviconPreview || draft.branding.faviconUrl,
    },
  };
  const shownLogo = logoPreview || draft.appLogoUrl;

  return (
    <div className="space-y-4 pb-8">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionTitle title="NAME & BRANDING" subtitle="Changes stay in preview until you save them." />
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="icon" onClick={undo} disabled={!undoStack.length} aria-label="Undo branding change" title="Undo">
              <Undo2 className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" onClick={redo} disabled={!redoStack.length} aria-label="Redo branding change" title="Redo">
              <Redo2 className="h-4 w-4" />
            </Button>
            <Button variant="outline" onClick={reset}><RotateCcw className="h-4 w-4" /> Reset</Button>
            <Button variant="outline" onClick={discard} disabled={!dirty}>Discard</Button>
            <PrimaryButton onClick={() => void save()} disabled={!dirty || saving}>
              <Save className="h-4 w-4" /> {saving ? "Saving…" : "Save changes"}
            </PrimaryButton>
          </div>
        </div>
      </Card>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_390px]">
        <div className="space-y-4">
          <Card>
            <SectionTitle title="Application identity" />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Application name">
                <TextInput value={draft.appName} maxLength={48} onChange={(event) => commit({ ...draft, appName: event.target.value })} />
              </Field>
              <Field label="Application tagline">
                <TextInput value={draft.branding.tagline} maxLength={100} onChange={(event) => patchBranding({ tagline: event.target.value })} />
              </Field>
              <AssetField label="Application logo" imageUrl={logoPreview || draft.appLogoUrl} fileName={logoFile?.name ?? ""} onPick={(file) => pickFile("logo", file)} onRemove={() => {
                setLogoFile(null);
                commit({ ...draft, appLogoUrl: "", branding: { ...draft.branding, logoPath: "" } });
              }} />
              <AssetField label="Application icon / favicon" imageUrl={faviconPreview || draft.branding.faviconUrl} fileName={faviconFile?.name ?? ""} onPick={(file) => pickFile("favicon", file)} onRemove={() => {
                setFaviconFile(null);
                patchBranding({ faviconUrl: "", faviconPath: "", faviconMimeType: "image/png" });
              }} />
            </div>
          </Card>

          <Card>
            <SectionTitle title="Header appearance" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Branding color">
                <div className="flex items-center gap-2">
                  <TextInput type="color" aria-label="Branding color" value={draft.branding.brandColor || "#1f6e57"} onChange={(event) => patchBranding({ brandColor: event.target.value })} className="h-10 w-14 cursor-pointer px-1" />
                  <Button type="button" variant="ghost" size="sm" onClick={() => patchBranding({ brandColor: "" })} disabled={!draft.branding.brandColor}>Use app theme</Button>
                </div>
              </Field>
              <Field label="Header background">
                <div className="flex items-center gap-2">
                  <TextInput type="color" aria-label="Header background" value={draft.branding.headerBackground || "#ffffff"} onChange={(event) => patchBranding({ headerBackground: event.target.value })} className="h-10 w-14 cursor-pointer px-1" />
                  <Button type="button" variant="ghost" size="sm" onClick={() => patchBranding({ headerBackground: "" })} disabled={!draft.branding.headerBackground}>Transparent</Button>
                </div>
              </Field>
              <label className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2 text-sm">
                <span>Show application logo</span>
                <input type="checkbox" checked={draft.branding.logoVisible} onChange={(event) => patchBranding({ logoVisible: event.target.checked })} className="h-4 w-4 accent-primary" />
              </label>
              <Field label="Header text alignment">
                <select value={draft.branding.textAlignment} onChange={(event) => patchBranding({ textAlignment: event.target.value as BrandingConfig["textAlignment"] })} className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm">
                  <option value="left">Left</option><option value="center">Center</option><option value="right">Right</option>
                </select>
              </Field>
            </div>
            <div className="mt-4 grid gap-x-5 gap-y-3 sm:grid-cols-2">
              <RangeField label="Logo size" value={draft.branding.logoSize} min={24} max={96} unit="px" onChange={(logoSize) => patchBranding({ logoSize })} />
              <RangeField label="Header spacing" value={draft.branding.headerSpacing} min={0} max={40} unit="px" onChange={(headerSpacing) => patchBranding({ headerSpacing })} />
              <RangeField label="Text size" value={draft.branding.fontSize} min={12} max={32} unit="px" onChange={(fontSize) => patchBranding({ fontSize })} />
              <Field label="Text weight">
                <select value={draft.branding.fontWeight} onChange={(event) => patchBranding({ fontWeight: Number(event.target.value) as BrandingConfig["fontWeight"] })} className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm">
                  {[400, 500, 600, 700, 800].map((weight) => <option key={weight} value={weight}>{weight}</option>)}
                </select>
              </Field>
              <Field label="Custom typography">
                <select value={draft.branding.fontKey} onChange={(event) => patchBranding({ fontKey: event.target.value })} className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm">
                  {Object.entries({
                    system: "System",
                    jakarta: "Plus Jakarta Sans",
                    inter: "Inter",
                    roboto: "Roboto",
                    manrope: "Manrope",
                    nunito: "Nunito",
                    montserrat: "Montserrat",
                    poppins: "Poppins",
                  }).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </Field>
            </div>
          </Card>

          <Card>
            <SectionTitle title="Header placement" subtitle="Drag the logo or application name in the preview, or use the position controls." />
            <div className="grid gap-4 sm:grid-cols-2">
              <RangeField label="Logo horizontal position" value={draft.branding.logoX} min={0} max={100} unit="%" onChange={(logoX) => patchBranding({ logoX })} />
              <RangeField label="Logo vertical position" value={draft.branding.logoY} min={0} max={100} unit="%" onChange={(logoY) => patchBranding({ logoY })} />
              <RangeField label="Name horizontal position" value={draft.branding.nameX} min={0} max={100} unit="%" onChange={(nameX) => patchBranding({ nameX })} />
              <RangeField label="Name vertical position" value={draft.branding.nameY} min={0} max={100} unit="%" onChange={(nameY) => patchBranding({ nameY })} />
            </div>
          </Card>
        </div>

        <div className="space-y-3 xl:sticky xl:top-4">
          <Card>
            <SectionTitle title="Live header preview" subtitle="Select an item, drag to move, or use the corner handle to resize the logo." />
            <div className="relative mx-auto h-[68vh] min-h-[520px] max-h-[760px] w-full max-w-md overflow-y-auto rounded-md border border-border bg-background">
              <HomeScreenRenderer settings={previewSettings} previewMode />
              <div
                ref={previewHeaderRef}
                className="pointer-events-none absolute inset-x-0 top-0 z-30"
                style={{ height: `${Math.max(52, draft.branding.logoSize + draft.branding.headerSpacing * 2)}px` }}
                onPointerMove={moveDrag}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Move application logo"
                  title="Move logo"
                  onPointerDown={(event) => beginDrag(event, "logo")}
                  onClick={(event) => event.preventDefault()}
                  className={`pointer-events-auto absolute touch-none select-none border-2 bg-transparent p-0 hover:bg-transparent ${selected === "logo" ? "border-primary" : "border-transparent"}`}
                  style={{ left: `${draft.branding.logoX}%`, top: `${draft.branding.logoY}%`, width: `${draft.branding.logoSize}px`, height: `${draft.branding.logoSize}px`, transform: "translate(-50%, -50%)" }}
                >
                  {draft.branding.logoVisible && shownLogo ? <img src={shownLogo} alt="" aria-hidden="true" className="pointer-events-none h-full w-full object-contain opacity-0" /> : null}
                  {selected === "logo" && <span aria-hidden="true" onPointerDown={(event) => beginDrag(event, "resize")} className="absolute -bottom-2 -right-2 h-4 w-4 touch-none rounded-full border-2 border-primary bg-background" />}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  aria-label="Move application name"
                  title="Move application name"
                  onPointerDown={(event) => beginDrag(event, "name")}
                  onClick={(event) => event.preventDefault()}
                  className={`pointer-events-auto absolute h-12 w-[42%] touch-none select-none border-2 bg-transparent p-0 hover:bg-transparent ${selected === "name" ? "border-primary" : "border-transparent"}`}
                  style={{ left: `${draft.branding.nameX}%`, top: `${draft.branding.nameY}%`, transform: "translate(-50%, -50%)" }}
                />
              </div>
            </div>
          </Card>
          {faviconPreview || draft.branding.faviconUrl ? (
            <Card>
              <p className="mb-2 text-sm font-medium">Browser icon preview</p>
              <img src={faviconPreview || draft.branding.faviconUrl} alt="Application icon preview" className="h-10 w-10 rounded-md border border-border object-contain" />
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function AssetField({ label, imageUrl, fileName, onPick, onRemove }: {
  label: string;
  imageUrl: string;
  fileName?: string;
  onPick: (file?: File) => void;
  onRemove: () => void;
}) {
  return (
    <Field label={label}>
      <div className="flex min-h-11 items-center gap-2 rounded-md border border-border px-2 py-1.5">
        {imageUrl && <img src={imageUrl} alt="" className="h-8 w-8 shrink-0 object-contain" />}
        <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{fileName || (imageUrl ? "Current image" : "No image selected")}</span>
        <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-border px-2 py-1 text-xs font-medium hover:bg-muted">
          <Upload className="h-3.5 w-3.5" /> Upload
          <input type="file" accept="image/png,image/jpeg,image/webp,image/x-icon,image/vnd.microsoft.icon" className="sr-only" onChange={(event) => {
            onPick(event.target.files?.[0]);
            event.currentTarget.value = "";
          }} />
        </label>
        {imageUrl && <Button type="button" variant="ghost" size="sm" onClick={onRemove} aria-label={`Remove ${label.toLowerCase()}`}>Remove</Button>}
      </div>
    </Field>
  );
}

function RangeField({ label, value, min, max, unit, onChange }: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 flex items-center justify-between gap-2 text-xs font-medium"><span>{label}</span><span className="text-muted-foreground">{Math.round(value)}{unit}</span></span>
      <input type="range" min={min} max={max} value={value} onChange={(event) => onChange(Number(event.target.value))} className="w-full accent-primary" />
    </label>
  );
}