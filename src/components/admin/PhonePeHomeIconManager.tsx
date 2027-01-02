import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { RotateCcw, Upload, Minus, Plus, Trash2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/admin/ui";
import { DesignerSaveBar } from "@/components/admin/DesignerSaveBar";
import { PhonePeHome } from "@/components/upi/PhonePeInterface";
import { adminCreateBrandAssetUpload, adminDeletePhonePeHomeIcon, adminSaveAllSettings } from "@/lib/admin.functions";
import { supabase } from "@/integrations/supabase/client";
import { applySettingsRecord, getSettings, hydrateSettings, useAppSettings, useAppSettingsLoadState } from "@/lib/app-settings";
import {
  isAllowedPhonePeHomeIcon,
  PHONE_PE_HOME_ICON_OPTIONS,
  PHONE_PE_HOME_ICON_IDS,
  type PhonePeHomeIconCropShape,
  type PhonePeHomeIconId,
} from "@/lib/phonepe-home-icons";
import { getPhonePeHomeIconCropGeometry, type PhonePeHomeIconCropOffset } from "@/lib/phonepe-home-icon-crop";

type PendingIconChange =
  | { kind: "upload"; blob: Blob; previewUrl: string }
  | { kind: "remove" };
type PendingIconMap = Partial<Record<PhonePeHomeIconId, PendingIconChange>>;
const CROP_SIZE = 192;
const UNSAFE_SVG_ELEMENTS = new Set([
  "script", "foreignobject", "iframe", "object", "embed", "image", "audio", "video",
  "style", "link", "animate", "animatemotion", "animatetransform", "set", "feimage",
]);

async function preparePhonePeHomeIconSource(file: File): Promise<File> {
  if (file.type !== "image/svg+xml") return file;

  const document = new DOMParser().parseFromString(await file.text(), "image/svg+xml");
  const root = document.documentElement;
  if (document.doctype || document.querySelector("parsererror") || root.localName.toLowerCase() !== "svg") {
    throw new Error("This SVG file is not valid.");
  }

  for (const element of [root, ...Array.from(root.querySelectorAll("*"))]) {
    if (UNSAFE_SVG_ELEMENTS.has(element.localName.toLowerCase())) {
      element.remove();
      continue;
    }
    for (const attribute of Array.from(element.attributes)) {
      const name = attribute.name.toLowerCase();
      const value = attribute.value.trim();
      const externalUrl = Array.from(value.matchAll(/url\(([^)]*)\)/gi)).some((match) => !/^url\(\s*["']?#[-\w.:]+["']?\s*\)$/i.test(match[0]));
      if (
        name.startsWith("on")
        || name === "src"
        || ((name === "href" || name.endsWith(":href")) && !value.startsWith("#"))
        || externalUrl
        || (name === "style" && /@import|expression\s*\(|javascript\s*:|behavior\s*:|-moz-binding/i.test(value))
      ) {
        element.removeAttribute(attribute.name);
      }
    }
  }

  const sanitized = new XMLSerializer().serializeToString(root);
  return new File([sanitized], file.name || "home-icon.svg", { type: "image/svg+xml" });
}

export function PhonePeHomeIconManager() {
  const saved = useAppSettings();
  const settingsLoad = useAppSettingsLoadState();
  const prepareUpload = useServerFn(adminCreateBrandAssetUpload);
  const deleteIcon = useServerFn(adminDeletePhonePeHomeIcon);
  const saveSettings = useServerFn(adminSaveAllSettings);
  const [pending, setPending] = useState<PendingIconMap>({});
  const pendingRef = useRef<PendingIconMap>({});
  const [activeCropId, setActiveCropId] = useState<PhonePeHomeIconId | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => () => {
    for (const change of Object.values(pendingRef.current)) {
      if (change?.kind === "upload") URL.revokeObjectURL(change.previewUrl);
    }
  }, []);

  const stageChange = (id: PhonePeHomeIconId, change?: PendingIconChange) => {
    const previous = pendingRef.current[id];
    if (previous?.kind === "upload") URL.revokeObjectURL(previous.previewUrl);
    const next = { ...pendingRef.current };
    if (change) next[id] = change;
    else delete next[id];
    pendingRef.current = next;
    setPending(next);
  };

  const clearChanges = (ids: readonly PhonePeHomeIconId[]) => {
    const next = { ...pendingRef.current };
    for (const id of ids) {
      const change = next[id];
      if (change?.kind === "upload") URL.revokeObjectURL(change.previewUrl);
      delete next[id];
    }
    pendingRef.current = next;
    setPending(next);
  };

  const pendingIds = PHONE_PE_HOME_ICON_IDS.filter((id) => Boolean(pending[id]));
  const previewSettings = useMemo(() => {
    const phonePeHomeIconUrls = { ...saved.phonePeHomeIconUrls };
    for (const id of PHONE_PE_HOME_ICON_IDS) {
      const change = pending[id];
      if (!change) continue;
      phonePeHomeIconUrls[id] = change.kind === "upload" ? change.previewUrl : "";
    }
    return { ...saved, phonePeHomeIconUrls };
  }, [pending, saved]);

  const saveChanges = async (requestedIds: readonly PhonePeHomeIconId[] = pendingIds) => {
    const ids = requestedIds.filter((id) => Boolean(pendingRef.current[id]));
    if (!ids.length || saving) return;
    setSaving(true);
    const uploaded: Array<{ id: PhonePeHomeIconId; path: string; url: string }> = [];
    const changes: Partial<Record<PhonePeHomeIconId, string>> = {};
    let saveAttempted = false;
    try {
      for (const id of ids) {
        const change = pendingRef.current[id];
        if (!change) continue;
        if (change.kind === "remove") {
          changes[id] = "";
          continue;
        }
        if (!isAllowedPhonePeHomeIcon({ type: change.blob.type, size: change.blob.size })) {
          throw new Error("The cropped image is invalid or too large.");
        }
        const upload = await prepareUpload({
          data: { kind: "phonepe-home-icon", contentType: change.blob.type, size: change.blob.size },
        });
        const file = new File([change.blob], `phonepe-home-icon-${id.replaceAll(".", "-")}.png`, { type: change.blob.type });
        const bucket = supabase.storage.from("app-branding");
        const { error: uploadError } = await bucket.uploadToSignedUrl(upload.path, upload.token, file, {
          contentType: file.type,
          cacheControl: "604800",
        });
        if (uploadError) {
          await deleteIcon({ data: { path: upload.path } }).catch(() => undefined);
          throw new Error("Could not upload the cropped icon.");
        }
        const { data: signed, error: signedError } = await bucket.createSignedUrl(upload.path, 60 * 60 * 24 * 7);
        if (signedError || !signed?.signedUrl) {
          await deleteIcon({ data: { path: upload.path } }).catch(() => undefined);
          throw new Error("The uploaded icon could not be opened.");
        }
        uploaded.push({ id, path: upload.path, url: signed.signedUrl });
        changes[id] = upload.path;
      }

      if (Object.keys(changes).length === 0) return;
      const oldPaths = ids.flatMap((id) => {
        const path = getSettings().phonePeConfig.homeIcons[id];
        return path && path !== changes[id] ? [{ id, path }] : [];
      });
      saveAttempted = true;
      const result = await saveSettings({
        data: { core: {}, extras: { phonePeConfig: { homeIcons: changes } } },
      });
      if (!result) throw new Error("The icon settings update was not returned.");

      const current = getSettings();
      const nextUrls = { ...current.phonePeHomeIconUrls };
      for (const id of ids) {
        const upload = uploaded.find((item) => item.id === id);
        nextUrls[id] = upload?.url ?? "";
      }
      applySettingsRecord(result, nextUrls);
      clearChanges(ids);
      for (const { path } of oldPaths) {
        try {
          await deleteIcon({ data: { path } });
        } catch {
          toast.error("Icons were saved, but an older image could not be removed from storage.");
        }
      }
      toast.success("PHONE PE Home icons saved");
    } catch (error) {
      if (!saveAttempted) await Promise.all(uploaded.map(({ path }) => deleteIcon({ data: { path } }).catch(() => undefined)));
      toast.error(`Could not save PHONE PE Home icons: ${error instanceof Error ? error.message : "Please try again."}`);
    } finally {
      setSaving(false);
    }
  };

  const discardChanges = () => {
    clearChanges(PHONE_PE_HOME_ICON_IDS);
    setActiveCropId(null);
    setResetKey((current) => current + 1);
    toast.info("PHONE PE Home icon changes discarded");
  };

  if (settingsLoad.status !== "ready") {
    return <div role="status" aria-live="polite">
      <Card className="space-y-3">
        <SectionTitle title="ICON WORLD – PHONE PE" />
        <p className="text-sm text-muted-foreground">{settingsLoad.status === "loading" ? "Loading saved PHONE PE settings…" : settingsLoad.error || "Saved settings could not be loaded."}</p>
        {settingsLoad.status === "error" && <Button type="button" variant="outline" onClick={() => void hydrateSettings(true)}>Retry</Button>}
      </Card>
    </div>;
  }

  return <div className="phone-pe-home space-y-4 pb-10">
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(430px,0.85fr)]">
      <section className="space-y-4">
        <Card>
          <SectionTitle
            title="ICON WORLD – PHONE PE"
            subtitle="Manage every PHONE PE Home service illustration. Cropped files are saved in the existing private branding storage."
          />
          <p className="mb-4 text-xs text-muted-foreground">PNG, JPG, JPEG, WebP, or SVG · Source image up to 8 MB · SVG files are converted to PNG before saving.</p>
          {Array.from(new Set(PHONE_PE_HOME_ICON_OPTIONS.map((item) => item.group))).map((group) => (
            <section key={group} className="mb-5 last:mb-0">
              <h3 className="mb-2 border-b border-border pb-2 text-sm font-semibold">{group}</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {PHONE_PE_HOME_ICON_OPTIONS.filter((item) => item.group === group).map((item) => {
                  const label = item.label;
                  const change = pending[item.id];
                  const savedUrl = saved.phonePeHomeIconUrls[item.id];
                  const imageUrl = change?.kind === "upload" ? change.previewUrl : change?.kind === "remove" ? "" : savedUrl;
                  const hasSavedImage = Boolean(saved.phonePeConfig.homeIcons[item.id]);
                  return <PhonePeHomeIconCard
                    key={`${item.id}-${resetKey}`}
                    option={item}
                    label={label}
                    imageUrl={imageUrl}
                    hasSavedImage={hasSavedImage}
                    change={change}
                    disabled={saving || (activeCropId !== null && activeCropId !== item.id)}
                    resetKey={resetKey}
                    onCropOpen={(open) => setActiveCropId(open ? item.id : null)}
                    onStage={(blob) => {
                      stageChange(item.id, { kind: "upload", blob, previewUrl: URL.createObjectURL(blob) });
                      setActiveCropId(null);
                    }}
                    onRemove={() => {
                      if (hasSavedImage) stageChange(item.id, { kind: "remove" });
                      else stageChange(item.id);
                      setActiveCropId(null);
                    }}
                    onSave={() => void saveChanges([item.id])}
                  />;
                })}
              </div>
            </section>
          ))}
        </Card>
      </section>

      <aside className="space-y-3 xl:sticky xl:top-28">
        <Card className="space-y-3">
          <SectionTitle title="Live Home Page Preview" subtitle="This uses the same PHONE PE Home screen, icon backgrounds, sizes, labels, spacing, and layout." />
          <div className="mx-auto w-full max-w-[390px] overflow-hidden rounded-2xl border border-border bg-background shadow-card" data-testid="phonepe-home-icon-live-preview">
            <PhonePeHome settings={previewSettings} previewMode />
          </div>
          <p className="text-[11px] text-muted-foreground">Admin preview uses saved interface settings only. It does not read or change customer transaction records.</p>
          <p className="text-xs" role="status" aria-live="polite" data-testid="phonepe-icon-save-status">{pendingIds.length ? `${pendingIds.length} icon change${pendingIds.length === 1 ? "" : "s"} not saved` : "All icon changes saved"}</p>
        </Card>
      </aside>
    </div>
    <DesignerSaveBar
      dirty={pendingIds.length > 0}
      saving={saving}
      canUndo={false}
      canRedo={false}
      onSave={() => void saveChanges()}
      onDiscard={discardChanges}
      onUndo={() => undefined}
      onRedo={() => undefined}
    />
  </div>;
}

function PhonePeHomeIconCard({
  option,
  label,
  imageUrl,
  hasSavedImage,
  change,
  disabled,
  resetKey,
  onCropOpen,
  onStage,
  onRemove,
  onSave,
}: {
  option: (typeof PHONE_PE_HOME_ICON_OPTIONS)[number];
  label: string;
  imageUrl: string;
  hasSavedImage: boolean;
  change?: PendingIconChange;
  disabled: boolean;
  resetKey: number;
  onCropOpen: (open: boolean) => void;
  onStage: (blob: Blob) => void;
  onRemove: () => void;
  onSave: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [failedImageUrl, setFailedImageUrl] = useState("");
  const showImage = Boolean(imageUrl);
  const isPending = Boolean(change);

  useEffect(() => {
    setSourceFile(null);
    onCropOpen(false);
  // resetKey intentionally cancels any in-progress, not-yet-staged crop.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  const pickFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!isAllowedPhonePeHomeIcon(file)) {
      const supported = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"].includes(file.type);
      toast.error(supported ? "Choose an image up to 8 MB." : "Choose a PNG, JPG, JPEG, WebP, or SVG image.");
      return;
    }
    try {
      setSourceFile(await preparePhonePeHomeIconSource(file));
      onCropOpen(true);
    } catch {
      toast.error("This SVG contains unsupported or unsafe content. Choose another icon.");
    }
  };

  const imageUnavailable = change?.kind !== "remove" && Boolean((hasSavedImage && !imageUrl) || (imageUrl && failedImageUrl === imageUrl));
  const status = change?.kind === "remove"
    ? "Removal not saved yet"
    : imageUnavailable
      ? change?.kind === "upload" ? "Preview unavailable" : "Saved image unavailable"
      : change?.kind === "upload"
        ? "Crop ready · not saved yet"
        : hasSavedImage
          ? "Saved image"
          : "Using built-in illustration";
  const isTargetIconGroup = option.group === "Money Transfers" || option.group === "Recharge & Bills";
  const showBillContainer = option.group === "Recharge & Bills";
  const thumbnailFrameClass = showImage && isTargetIconGroup
    ? option.shape === "circle"
      ? "rounded-full"
      : "phone-pe-bill-icon phone-pe-bill-icon--uploaded rounded-xl"
    : option.shape === "circle"
      ? "phone-pe-transfer-icon rounded-full"
      : "phone-pe-bill-icon rounded-xl";

  return <div data-testid={`phonepe-home-icon-card-${option.id.replaceAll(".", "-")}`}>
    <Card className="min-w-0 space-y-3 p-3">
    <div className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-3">
      <div className={`grid size-14 shrink-0 place-items-center overflow-hidden ${thumbnailFrameClass}`}>
        {showImage && !imageUnavailable ? <img src={imageUrl} alt={`${label} preview`} width={56} height={56} loading="lazy" decoding="async" onError={() => setFailedImageUrl(imageUrl)} className={`size-full object-contain ${option.shape === "circle" ? "rounded-full" : "rounded-xl"}`} /> : <span className="px-1 text-center text-[9px] text-muted-foreground">{imageUnavailable ? "Image unavailable" : "Default icon"}</span>}
      </div>
      <div className="min-w-0">
        <h4 className="truncate text-sm font-semibold" title={label}>{label}</h4>
        <p className="mt-0.5 text-[11px] text-muted-foreground">{option.shape === "circle" ? "Circular crop" : "Rounded-square crop"}</p>
        <p className="mt-0.5 truncate text-[10px] text-muted-foreground" aria-live="polite">{status}</p>
      </div>
    </div>

    <input
      ref={inputRef}
      type="file"
      aria-label={`Upload image for ${label}`}
      accept="image/png,image/jpeg,image/webp,image/svg+xml,.png,.jpg,.jpeg,.webp,.svg"
      className="sr-only"
      disabled={disabled}
      onChange={pickFile}
    />
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={() => inputRef.current?.click()}>
        <Upload className="h-4 w-4" />{hasSavedImage || (change?.kind === "upload") ? "Replace image" : "Upload image"}
      </Button>
      <Button type="button" variant="outline" size="sm" disabled={disabled || (!hasSavedImage && !change)} onClick={() => { setSourceFile(null); onCropOpen(false); onRemove(); }}>
        <Trash2 className="h-4 w-4" />Remove image
      </Button>
      <Button type="button" size="sm" disabled={disabled || !isPending} onClick={onSave}>Save changes</Button>
    </div>

    {sourceFile && <PhonePeHomeIconCropEditor
      key={`${option.id}-${sourceFile.name}-${sourceFile.lastModified}`}
      file={sourceFile}
      label={label}
      shape={option.shape}
      billContainer={showBillContainer}
      onCancel={() => { setSourceFile(null); onCropOpen(false); }}
      onSave={(blob) => { onStage(blob); setSourceFile(null); }}
    />}
    </Card>
  </div>;
}

function PhonePeHomeIconCropEditor({
  file,
  label,
  shape,
  billContainer,
  onCancel,
  onSave,
}: {
  file: File;
  label: string;
  shape: PhonePeHomeIconCropShape;
  billContainer: boolean;
  onCancel: () => void;
  onSave: (blob: Blob) => void;
}) {
  const [sourceUrl, setSourceUrl] = useState("");
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<PhonePeHomeIconCropOffset>({ x: 0, y: 0 });
  const [processing, setProcessing] = useState(false);
  const drag = useRef<{ pointerId: number; clientX: number; clientY: number; x: number; y: number } | null>(null);
  const offsetRef = useRef(offset);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSourceUrl(url);
    setNaturalSize(null);
    setZoom(1);
    offsetRef.current = { x: 0, y: 0 };
    setOffset({ x: 0, y: 0 });
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const geometry = naturalSize
    ? getPhonePeHomeIconCropGeometry(naturalSize.width, naturalSize.height, zoom, offset, CROP_SIZE)
    : null;
  const previewScale = geometry?.scale ?? 1;
  const previewOffsetX = geometry?.offsetX ?? offset.x;
  const previewOffsetY = geometry?.offsetY ?? offset.y;
  const imageBorder = shape === "circle" ? "rounded-full" : "rounded-xl";

  const setClampedOffset = (x: number, y: number, nextZoom = zoom) => {
    const nextGeometry = naturalSize
      ? getPhonePeHomeIconCropGeometry(naturalSize.width, naturalSize.height, nextZoom, { x, y }, CROP_SIZE)
      : null;
    const next = nextGeometry ? { x: nextGeometry.offsetX, y: nextGeometry.offsetY } : { x: 0, y: 0 };
    offsetRef.current = next;
    setOffset(next);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!naturalSize) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointerId: event.pointerId, clientX: event.clientX, clientY: event.clientY, ...offsetRef.current };
    event.preventDefault();
  };
  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    setClampedOffset(current.x + event.clientX - current.clientX, current.y + event.clientY - current.clientY);
  };
  const stopDragging = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId === event.pointerId) drag.current = null;
  };

  const resetCrop = () => {
    setZoom(1);
    setClampedOffset(0, 0, 1);
  };

  const saveCrop = async () => {
    if (!sourceUrl || !naturalSize) return;
    setProcessing(true);
    try {
      const image = new Image();
      image.src = sourceUrl;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 256;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Crop canvas is unavailable.");
      const crop = getPhonePeHomeIconCropGeometry(naturalSize.width, naturalSize.height, zoom, offsetRef.current, CROP_SIZE);
      if (!crop) throw new Error("The source image dimensions are invalid.");
      context.clearRect(0, 0, canvas.width, canvas.height);
      // Only the sanitized, cropped PNG is uploaded; raw SVG markup is never persisted.
      context.drawImage(image, crop.sourceX, crop.sourceY, crop.sourceSize, crop.sourceSize, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((result) => result ? resolve(result) : reject(new Error("Could not create the cropped icon.")), "image/png");
      });
      onSave(blob);
    } catch {
      toast.error("Could not crop this image. Choose a different file and try again.");
    } finally {
      setProcessing(false);
    }
  };

  return <div className="space-y-3 rounded-xl border border-border bg-muted/40 p-3">
    <p className="text-xs font-semibold">Crop {label}</p>
    <div
      className={`relative mx-auto touch-none overflow-hidden outline outline-1 outline-border bg-background ${billContainer ? "phone-pe-crop-preview-bill" : ""} ${imageBorder}`}
      style={{ width: CROP_SIZE, height: CROP_SIZE }}
      aria-label={`Crop preview for ${label}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
    >
      {sourceUrl && <img
        src={sourceUrl}
        alt=""
        draggable={false}
        onLoad={(event) => setNaturalSize({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })}
        className="pointer-events-none absolute left-1/2 top-1/2 max-w-none select-none"
        style={{
          width: naturalSize ? `${naturalSize.width * previewScale}px` : "100%",
          height: naturalSize ? `${naturalSize.height * previewScale}px` : "100%",
          transform: `translate(calc(-50% + ${previewOffsetX}px), calc(-50% + ${previewOffsetY}px))`,
        }}
      />}
      {!naturalSize && <span className="absolute inset-0 grid place-items-center text-xs text-muted-foreground">Loading image…</span>}
    </div>
    <p className="text-center text-[11px] text-muted-foreground">Drag to reposition the image inside the crop.</p>
    <div className="flex items-center gap-2">
      <Button type="button" variant="outline" size="icon" aria-label={`Zoom out ${label}`} disabled={processing || zoom <= 1} onClick={() => { const next = Math.max(1, Number((zoom - 0.1).toFixed(2))); setZoom(next); setClampedOffset(offsetRef.current.x, offsetRef.current.y, next); }}><Minus className="h-4 w-4" /></Button>
      <input
        type="range"
        min="1"
        max="3"
        step="0.05"
        value={zoom}
        aria-label={`Zoom for ${label}`}
        disabled={processing}
        onChange={(event) => { const next = Number(event.currentTarget.value); setZoom(next); setClampedOffset(offsetRef.current.x, offsetRef.current.y, next); }}
        className="min-w-0 flex-1 accent-primary"
      />
      <Button type="button" variant="outline" size="icon" aria-label={`Zoom in ${label}`} disabled={processing || zoom >= 3} onClick={() => { const next = Math.min(3, Number((zoom + 0.1).toFixed(2))); setZoom(next); setClampedOffset(offsetRef.current.x, offsetRef.current.y, next); }}><Plus className="h-4 w-4" /></Button>
      <Button type="button" variant="outline" size="sm" disabled={processing} onClick={resetCrop}><RotateCcw className="h-4 w-4" />Reset crop</Button>
    </div>
    <div className="flex justify-end gap-2">
      <Button type="button" variant="outline" size="sm" disabled={processing} onClick={onCancel}>Cancel</Button>
      <Button type="button" size="sm" disabled={processing || !naturalSize} onClick={() => void saveCrop()}>{processing ? "Cropping…" : "Save crop"}</Button>
    </div>
  </div>;
}