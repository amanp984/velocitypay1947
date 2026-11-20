import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Save, Undo2, RotateCcw, Layers } from "lucide-react";
import { toast } from "sonner";
import { applySettingsRecord, useAppSettings, type AppSettings, DEFAULT_PURE_PHONE_STYLE_CONFIG, FONTS, UI_PRESETS } from "@/lib/app-settings";
import { adminSaveAllSettings } from "@/lib/admin.functions";
import { splitForSave } from "./AppearanceManager";
import { Card, SectionTitle, PrimaryButton } from "./ui";
import { PhoneFrame } from "./designer-ui";
import { HomeScreenManager } from "./HomeScreenManager";
import { HomeScreenRenderer } from "@/components/upi/HomeScreen";
import {
  DEFAULT_HOME_INT,
  HOME_INT_KEYS,
  HOME_INT_META,
  normalizeHomeInt,
  type HomeIntKey,
  type HomeIntStyle,
} from "@/lib/home-int";

/** HOME — home screen designer with an instant live mobile preview. */
export function HomeDesigner() {
  const saved = useAppSettings();
  const save = useServerFn(adminSaveAllSettings);
  const [draft, setDraft] = useState<AppSettings>(saved);
  const [saving, setSaving] = useState(false);

  const dirty = useMemo(
    () =>
      JSON.stringify(draft.homeConfig) !== JSON.stringify(saved.homeConfig) ||
      JSON.stringify(draft.homeInt) !== JSON.stringify(saved.homeInt) ||
      draft.uiPreset !== saved.uiPreset ||
      draft.purePhoneStylePresetAvailable !== saved.purePhoneStylePresetAvailable ||
      JSON.stringify(draft.purePhoneStyleConfig) !== JSON.stringify(saved.purePhoneStyleConfig),
    [draft.homeConfig, draft.homeInt, draft.uiPreset, draft.purePhoneStylePresetAvailable, draft.purePhoneStyleConfig, saved.homeConfig, saved.homeInt, saved.uiPreset, saved.purePhoneStylePresetAvailable, saved.purePhoneStyleConfig],
  );
  useEffect(() => {
    if (!dirty) setDraft(saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved]);

  const homeInt = normalizeHomeInt(draft.homeInt);
  const active = homeInt.active;
  const style = homeInt.presets[active];

  const setActive = (k: HomeIntKey) =>
    setDraft((d) => ({ ...d, homeInt: { ...normalizeHomeInt(d.homeInt), active: k } }));

  const patchStyle = (patch: Partial<HomeIntStyle>) =>
    setDraft((d) => {
      const cur = normalizeHomeInt(d.homeInt);
      return {
        ...d,
        homeInt: { ...cur, presets: { ...cur.presets, [active]: { ...cur.presets[active], ...patch } } },
      };
    });

  const resetInterface = () =>
    setDraft((d) => {
      const cur = normalizeHomeInt(d.homeInt);
      return {
        ...d,
        homeInt: { ...cur, presets: { ...cur.presets, [active]: { ...DEFAULT_HOME_INT.presets[active] } } },
      };
    });

  const doSave = async () => {
    setSaving(true);
    try {
      const result = await save({ data: splitForSave(draft, saved) });
      if (!result) throw new Error("The settings update was not returned.");
      applySettingsRecord(result);
      toast.success("Home screen saved — live for every user");
    } catch {
      toast.error("Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionTitle
            title="HOME — Home Screen Designer"
            subtitle="Six interface presets, per-preset colours and sizing, plus labels, icons and visibility. Every change previews instantly."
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
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save Changes
            </PrimaryButton>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          {/* Interface preset picker */}
          <Card>
            <p className="mb-3 flex items-center gap-2 text-sm font-medium">
              <Layers className="h-4 w-4" /> Active Interface
            </p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {HOME_INT_KEYS.map((k) => {
                const on = active === k;
                return (
                  <button
                    key={k}
                    onClick={() => setActive(k)}
                    className={`rounded-xl border p-3 text-left ${
                      on ? "border-primary bg-primary/5 text-primary" : "border-border"
                    }`}
                  >
                    <p className="text-sm font-semibold">{HOME_INT_META[k].label}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{HOME_INT_META[k].desc}</p>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card>
            <SectionTitle
              title="Application Interface Preset"
              subtitle="Choose the complete customer-facing interface. Existing account and transaction data stays unchanged."
            />
            <div className="grid gap-2 sm:grid-cols-2">
              {Object.entries(UI_PRESETS)
                .filter(([key]) => key !== "naaavii" || draft.naaaviiPresetAvailable)
                .filter(([key]) => key !== "pure-phone-style" || draft.purePhoneStylePresetAvailable)
                .filter(([key]) => key !== "phone-pe" || draft.phonePePresetAvailable)
                .map(([key, preset]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={draft.uiPreset === key}
                    onClick={() => setDraft((current) => ({ ...current, uiPreset: key }))}
                    className={`rounded-md border p-3 text-left ${draft.uiPreset === key ? "border-primary bg-primary/5 text-primary" : "border-border"}`}
                  >
                    <span className="block text-sm font-semibold">{preset.label}</span>
                    {preset.description && <span className="mt-1 block text-xs text-muted-foreground">{preset.description}</span>}
                  </button>
                ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
              <div><p className="text-sm font-medium">PURE PHONE-STYLE</p><p className="text-xs text-muted-foreground">Show or hide this preset in the selection list.</p></div>
              <button
                type="button"
                aria-pressed={draft.purePhoneStylePresetAvailable}
                onClick={() => setDraft((current) => ({
                  ...current,
                  purePhoneStylePresetAvailable: !current.purePhoneStylePresetAvailable,
                  uiPreset: current.purePhoneStylePresetAvailable && current.uiPreset === "pure-phone-style" ? "classic" : current.uiPreset,
                }))}
                className={`rounded-md border px-3 py-2 text-sm font-medium ${draft.purePhoneStylePresetAvailable ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground"}`}
              >
                {draft.purePhoneStylePresetAvailable ? "Available" : "Hidden"}
              </button>
            </div>
          </Card>

          {draft.uiPreset === "pure-phone-style" && (
            <Card>
              <div className="mb-3 flex items-center justify-between gap-3">
                <SectionTitle title="PURE PHONE-STYLE settings" subtitle="Changes preview immediately and apply after Save Changes." />
                <button
                  type="button"
                  onClick={() => setDraft((current) => ({ ...current, purePhoneStyleConfig: { ...DEFAULT_PURE_PHONE_STYLE_CONFIG, appName: current.appName, appLogoUrl: current.appLogoUrl } }))}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs"
                ><RotateCcw className="h-3.5 w-3.5" /> Reset</button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <ColorRow label="Accent color" value={draft.purePhoneStyleConfig.accentColor} onChange={(accentColor) => setDraft((current) => ({ ...current, purePhoneStyleConfig: { ...current.purePhoneStyleConfig, accentColor } }))} />
                <ColorRow label="Background color" value={draft.purePhoneStyleConfig.backgroundColor} onChange={(backgroundColor) => setDraft((current) => ({ ...current, purePhoneStyleConfig: { ...current.purePhoneStyleConfig, backgroundColor } }))} />
                <label className="block"><span className="mb-1 block text-[11px] font-medium text-muted-foreground">Card radius</span><input value={draft.purePhoneStyleConfig.cardRadius} onChange={(event) => setDraft((current) => ({ ...current, purePhoneStyleConfig: { ...current.purePhoneStyleConfig, cardRadius: event.target.value } }))} className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm" /></label>
                <label className="block"><span className="mb-1 block text-[11px] font-medium text-muted-foreground">Button radius</span><input value={draft.purePhoneStyleConfig.buttonRadius} onChange={(event) => setDraft((current) => ({ ...current, purePhoneStyleConfig: { ...current.purePhoneStyleConfig, buttonRadius: event.target.value } }))} className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm" /></label>
                <label className="block"><span className="mb-1 block text-[11px] font-medium text-muted-foreground">Font</span><select value={draft.purePhoneStyleConfig.fontKey} onChange={(event) => setDraft((current) => ({ ...current, purePhoneStyleConfig: { ...current.purePhoneStyleConfig, fontKey: event.target.value } }))} className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm">{Object.entries(FONTS).map(([key, font]) => <option key={key} value={key}>{font.label}</option>)}</select></label>
                <label className="block"><span className="mb-1 block text-[11px] font-medium text-muted-foreground">Spacing and density</span><select value={draft.purePhoneStyleConfig.density} onChange={(event) => setDraft((current) => ({ ...current, purePhoneStyleConfig: { ...current.purePhoneStyleConfig, density: event.target.value as AppSettings["purePhoneStyleConfig"]["density"] } }))} className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"><option value="compact">Compact</option><option value="cozy">Comfortable</option><option value="comfortable">Roomy</option></select></label>
                <label className="block"><span className="mb-1 block text-[11px] font-medium text-muted-foreground">Application name</span><input value={draft.purePhoneStyleConfig.appName} onChange={(event) => setDraft((current) => ({ ...current, purePhoneStyleConfig: { ...current.purePhoneStyleConfig, appName: event.target.value } }))} placeholder={draft.appName} className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm" /></label>
                <label className="block"><span className="mb-1 block text-[11px] font-medium text-muted-foreground">Application logo URL</span><input value={draft.purePhoneStyleConfig.appLogoUrl} onChange={(event) => setDraft((current) => ({ ...current, purePhoneStyleConfig: { ...current.purePhoneStyleConfig, appLogoUrl: event.target.value } }))} placeholder={draft.appLogoUrl || "https://…"} className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm" /></label>
                <label className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2 text-sm sm:col-span-2"><span>Promotional banners</span><input type="checkbox" checked={draft.purePhoneStyleConfig.promoBanners} onChange={(event) => setDraft((current) => ({ ...current, purePhoneStyleConfig: { ...current.purePhoneStyleConfig, promoBanners: event.target.checked } }))} className="h-4 w-4 accent-primary" /></label>
              </div>
            </Card>
          )}

          {/* Per-interface customization */}
          <Card>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium">Customize {HOME_INT_META[active].label}</p>
              <button
                onClick={resetInterface}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Interface
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <ColorRow label="Primary colour" value={style.primary} onChange={(v) => patchStyle({ primary: v })} />
              <ColorRow label="Secondary colour" value={style.secondary} onChange={(v) => patchStyle({ secondary: v })} />
              <ColorRow label="Background colour" value={style.background} onChange={(v) => patchStyle({ background: v })} />
              <ColorRow label="Text colour" value={style.text} onChange={(v) => patchStyle({ text: v })} />
              <ColorRow label="Card colour" value={style.card} onChange={(v) => patchStyle({ card: v })} />
              <ColorRow label="Accent colour" value={style.accent} onChange={(v) => patchStyle({ accent: v })} />
              <ColorRow label="Icon colour" value={style.icon} onChange={(v) => patchStyle({ icon: v })} />
              <ColorRow label="Border colour" value={style.border} onChange={(v) => patchStyle({ border: v })} />
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Slider label="Header spacing" value={style.headerSpacing} min={0} max={56} step={4} unit="px" onChange={(v) => patchStyle({ headerSpacing: v })} />
              <Slider label="Card spacing" value={style.cardSpacing} min={4} max={28} step={1} unit="px" onChange={(v) => patchStyle({ cardSpacing: v })} />
              <Slider label="Section spacing" value={style.sectionSpacing} min={8} max={48} step={2} unit="px" onChange={(v) => patchStyle({ sectionSpacing: v })} />
              <Slider label="Font scale" value={style.fontScale} min={0.8} max={1.3} step={0.02} unit="×" onChange={(v) => patchStyle({ fontScale: v })} />
              <Slider label="Icon size" value={style.iconSize} min={14} max={34} step={1} unit="px" onChange={(v) => patchStyle({ iconSize: v })} />
              <Slider label="Border radius" value={style.radius} min={0} max={36} step={1} unit="px" onChange={(v) => patchStyle({ radius: v })} />
              <Slider label="Quick-action size" value={style.quickActionSize} min={32} max={76} step={2} unit="px" onChange={(v) => patchStyle({ quickActionSize: v })} />
              <Slider label="Banner height" value={style.bannerHeight} min={64} max={180} step={4} unit="px" onChange={(v) => patchStyle({ bannerHeight: v })} />
            </div>
          </Card>

          <HomeScreenManager
            value={draft.homeConfig}
            onChange={(homeConfig) => setDraft((d) => ({ ...d, homeConfig }))}
          />
        </div>

        <PhoneFrame title={draft.uiPreset === "pure-phone-style" ? "Live preview — PURE PHONE-STYLE" : `Live preview — ${HOME_INT_META[active].label}`}>
          <HomeScreenRenderer settings={draft} previewMode />
        </PhoneFrame>
      </div>
    </div>
  );
}

function ColorRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-2">
      <span className="min-w-0 truncate text-xs">{label}</span>
      <div className="flex shrink-0 items-center gap-2">
        <input
          type="color"
          value={value || "#16a34a"}
          onChange={(e) => onChange(e.target.value)}
          className="h-7 w-9 cursor-pointer rounded border border-border bg-background"
        />
        {value ? (
          <button onClick={() => onChange("")} className="text-[10px] text-muted-foreground underline">
            theme
          </button>
        ) : (
          <span className="text-[10px] text-muted-foreground">theme</span>
        )}
      </div>
    </div>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span>{label}</span>
        <span className="text-muted-foreground">
          {step < 1 ? value.toFixed(2) : value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-primary"
      />
    </div>
  );
}
