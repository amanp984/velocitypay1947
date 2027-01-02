/**
 * Admin → Size & Layout.
 *
 * Global sizing controls (scale, width, fonts, radius, spacing, icons and
 * per-screen scales) with an instant live mobile preview. Saves through the
 * existing admin save system (extras.sizeLayout).
 */
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { RotateCcw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppSettings, applySettingsRecord, applyTheme, type AppSettings } from "@/lib/app-settings";
import { adminSaveAllSettings } from "@/lib/admin.functions";
import { splitForSave } from "./AppearanceManager";
import { Card, PrimaryButton, SectionTitle } from "./ui";
import { PhoneFrame, SelectField } from "./designer-ui";
import { BnhScreen } from "@/components/upi/BnhScreen";
import { usePrimaryAccount, useTransactions } from "@/lib/upi-store";
import {
  DEFAULT_SIZE_LAYOUT,
  FONT_STEPS,
  GLOBAL_UI_SCALE_STEPS,
  HEADER_GAP_LABELS,
  HEADER_GAP_STEPS,
  ICON_STEPS,
  RADIUS_STEPS,
  SPACING_STEPS,
  TXN_CARD_STEPS,
  UI_SCALE_STEPS,
  WIDTH_PRESETS,
  applySizeLayout,
  normalizeSizeLayout,
  stepGlobalUiScale,
  type SizeLayoutConfig,
} from "@/lib/size-layout";

const DEVICE_PREVIEWS = [
  { label: "Small Mobile", width: 360 },
  { label: "Standard Mobile", width: 390 },
  { label: "Large Mobile", width: 430 },
] as const;

function StepSlider<T extends string>({
  label,
  value,
  steps,
  onChange,
}: {
  label: string;
  value: T;
  steps: Record<string, { label: string }>;
  onChange: (v: T) => void;
}) {
  const keys = Object.keys(steps) as T[];
  const idx = Math.max(0, keys.indexOf(value));
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-muted-foreground">
        <span>{label}</span>
        <span className="font-semibold text-foreground">{steps[keys[idx]].label}</span>
      </div>
      <input
        type="range"
        min={0}
        max={keys.length - 1}
        step={1}
        value={idx}
        onChange={(e) => onChange(keys[Number(e.target.value)])}
        className="w-full accent-primary"
      />
    </div>
  );
}

function NumSlider({
  label,
  value,
  steps,
  format,
  onChange,
}: {
  label: string;
  value: number;
  steps: number[];
  format: (v: number) => string;
  onChange: (v: number) => void;
}) {
  const nearest = steps.reduce((a, b) => (Math.abs(b - value) < Math.abs(a - value) ? b : a), steps[0]);
  const idx = steps.indexOf(nearest);
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-muted-foreground">
        <span>{label}</span>
        <span className="font-semibold text-foreground">{format(nearest)}</span>
      </div>
      <input
        type="range"
        min={0}
        max={steps.length - 1}
        step={1}
        value={idx < 0 ? 0 : idx}
        onChange={(e) => onChange(steps[Number(e.target.value)])}
        className="w-full accent-primary"
      />
    </div>
  );
}

const pct = (v: number) => `${Math.round(v * 100)}%`;

