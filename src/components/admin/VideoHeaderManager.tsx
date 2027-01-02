import { useEffect, useRef, useState, type ChangeEvent, type PointerEvent as ReactPointerEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Monitor, RotateCcw, Smartphone, Upload } from "lucide-react";
import { PhonePeHome } from "@/components/upi/PhonePeInterface";
import { Button } from "@/components/ui/button";
import { Card, Field, PrimaryButton, SectionTitle } from "@/components/admin/ui";
import { adminCreateBrandAssetUpload, adminDeleteHomeVideoAsset, adminSaveAllSettings } from "@/lib/admin.functions";
import { supabase } from "@/integrations/supabase/client";
import {
  applySavedSettings,
  applySettingsRecord,
  DEFAULT_HOME_VIDEO_HEADER_CONFIG,
  normalizeHomeVideoHeaderConfig,
  useAppSettings,
  type HomeVideoCrop,
  type HomeVideoHeaderConfig,
} from "@/lib/app-settings";

const VIDEO_LIMIT_BYTES = 20 * 1024 * 1024;
const POSTER_LIMIT_BYTES = 2 * 1024 * 1024;
type PreviewViewport = "mobile" | "desktop";
type AssetKind = "home-video" | "home-video-poster";
type PointerStart = { x: number; y: number; cropX: number; cropY: number; width: number; height: number };

