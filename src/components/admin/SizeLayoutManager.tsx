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
import { useAppSettings, applyTheme, type AppSettings } from "@/lib/app-settings";
import { adminSaveAllSettings } from "@/lib/admin.functions";
import { splitForSave } from "./AppearanceManager";
import { Card, PrimaryButton, SectionTitle } from "./ui";
import { PhoneFrame, SelectField } from "./designer-ui";
import { BnhScreen } from "@/components/upi/BnhScreen";
import { usePrimaryAccount, useTransactions } from "@/lib/upi-store";
import {
  DEFAULT_SIZE_LAYOUT,
  FONT_STEPS,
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
  type SizeLayoutConfig,
} from "@/lib/size-layout";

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
      const { core, extras } = splitForSave(next);
      await save({ data: { core, extras } });
      applyTheme(next);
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

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <Card>
            <p className="mb-3 text-sm font-semibold">Global</p>
            <div className="space-y-4">
              <NumSlider
                label="Overall UI scale"
                value={cfg.uiScale}
                steps={UI_SCALE_STEPS}
                format={pct}
                onChange={(v) => set("uiScale", v)}
              />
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

        <PhoneFrame title="Live preview — Balance & History">
          <BnhScreen settings={previewSettings} account={account} txns={txns} previewMode />
        </PhoneFrame>
      </div>
    </div>
  );
}