export function SizeLayoutManager() {
  const saved = useAppSettings();
  const account = usePrimaryAccount();
  const txns = useTransactions();
  const save = useServerFn(adminSaveAllSettings);
  const [cfg, setCfg] = useState<SizeLayoutConfig>(() => normalizeSizeLayout(saved.sizeLayout));
  const [saving, setSaving] = useState(false);
  const [previewWidth, setPreviewWidth] = useState(390);
  const [previewZoom, setPreviewZoom] = useState(100);

  const dirty = useMemo(
    () => JSON.stringify(cfg) !== JSON.stringify(normalizeSizeLayout(saved.sizeLayout)),
    [cfg, saved.sizeLayout],
  );
  useEffect(() => {
    if (!dirty) setCfg(normalizeSizeLayout(saved.sizeLayout));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved.sizeLayout]);

  // Live: push straight into CSS variables as the admin drags.
  useEffect(() => {
    applySizeLayout(cfg);
    return () => applySizeLayout(normalizeSizeLayout(saved.sizeLayout));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cfg]);

  const set = <K extends keyof SizeLayoutConfig>(k: K, v: SizeLayoutConfig[K]) =>
    setCfg((c) => ({ ...c, [k]: v }));

  const previewSettings: AppSettings = { ...saved, sizeLayout: cfg };

  const doSave = async () => {
    setSaving(true);
    try {
      const next: AppSettings = { ...saved, sizeLayout: cfg };
      const { core, extras } = splitForSave(next, saved);
      const record = await save({ data: { core, extras } });
      const confirmed = applySettingsRecord(record);
      applyTheme(confirmed);
      setCfg(normalizeSizeLayout(confirmed.sizeLayout));
      toast.success("✓ Size & Layout saved");
    } catch (e) {
      toast.error(`Save failed: ${(e as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 pb-32">
      <SectionTitle
        title="Size & Layout"
        subtitle="Control the overall size and spacing of the app. Preview updates instantly; press Save to apply everywhere."
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_480px]">
        <div className="space-y-4">
          <Card>
            <p className="mb-3 text-sm font-semibold">Global</p>
            <div className="space-y-4">
              <div role="group" aria-label="Global UI Scale" className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] font-medium text-muted-foreground">Global UI Scale</span>
                  <span data-testid="global-ui-scale-value" aria-live="polite" className="text-sm font-semibold tabular-nums text-foreground">{pct(cfg.uiScale)}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" variant="outline" size="sm" aria-label="Decrease Global UI Scale" disabled={cfg.uiScale <= (GLOBAL_UI_SCALE_STEPS[0] ?? 0.85)} onClick={() => set("uiScale", stepGlobalUiScale(cfg.uiScale, -1))}>−</Button>
                  <Button type="button" variant="outline" size="sm" aria-label="Increase Global UI Scale" disabled={cfg.uiScale >= (GLOBAL_UI_SCALE_STEPS.at(-1) ?? 1.15)} onClick={() => set("uiScale", stepGlobalUiScale(cfg.uiScale, 1))}>+</Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => set("uiScale", DEFAULT_SIZE_LAYOUT.uiScale)}><RotateCcw className="h-4 w-4" />Reset to Default</Button>
                </div>
                <p className="text-[11px] text-muted-foreground">Adjusts customer-facing text, icons, controls, cards, and spacing from 85% to 115%.</p>
              </div>
              <SelectField
                label="Width preset"
                value={cfg.width}
                options={Object.entries(WIDTH_PRESETS).map(([value, o]) => ({ value, label: o.label }))}
                onChange={(v) => set("width", v as SizeLayoutConfig["width"])}
              />
              <StepSlider
                label="Font size"
                value={cfg.fontSize}
                steps={FONT_STEPS}
                onChange={(v) => set("fontSize", v as SizeLayoutConfig["fontSize"])}
              />
              <NumSlider
                label="Border radius"
                value={cfg.radius}
                steps={RADIUS_STEPS}
                format={(v) => `${v}px`}
                onChange={(v) => set("radius", v)}
              />
              <StepSlider
                label="Card spacing"
                value={cfg.cardSpacing}
                steps={SPACING_STEPS}
                onChange={(v) => set("cardSpacing", v as SizeLayoutConfig["cardSpacing"])}
              />
              <StepSlider
                label="Icon size"
                value={cfg.iconSize}
                steps={ICON_STEPS}
                onChange={(v) => set("iconSize", v as SizeLayoutConfig["iconSize"])}
              />
              <StepSlider
                label="Transaction card size"
                value={cfg.txnCard}
                steps={TXN_CARD_STEPS}
                onChange={(v) => set("txnCard", v as SizeLayoutConfig["txnCard"])}
              />
            </div>
          </Card>

          <Card>
            <p className="mb-3 text-sm font-semibold">Header Gap</p>
            <p className="mb-3 text-[11px] text-muted-foreground">
              Vertical spacing between the page header/app bar and the first content block. Applies to every screen.
            </p>
            <NumSlider
              label="Gap below header"
              value={cfg.headerGap}
              steps={HEADER_GAP_STEPS}
              format={(v) => `${HEADER_GAP_LABELS[v] ?? ""} (${v}px)`}
              onChange={(v) => set("headerGap", v)}
            />
          </Card>

          <Card>
            <p className="mb-3 text-sm font-semibold">Per-screen scale</p>
            <div className="space-y-4">
              <NumSlider
                label="Receipt & transaction details"
                value={cfg.receiptScale}
                steps={UI_SCALE_STEPS}
                format={pct}
                onChange={(v) => set("receiptScale", v)}
              />
              <NumSlider
                label="Balance & History"
                value={cfg.bhScale}
                steps={UI_SCALE_STEPS}
                format={pct}
                onChange={(v) => set("bhScale", v)}
              />
              <NumSlider
                label="Home screen"
                value={cfg.homeScale}
                steps={UI_SCALE_STEPS}
                format={pct}
                onChange={(v) => set("homeScale", v)}
              />
            </div>
          </Card>

          <div className="flex flex-wrap gap-2">
            <PrimaryButton onClick={doSave} disabled={saving}>
              <Save className="h-4 w-4" /> {saving ? "Saving…" : "Save Size & Layout"}
            </PrimaryButton>
            <button
              onClick={() => setCfg(DEFAULT_SIZE_LAYOUT)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border px-4 py-2 text-sm font-semibold hover:bg-muted"
            >
              <RotateCcw className="h-4 w-4" /> Reset Size & Layout
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex flex-col gap-3">
            <div role="group" aria-label="Device size preview" className="flex flex-wrap gap-1">
              {DEVICE_PREVIEWS.map((device) => <Button key={device.width} type="button" size="sm" variant={previewWidth === device.width ? "default" : "outline"} aria-pressed={previewWidth === device.width} onClick={() => setPreviewWidth(device.width)}>{device.label}</Button>)}
            </div>
            <div role="group" aria-label="Preview Zoom" className="flex flex-wrap items-center justify-end gap-2">
              <span className="text-xs font-medium text-muted-foreground">Preview Zoom {previewZoom}%</span>
              <Button type="button" size="sm" variant="outline" aria-label="Decrease preview zoom" disabled={previewZoom <= 60} onClick={() => setPreviewZoom((value) => Math.max(60, value - 10))}>−</Button>
              <Button type="button" size="sm" variant="outline" aria-label="Increase preview zoom" disabled={previewZoom >= 140} onClick={() => setPreviewZoom((value) => Math.min(140, value + 10))}>+</Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setPreviewZoom(100)}>Reset zoom</Button>
            </div>
          </div>
          <PhoneFrame title={`Live preview — Balance & History · ${previewWidth}px`} width={previewWidth} zoom={previewZoom}>
          <BnhScreen settings={previewSettings} account={account} txns={txns} previewMode />
          </PhoneFrame>
        </div>
      </div>
    </div>
  );
}