export function VideoHeaderManager() {
  const saved = useAppSettings();
  const settings = saved;
  const saveSettings = useServerFn(adminSaveAllSettings);
  const createUpload = useServerFn(adminCreateBrandAssetUpload);
  const deleteAsset = useServerFn(adminDeleteHomeVideoAsset);
  const [draft, setDraft] = useState(saved.homeVideoHeader);
  const [cropDraft, setCropDraft] = useState({ mobile: saved.homeVideoHeader.mobile, desktop: saved.homeVideoHeader.desktop });
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [previewViewport, setPreviewViewport] = useState<PreviewViewport>("mobile");
  const [previewVisible, setPreviewVisible] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingCrop, setSavingCrop] = useState(false);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const posterInputRef = useRef<HTMLInputElement>(null);
  const pointerStart = useRef<PointerStart | null>(null);
  const videoPreviewUrl = useObjectUrl(videoFile);
  const posterPreviewUrl = useObjectUrl(posterFile);
  const videoUrl = videoPreviewUrl || (draft.videoPath ? saved.homeVideoHeaderVideoUrl : "");
  const posterUrl = posterPreviewUrl || (draft.posterPath ? saved.homeVideoHeaderPosterUrl : "");
  const crop = cropDraft[previewViewport];
  const unsavedCrop = JSON.stringify(cropDraft) !== JSON.stringify({ mobile: draft.mobile, desktop: draft.desktop });
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved.homeVideoHeader) || videoFile !== null || posterFile !== null || unsavedCrop;

  useEffect(() => {
    if (dirty) return;
    setDraft(saved.homeVideoHeader);
    setCropDraft({ mobile: saved.homeVideoHeader.mobile, desktop: saved.homeVideoHeader.desktop });
  }, [dirty, saved.homeVideoHeader]);

  const patch = (change: Partial<HomeVideoHeaderConfig>) => setDraft((current) => ({ ...current, ...change }));
  const patchCrop = (change: Partial<HomeVideoCrop>) => setCropDraft((current) => ({
    ...current,
    [previewViewport]: { ...current[previewViewport], ...change },
  }));

  const selectVideo = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!new Set(["video/mp4", "video/webm"]).has(file.type)) {
      toast.error("Choose an MP4 or WebM video.");
      return;
    }
    if (file.size > VIDEO_LIMIT_BYTES) {
      toast.error("Choose a compressed video smaller than 20 MB.");
      return;
    }
    setVideoFile(file);
    patch({ enabled: true });
  };

  const selectPoster = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!new Set(["image/png", "image/jpeg", "image/webp"]).has(file.type)) {
      toast.error("Choose a PNG, JPEG, or WebP poster.");
      return;
    }
    if (file.size > POSTER_LIMIT_BYTES) {
      toast.error("Choose a poster image smaller than 2 MB.");
      return;
    }
    setPosterFile(file);
  };

  const uploadAsset = async (file: File, kind: AssetKind) => {
    const upload = await createUpload({ data: { kind, contentType: file.type, size: file.size } });
    const bucket = supabase.storage.from("app-branding");
    const { error: uploadError } = await bucket.uploadToSignedUrl(upload.path, upload.token, file, {
      contentType: file.type,
      cacheControl: "604800",
    });
    if (uploadError) throw new Error("Could not upload this file. Please try again.");
    const { data, error } = await bucket.createSignedUrl(upload.path, 60 * 60 * 24 * 7);
    if (error || !data?.signedUrl) {
      await deleteAsset({ data: { path: upload.path } }).catch(() => undefined);
      throw new Error("The uploaded file could not be opened.");
    }
    return { path: upload.path, url: data.signedUrl };
  };

  const removeUploadedAssets = async (paths: string[]) => {
    const results = await Promise.all(paths.map((path) => deleteAsset({ data: { path } }).then(() => true).catch(() => false)));
    return results.every(Boolean);
  };

  const saveChanges = async () => {
    setSaving(true);
    const uploadedPaths: string[] = [];
    const oldVideoPath = saved.homeVideoHeader.videoPath;
    const oldPosterPath = saved.homeVideoHeader.posterPath;
    let nextVideoUrl = videoFile ? "" : saved.homeVideoHeaderVideoUrl;
    let nextPosterUrl = posterFile ? "" : saved.homeVideoHeaderPosterUrl;
    try {
      let next = normalizeHomeVideoHeaderConfig({ ...draft, mobile: cropDraft.mobile, desktop: cropDraft.desktop });
      if (videoFile) {
        const uploaded = await uploadAsset(videoFile, "home-video");
        uploadedPaths.push(uploaded.path);
        nextVideoUrl = uploaded.url;
        next = { ...next, videoPath: uploaded.path };
      }
      if (posterFile) {
        const uploaded = await uploadAsset(posterFile, "home-video-poster");
        uploadedPaths.push(uploaded.path);
        nextPosterUrl = uploaded.url;
        next = { ...next, posterPath: uploaded.path };
      }

      const result = await saveSettings({ data: { core: {}, extras: { homeVideoHeader: next } } });
      if (!result) throw new Error("The settings update was not returned.");
      const published = applySettingsRecord(result);
      const current = {
        ...published,
        homeVideoHeaderVideoUrl: next.videoPath ? nextVideoUrl : "",
        homeVideoHeaderPosterUrl: next.posterPath ? nextPosterUrl : "",
      };
      applySavedSettings(current);
      setDraft(next);
      setCropDraft({ mobile: next.mobile, desktop: next.desktop });
      setVideoFile(null);
      setPosterFile(null);
      toast.success("Video Header settings saved");

      const replacedPaths = [
        oldVideoPath && oldVideoPath !== next.videoPath ? oldVideoPath : "",
        oldPosterPath && oldPosterPath !== next.posterPath ? oldPosterPath : "",
      ].filter(Boolean);
      if (replacedPaths.length) {
        if (!(await removeUploadedAssets(replacedPaths))) {
          toast.error("Settings saved, but an older video file could not be removed.");
        }
      }
    } catch (error) {
      await removeUploadedAssets(uploadedPaths);
      toast.error(`Could not save Video Header: ${error instanceof Error ? error.message : "Please try again."}`);
    } finally {
      setSaving(false);
    }
  };

  const saveCrop = async () => {
    const cropToSave = cropDraft[previewViewport];
    const nextSaved = normalizeHomeVideoHeaderConfig({ ...saved.homeVideoHeader, [previewViewport]: cropToSave });
    setSavingCrop(true);
    try {
      const result = await saveSettings({ data: { core: {}, extras: { homeVideoHeader: nextSaved } } });
      if (!result) throw new Error("The crop update was not returned.");
      const published = applySettingsRecord(result);
      applySavedSettings({
        ...published,
        homeVideoHeaderVideoUrl: saved.homeVideoHeaderVideoUrl,
        homeVideoHeaderPosterUrl: saved.homeVideoHeaderPosterUrl,
      });
      setDraft((current) => ({ ...current, [previewViewport]: cropToSave }));
      toast.success(`${previewViewport === "mobile" ? "Mobile" : "Desktop"} crop saved`);
    } catch (error) {
      toast.error(`Could not save crop: ${error instanceof Error ? error.message : "Please try again."}`);
    } finally {
      setSavingCrop(false);
    }
  };

  const reset = () => {
    setDraft(DEFAULT_HOME_VIDEO_HEADER_CONFIG);
    setCropDraft({ mobile: DEFAULT_HOME_VIDEO_HEADER_CONFIG.mobile, desktop: DEFAULT_HOME_VIDEO_HEADER_CONFIG.desktop });
    setVideoFile(null);
    setPosterFile(null);
    toast.info("Video Header draft reset. Save Changes to apply it.");
  };

  const discard = () => {
    setDraft(saved.homeVideoHeader);
    setCropDraft({ mobile: saved.homeVideoHeader.mobile, desktop: saved.homeVideoHeader.desktop });
    setVideoFile(null);
    setPosterFile(null);
    toast.info("Video Header draft discarded");
  };

  const startCropDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!previewVisible || !videoUrl || !draft.enabled) return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointerStart.current = { x: event.clientX, y: event.clientY, cropX: crop.x, cropY: crop.y, width: rect.width, height: rect.height };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveCropDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = pointerStart.current;
    if (!start) return;
    const x = Math.max(-50, Math.min(50, start.cropX + ((event.clientX - start.x) / Math.max(1, start.width)) * 100));
    const y = Math.max(-50, Math.min(50, start.cropY + ((event.clientY - start.y) / Math.max(1, start.height)) * 100));
    patchCrop({ x, y });
  };

  const endCropDrag = () => { pointerStart.current = null; };
  const width = previewViewport === "mobile" ? 390 : 448;
  const heroHeight = settings.phonePeConfig.layout.heroHeight;
  const previewHeroHeight = previewVisible && draft.enabled ? draft.height : heroHeight;
  const previewSettings = {
    ...settings,
    homeVideoHeader: normalizeHomeVideoHeaderConfig({ ...draft, enabled: previewVisible && draft.enabled, mobile: cropDraft.mobile, desktop: cropDraft.desktop }),
    homeVideoHeaderVideoUrl: videoUrl,
    homeVideoHeaderPosterUrl: posterUrl,
  };
  const selectCrop = (viewport: PreviewViewport, change: Partial<HomeVideoCrop>) => setCropDraft((current) => ({
    ...current,
    [viewport]: { ...current[viewport], ...change },
  }));

  return <div className="space-y-4 pb-8">
    <Card className="space-y-3">
      <SectionTitle title="Video Header" subtitle="Upload a short, compressed MP4 or WebM background for the Home hero. Files stay in private storage." />
      <ToggleControl label="Enable video background" checked={draft.enabled} onChange={(enabled) => patch({ enabled })} />
      <ToggleControl label="Hide Header Content" description="Hide all header text, buttons and overlays to display the uploaded video clearly." checked={draft.hideHeaderContent} onChange={(hideHeaderContent) => patch({ hideHeaderContent })} />
      <RangeControl label="Video Height" value={draft.height} min={140} max={440} step={10} onChange={(height) => patch({ height })} />
      <label className="flex items-center justify-between gap-3 border-b border-border py-2.5 text-sm"><span>Video Fit</span><select aria-label="Video Fit" value={draft.videoFit} onChange={(event) => patch({ videoFit: event.currentTarget.value === "contain" ? "contain" : "cover" })} className="rounded-lg border border-border bg-background px-3 py-2 text-sm"><option value="cover">Cover</option><option value="contain">Contain</option></select></label>
      <label className="flex items-center justify-between gap-3 border-b border-border py-2.5 text-sm"><span>Video Position</span><select aria-label="Video Position" value={draft.videoPosition} onChange={(event) => patch({ videoPosition: event.currentTarget.value === "top" || event.currentTarget.value === "bottom" ? event.currentTarget.value : "center" })} className="rounded-lg border border-border bg-background px-3 py-2 text-sm"><option value="top">Top</option><option value="center">Center</option><option value="bottom">Bottom</option></select></label>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => videoInputRef.current?.click()}><Upload className="h-4 w-4" />{videoFile || draft.videoPath ? "Replace video" : "Upload video"}</Button>
        {(videoFile || draft.videoPath) && <Button type="button" variant="outline" onClick={() => { setVideoFile(null); patch({ videoPath: "", enabled: false }); }}>Remove video</Button>}
      </div>
      <input ref={videoInputRef} type="file" accept="video/mp4,video/webm" aria-label="Upload Home header video" className="sr-only" onChange={selectVideo} />
      {(videoFile || draft.videoPath) && <p className="text-xs text-muted-foreground">{videoFile?.name ?? "Saved video"} · maximum 20 MB</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => posterInputRef.current?.click()}><Upload className="h-4 w-4" />{posterFile || draft.posterPath ? "Replace poster" : "Upload poster"}</Button>
        {(posterFile || draft.posterPath) && <Button type="button" variant="outline" onClick={() => { setPosterFile(null); patch({ posterPath: "" }); }}>Remove poster</Button>}
      </div>
      <input ref={posterInputRef} type="file" accept="image/png,image/jpeg,image/webp" aria-label="Upload Home header poster" className="sr-only" onChange={selectPoster} />
      <p className="text-xs text-muted-foreground">Poster fallback: PNG, JPEG, or WebP, up to 2 MB. Use an already compressed video to limit mobile data.</p>
    </Card>

    <Card className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionTitle title="Live Home Header Preview" subtitle={draft.hideHeaderContent ? "Drag the video to adjust its crop. Header content is hidden in this preview." : "Drag the video to adjust its crop. The video stays inside the banner behind the text."} />
        <Button type="button" variant="outline" onClick={() => setPreviewVisible((visible) => !visible)}>{previewVisible ? "Pause Video Preview" : "Preview Changes"}</Button>
      </div>
      <div className="flex gap-2">
        <Button type="button" size="sm" variant={previewViewport === "mobile" ? "default" : "outline"} onClick={() => setPreviewViewport("mobile")}><Smartphone className="h-4 w-4" />Mobile video settings</Button>
        <Button type="button" size="sm" variant={previewViewport === "desktop" ? "default" : "outline"} onClick={() => setPreviewViewport("desktop")}><Monitor className="h-4 w-4" />Desktop video settings</Button>
      </div>
      <div
        role="region"
        aria-label={`${previewViewport === "mobile" ? "Mobile" : "Desktop"} Home video crop preview`}
        data-testid="video-header-live-preview"
        className={`video-header-preview video-header-preview-${previewViewport} mx-auto overflow-hidden rounded-xl border border-border ${previewVisible && draft.enabled && videoUrl ? "cursor-grab touch-none active:cursor-grabbing" : ""}`}
        style={{ width: `min(100%, ${width}px)`, height: `${previewHeroHeight}px` }}
        onPointerDown={startCropDrag}
        onPointerMove={moveCropDrag}
        onPointerUp={endCropDrag}
        onPointerCancel={endCropDrag}
      >
        <PhonePeHome settings={{ ...previewSettings, homeVideoHeader: { ...previewSettings.homeVideoHeader, enabled: previewVisible && draft.enabled } }} previewMode />
      </div>
    </Card>

    <Card className="space-y-3">
      <SectionTitle title="Video Visibility and Playback" subtitle="Muted autoplay is the default for mobile compatibility." />
      <RangeControl label="Video opacity" value={draft.videoOpacity} min={0} max={100} step={1} onChange={(videoOpacity) => patch({ videoOpacity })} />
      <RangeControl label="Background overlay opacity" value={draft.overlayOpacity} min={0} max={100} step={1} onChange={(overlayOpacity) => patch({ overlayOpacity })} />
      <Field label="Overlay colour">
        <input aria-label="Overlay colour" type="color" value={draft.overlayColor} onChange={(event) => patch({ overlayColor: event.target.value })} className="h-10 w-16 cursor-pointer rounded border border-border bg-background p-1" />
      </Field>
      <label className="flex items-center justify-between gap-3 border-b border-border py-2.5 text-sm"><span>Text contrast</span><select aria-label="Text contrast" value={draft.textContrast} onChange={(event) => patch({ textContrast: event.target.value === "dark" ? "dark" : "light" })} className="rounded-lg border border-border bg-background px-3 py-2 text-sm"><option value="light">Light</option><option value="dark">Dark</option></select></label>
      <ToggleControl label="Optional gradient overlay" checked={draft.gradientOverlay} onChange={(gradientOverlay) => patch({ gradientOverlay })} />
      <ToggleControl label="Autoplay" checked={draft.autoplay} onChange={(autoplay) => patch({ autoplay })} />
      <ToggleControl label="Loop" checked={draft.loop} onChange={(loop) => patch({ loop })} />
      <ToggleControl label="Muted" checked={draft.muted} onChange={(muted) => patch({ muted })} />
      <label className="flex items-center justify-between gap-3 border-b border-border py-2.5 text-sm"><span>Playback speed</span><select aria-label="Playback speed" value={draft.playbackRate} onChange={(event) => patch({ playbackRate: Number(event.target.value) })} className="rounded-lg border border-border bg-background px-3 py-2 text-sm">{[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => <option key={rate} value={rate}>{rate}×</option>)}</select></label>
    </Card>

    <Card className="space-y-3">
      <SectionTitle title={`${previewViewport === "mobile" ? "Mobile" : "Desktop"} Crop`} subtitle="Drag the preview or adjust horizontal and vertical crop. Save Crop stores this viewport in the Admin draft." />
      <RangeControl label="Horizontal crop" value={crop.x} min={-50} max={50} step={1} onChange={(x) => patchCrop({ x })} />
      <RangeControl label="Vertical crop" value={crop.y} min={-50} max={50} step={1} onChange={(y) => patchCrop({ y })} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => selectCrop(previewViewport, DEFAULT_HOME_VIDEO_HEADER_CONFIG[previewViewport])}><RotateCcw className="h-4 w-4" />Reset Crop</Button>
        <Button type="button" variant="outline" disabled={savingCrop || JSON.stringify(crop) === JSON.stringify(draft[previewViewport])} onClick={() => void saveCrop()}>{savingCrop ? "Saving crop…" : "Save Crop"}</Button>
      </div>
    </Card>

    <div className="sticky bottom-4 z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card/95 p-3 shadow-card backdrop-blur">
      <p className="text-xs text-muted-foreground">{dirty ? "Video Header changes not saved" : "Video Header settings saved"}</p>
      <div className="flex gap-2">
        <Button type="button" variant="outline" disabled={!dirty || saving} onClick={discard}>Discard</Button>
        <Button type="button" variant="outline" disabled={saving} onClick={reset}>Reset to Default</Button>
        <PrimaryButton disabled={!dirty || saving || savingCrop} onClick={() => void saveChanges()}>{saving ? "Saving…" : "Save Changes"}</PrimaryButton>
      </div>
    </div>
  </div>;
}

function ToggleControl({ label, checked, onChange, description, disabled = false }: { label: string; checked: boolean; onChange: (value: boolean) => void; description?: string; disabled?: boolean }) {
  return <label className="flex items-center justify-between gap-3 border-b border-border py-2.5 text-sm last:border-b-0"><span className="min-w-0"><span className="block">{label}</span>{description && <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{description}</span>}</span><input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => onChange(event.currentTarget.checked)} className="h-4 w-4 shrink-0 accent-primary disabled:opacity-50" /></label>;
}

function RangeControl({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (value: number) => void }) {
  return <label className="block py-1 text-xs text-muted-foreground"><span className="mb-1 flex items-center justify-between gap-2"><span>{label}</span><span className="tabular-nums">{value}{label.toLowerCase().includes("opacity") ? "%" : label.toLowerCase().includes("height") ? "px" : ""}</span></span><input aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.currentTarget.value))} className="w-full accent-primary" /></label>;
}

function useObjectUrl(file: File | null) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!file) {
      setUrl("");
      return;
    }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url;
}