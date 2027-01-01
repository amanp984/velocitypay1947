import { useEffect, useMemo, useState } from "react";
import { Check, Loader2, Sun, Moon, Monitor, Save, Undo2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  useAppSettings,
  applyTheme,
  applySettingsRecord,
  DEFAULT_NIGHT_MODE_SCHEDULE,
  ACCENTS,
  UI_PRESETS,
  FONTS,
  DEFAULT_PURE_PHONE_STYLE_CONFIG,
  type AppSettings,
} from "@/lib/app-settings";
import { adminSaveAllSettings } from "@/lib/admin.functions";
import { Card, SectionTitle, Field, TextInput, PrimaryButton } from "./ui";
import { HomeScreenManager } from "./HomeScreenManager";
import { SuccessScreenManager } from "./SuccessScreenManager";
import { TransactionDetailsManager } from "./TransactionDetailsManager";
import { InterfaceDesigner } from "./InterfaceDesigner";


// Map draft AppSettings → { core, extras } as expected by adminSaveAllSettings.
type SettingsSaveParts = { core: Record<string, unknown>; extras: Record<string, unknown> };

function settingsSaveParts(s: AppSettings): SettingsSaveParts {
  return {
    core: {
      theme_mode: s.themeMode,
      accent: s.accent,
      receipt_powered_by: s.receiptPoweredBy,
      receipt_footer: s.receiptFooter,
      receipt_bank_name: s.receiptBankName,
      receipt_theme: s.receiptTheme,
      success_message: s.successMessage,
    },
    extras: {
    appName: s.appName,
    shortName: s.shortName,
    footerName: s.footerName,
    appLogoUrl: s.appLogoUrl,
    homeVideoHeader: s.homeVideoHeader,
    uiPreset: s.uiPreset,
      nightModeSchedule: s.nightModeSchedule,
    transactionInterface: s.transactionInterface,
    naaaviiPresetAvailable: s.naaaviiPresetAvailable,
    naaaviiConfig: s.naaaviiConfig,
    purePhoneStylePresetAvailable: s.purePhoneStylePresetAvailable,
    purePhoneStyleConfig: s.purePhoneStyleConfig,
    phonePePresetAvailable: s.phonePePresetAvailable,
    phonePeConfig: s.phonePeConfig,
    paytmConfig: s.paytmConfig,
    fontKey: s.fontKey,
    buttonStyle: s.buttonStyle,
    animationsEnabled: s.animationsEnabled,
    animationSpeed: s.animationSpeed,
    primaryOverride: s.primaryOverride,
    backgroundOverride: s.backgroundOverride,
    cardOverride: s.cardOverride,
    successColor: s.successColor,
    errorColor: s.errorColor,
    warningColor: s.warningColor,
    successBg: s.successBg,
    successCardBg: s.successCardBg,
    successIconColor: s.successIconColor,
    successTextColor: s.successTextColor,
    successButtonRadius: s.successButtonRadius,
    receiptBg: s.receiptBg,
    receiptAccent: s.receiptAccent,
    receiptFontScale: s.receiptFontScale,
    bannerVisible: s.bannerVisible,
    cardRadiusOverride: s.cardRadiusOverride,
    buttonRadiusOverride: s.buttonRadiusOverride,
    shadowStrength: s.shadowStrength,
    glassEffect: s.glassEffect,
    cardElevation: s.cardElevation,
    iconStyle: s.iconStyle,
    listDensity: s.listDensity,
    compactMode: s.compactMode,
    textScale: s.textScale,
    headerStyle: s.headerStyle,
    bottomNavStyle: s.bottomNavStyle,
    successAnimationStyle: s.successAnimationStyle,
    home: s.home,
    homeConfig: s.homeConfig,
    successConfig: s.successConfig,
    detailsConfig: s.detailsConfig,
    banner: s.banner,
    scheduled: s.scheduled,
    demoSchedule: s.demoSchedule,
    screens: s.screens,
    homeInt: s.homeInt,
    trxnInt: s.trxnInt,
    bhInt: s.bhInt,
    receiptInt: s.receiptInt,
    sizeLayout: s.sizeLayout,
      accountVisibility: s.accountVisibility,
    },
  };
}

export function splitForSave(s: AppSettings, baseline?: AppSettings): SettingsSaveParts {
  const current = settingsSaveParts(s);
  if (!baseline) return current;
  const previous = settingsSaveParts(baseline);
  const changed = (next: Record<string, unknown>, prior: Record<string, unknown>) =>
    Object.fromEntries(Object.entries(next).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(prior[key])));
  return { core: changed(current.core, previous.core), extras: changed(current.extras, previous.extras) };
}


export function AppearanceManager() {
  const saved = useAppSettings();
  const save = useServerFn(adminSaveAllSettings);
  const nav = useNavigate();

  const [draft, setDraft] = useState<AppSettings>(saved);
  const [previewThemeMode, setPreviewThemeMode] = useState<AppSettings["themeMode"] | null>(null);
  const [savingAll, setSavingAll] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  // If the saved settings change externally (realtime) AND we have no unsaved edits,
  // pull the new values into the draft. Otherwise keep the user's edits.
  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved]);
  useEffect(() => {
    if (!dirty) setDraft(saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved]);

  // Warn on unload with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const set = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  useEffect(() => {
    applyTheme(previewThemeMode ? {
      ...draft,
      themeMode: previewThemeMode,
      nightModeSchedule: { ...draft.nightModeSchedule, enabled: false },
    } : draft);
  }, [draft, previewThemeMode]);




  const discard = () => {
    setPreviewThemeMode(null);
    setDraft(saved);
  };

  const doSave = async () => {
    setSavingAll(true);
    try {
      const result = await save({ data: splitForSave(draft, saved) });
      if (!result) throw new Error("The settings update was not returned.");
      applySettingsRecord(result);
      setPreviewThemeMode(null);
      setJustSaved(true);
      toast.success("✓ Settings Saved Successfully");
      setTimeout(() => {
        nav({ to: "/" });
      }, 1500);
    } catch (e) {
      toast.error(`Save failed: ${(e as Error).message}`);
    } finally {
      setSavingAll(false);
    }
  };

  return (
    <div className="space-y-6 pb-32">
      <SectionTitle title="Appearance & Night Mode" subtitle="Preview updates immediately. Nothing is saved until you apply the theme." />

      {/* ── Mode ─────────────────────────────────────────────── */}
      <Card className="max-w-xl">
        <p className="mb-2 text-sm font-medium">Default theme preview</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {([
            { value: "light", label: "Light Mode Preview", Icon: Sun },
            { value: "dark", label: "Dark Mode Preview", Icon: Moon },
            { value: "system", label: "System Default", Icon: Monitor },
          ] as const).map(({ value, label, Icon }) => {
            const on = draft.themeMode === value;
            return (
              <button
                type="button"
                key={value}
                aria-pressed={on}
                onClick={() => {
                  setPreviewThemeMode(value);
                  set("themeMode", value);
                }}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium ${
                  on ? "border-primary bg-primary/10 text-primary" : "border-border"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Selecting a mode previews it now, even when a schedule is enabled. The schedule takes over after Apply Theme.</p>
        <button
          type="button"
          onClick={() => {
            setPreviewThemeMode(null);
            set("themeMode", "light");
            set("nightModeSchedule", DEFAULT_NIGHT_MODE_SCHEDULE);
          }}
          className="mt-3 rounded-xl border border-border px-3 py-2 text-sm font-medium hover:bg-muted"
        >
          Reset Theme
        </button>
      </Card>

      <Card className="max-w-xl">
        <SectionTitle title="Night Mode Schedule" subtitle="Automatically switch between dark and light using Asia/Kolkata time." />
        <ToggleRow
          label="Enable Night Mode"
          value={draft.nightModeSchedule.enabled}
          onToggle={(enabled) => {
            setPreviewThemeMode(null);
            set("nightModeSchedule", { ...draft.nightModeSchedule, enabled });
          }}
        />
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Start time (Asia/Kolkata)">
            <TextInput type="time" value={draft.nightModeSchedule.startTime} onChange={(event) => { setPreviewThemeMode(null); set("nightModeSchedule", { ...draft.nightModeSchedule, startTime: event.target.value }); }} />
          </Field>
          <Field label="End time (Asia/Kolkata)">
            <TextInput type="time" value={draft.nightModeSchedule.endTime} onChange={(event) => { setPreviewThemeMode(null); set("nightModeSchedule", { ...draft.nightModeSchedule, endTime: event.target.value }); }} />
          </Field>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Dark Mode runs from the start time until the end time, including schedules that cross midnight.</p>
      </Card>

      {/* ── Accent (15) ───────────────────────────────────────── */}
      <Card>
        <p className="mb-2 text-sm font-medium">Accent Color (15 presets)</p>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {Object.entries(ACCENTS).map(([key, a]) => {
            const on = draft.accent === key && !draft.primaryOverride;
            return (
              <button
                key={key}
                onClick={() => setDraft((d) => ({ ...d, accent: key, primaryOverride: "" }))}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2 ${on ? "border-primary" : "border-border"}`}
              >
                <span className="grid h-9 w-9 place-items-center rounded-full text-white" style={{ backgroundColor: a.primary }}>
                  {on ? <Check className="h-4 w-4" /> : null}
                </span>
                <span className="text-[10px] text-center leading-tight">{a.label}</span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* ── UI Style Presets ──────────────────────────────────── */}
      <Card>
        <p className="mb-2 text-sm font-medium">UI Style Preset</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-6">
          {Object.entries(UI_PRESETS).filter(([key]) => key !== "naaavii" || draft.naaaviiPresetAvailable).filter(([key]) => key !== "pure-phone-style" || draft.purePhoneStylePresetAvailable).filter(([key]) => key !== "phone-pe" || draft.phonePePresetAvailable).map(([key, p]) => {
            const on = draft.uiPreset === key;
            return (
              <button
                key={key}
                onClick={() => set("uiPreset", key)}
                className={`rounded-xl border p-3 text-sm font-medium ${on ? "border-primary bg-primary/5 text-primary" : "border-border"}`}
                style={{ borderRadius: p.cardRadius }}
              >
                {p.label}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <span className="text-sm font-medium">NAAAVII in preset list</span>
          <button
            type="button"
            aria-pressed={draft.naaaviiPresetAvailable}
            onClick={() => setDraft((current) => ({ ...current, naaaviiPresetAvailable: !current.naaaviiPresetAvailable, uiPreset: current.naaaviiPresetAvailable && current.uiPreset === "naaavii" ? "classic" : current.uiPreset }))}
            className={`rounded-xl border px-3 py-2 text-sm font-medium ${draft.naaaviiPresetAvailable ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground"}`}
          >
            {draft.naaaviiPresetAvailable ? "Available" : "Hidden"}
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <span className="text-sm font-medium">PURE PHONE-STYLE in preset list</span>
          <button
            type="button"
            aria-pressed={draft.purePhoneStylePresetAvailable}
            onClick={() => setDraft((current) => ({ ...current, purePhoneStylePresetAvailable: !current.purePhoneStylePresetAvailable, uiPreset: current.purePhoneStylePresetAvailable && current.uiPreset === "pure-phone-style" ? "classic" : current.uiPreset }))}
            className={`rounded-xl border px-3 py-2 text-sm font-medium ${draft.purePhoneStylePresetAvailable ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground"}`}
          >{draft.purePhoneStylePresetAvailable ? "Available" : "Hidden"}</button>
        </div>
      </Card>

      {draft.uiPreset === "pure-phone-style" && <Card>
        <SectionTitle title="PURE PHONE-STYLE" subtitle="Configure the complete phone-style interface." />
        <div className="grid gap-3 sm:grid-cols-2">
          <ColorField label="Accent color" value={draft.purePhoneStyleConfig.accentColor} onChange={(accentColor) => set("purePhoneStyleConfig", { ...draft.purePhoneStyleConfig, accentColor })} />
          <ColorField label="Background color" value={draft.purePhoneStyleConfig.backgroundColor} onChange={(backgroundColor) => set("purePhoneStyleConfig", { ...draft.purePhoneStyleConfig, backgroundColor })} />
          <Field label="Card radius"><TextInput value={draft.purePhoneStyleConfig.cardRadius} onChange={(event) => set("purePhoneStyleConfig", { ...draft.purePhoneStyleConfig, cardRadius: event.target.value })} /></Field>
          <Field label="Button radius"><TextInput value={draft.purePhoneStyleConfig.buttonRadius} onChange={(event) => set("purePhoneStyleConfig", { ...draft.purePhoneStyleConfig, buttonRadius: event.target.value })} /></Field>
          <ChoiceRow label="Font" value={draft.purePhoneStyleConfig.fontKey} options={Object.entries(FONTS).map(([key, font]) => `${key}|${font.label}`)} onPick={(fontKey) => set("purePhoneStyleConfig", { ...draft.purePhoneStyleConfig, fontKey })} />
          <ChoiceRow label="Spacing and density" value={draft.purePhoneStyleConfig.density} options={["compact", "cozy|Comfortable", "comfortable|Roomy"]} onPick={(density) => set("purePhoneStyleConfig", { ...draft.purePhoneStyleConfig, density: density as AppSettings["purePhoneStyleConfig"]["density"] })} />
          <ToggleRow label="Promotional banners" value={draft.purePhoneStyleConfig.promoBanners} onToggle={(promoBanners) => set("purePhoneStyleConfig", { ...draft.purePhoneStyleConfig, promoBanners })} />
        </div>
            <button type="button" onClick={() => set("purePhoneStyleConfig", DEFAULT_PURE_PHONE_STYLE_CONFIG)} className="mt-3 rounded-xl border border-border px-3 py-2 text-sm">Reset preset</button>
      </Card>}

      {draft.uiPreset === "naaavii" && (
        <Card>
          <SectionTitle title="NAAAVII style" subtitle="These settings stay with NAAAVII when you switch presets." />
          <div className="grid gap-3 sm:grid-cols-2">
            <ColorField label="Primary green" value={draft.naaaviiConfig.primary} onChange={(primary) => set("naaaviiConfig", { ...draft.naaaviiConfig, primary })} />
            <ColorField label="Background" value={draft.naaaviiConfig.background} onChange={(background) => set("naaaviiConfig", { ...draft.naaaviiConfig, background })} />
            <Field label="Card radius"><TextInput value={draft.naaaviiConfig.cardRadius} onChange={(event) => set("naaaviiConfig", { ...draft.naaaviiConfig, cardRadius: event.target.value })} /></Field>
            <Field label="Button radius"><TextInput value={draft.naaaviiConfig.buttonRadius} onChange={(event) => set("naaaviiConfig", { ...draft.naaaviiConfig, buttonRadius: event.target.value })} /></Field>
            <ChoiceRow label="Font" value={draft.naaaviiConfig.fontKey} options={Object.entries(FONTS).map(([key, font]) => `${key}|${font.label}`)} onPick={(selection) => set("naaaviiConfig", { ...draft.naaaviiConfig, fontKey: selection.split("|")[0] ?? draft.naaaviiConfig.fontKey })} />
            <ChoiceRow label="Text size" value={draft.naaaviiConfig.textScale} options={["small", "normal", "large"]} onPick={(textScale) => set("naaaviiConfig", { ...draft.naaaviiConfig, textScale: textScale as AppSettings["naaaviiConfig"]["textScale"] })} />
            <ChoiceRow label="Navigation" value={draft.naaaviiConfig.bottomNavStyle} options={["labels", "icons"]} onPick={(bottomNavStyle) => set("naaaviiConfig", { ...draft.naaaviiConfig, bottomNavStyle: bottomNavStyle as AppSettings["naaaviiConfig"]["bottomNavStyle"] })} />
            <ChoiceRow label="Animation speed" value={draft.naaaviiConfig.animationSpeed} options={["fast", "medium", "slow"]} onPick={(animationSpeed) => set("naaaviiConfig", { ...draft.naaaviiConfig, animationSpeed: animationSpeed as AppSettings["naaaviiConfig"]["animationSpeed"] })} />
          </div>
        </Card>
      )}

      {/* ── Font ──────────────────────────────────────────────── */}
      <Card>
        <p className="mb-2 text-sm font-medium">Font</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {Object.entries(FONTS).map(([key, f]) => {
            const on = draft.fontKey === key;
            return (
              <button
                key={key}
                onClick={() => set("fontKey", key)}
                className={`rounded-xl border px-3 py-3 text-sm ${on ? "border-primary bg-primary/5 text-primary" : "border-border"}`}
                style={{ fontFamily: f.family }}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </Card>

      {/* ── Button style ──────────────────────────────────────── */}
      <Card className="max-w-xl">
        <p className="mb-2 text-sm font-medium">Button Style</p>
        <div className="grid grid-cols-3 gap-2">
          {(["rounded", "square", "pill", "sharp", "large", "small"] as const).map((b) => {
            const on = draft.buttonStyle === b;
            return (
              <button
                key={b}
                onClick={() => set("buttonStyle", b)}
                className={`rounded-xl border py-2 text-sm capitalize ${on ? "border-primary bg-primary/5 text-primary" : "border-border"}`}
              >
                {b}
              </button>
            );
          })}
        </div>
      </Card>

      {/* ── Advanced UI Controls ──────────────────────────────── */}
      <Card>
        <p className="mb-3 text-sm font-medium">Advanced UI</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Card Radius (empty = preset)">
            <TextInput
              value={draft.cardRadiusOverride}
              placeholder="e.g. 1.5rem"
              onChange={(e) => set("cardRadiusOverride", e.target.value)}
            />
          </Field>
          <Field label="Button Radius (empty = preset)">
            <TextInput
              value={draft.buttonRadiusOverride}
              placeholder="e.g. 0.75rem or 999px"
              onChange={(e) => set("buttonRadiusOverride", e.target.value)}
            />
          </Field>

          <ChoiceRow label="Shadow Strength" value={draft.shadowStrength} options={["none", "sm", "md", "lg", "xl"]} onPick={(v) => set("shadowStrength", v as AppSettings["shadowStrength"])} />
          <ChoiceRow label="Card Elevation" value={draft.cardElevation} options={["flat", "raised", "floating"]} onPick={(v) => set("cardElevation", v as AppSettings["cardElevation"])} />
          <ChoiceRow label="Icon Style" value={draft.iconStyle} options={["outline", "filled", "duotone"]} onPick={(v) => set("iconStyle", v as AppSettings["iconStyle"])} />
          <ChoiceRow label="List Density" value={draft.listDensity} options={["compact", "cozy", "comfortable"]} onPick={(v) => set("listDensity", v as AppSettings["listDensity"])} />
          <ChoiceRow label="Text Size" value={draft.textScale} options={["small", "normal", "large"]} onPick={(v) => set("textScale", v as AppSettings["textScale"])} />
          <ChoiceRow label="Header Style" value={draft.headerStyle} options={["solid", "gradient", "minimal"]} onPick={(v) => set("headerStyle", v as AppSettings["headerStyle"])} />
          <ChoiceRow label="Bottom Nav" value={draft.bottomNavStyle} options={["labels", "icons", "hidden"]} onPick={(v) => set("bottomNavStyle", v as AppSettings["bottomNavStyle"])} />
          <ChoiceRow label="Success Animation" value={draft.successAnimationStyle} options={["check", "confetti", "pulse", "none"]} onPick={(v) => set("successAnimationStyle", v as AppSettings["successAnimationStyle"])} />

          <ToggleRow label="Compact Mode" value={draft.compactMode} onToggle={(v) => set("compactMode", v)} />
          <ToggleRow label="Glass Effect" value={draft.glassEffect} onToggle={(v) => set("glassEffect", v)} />
        </div>
      </Card>

      {/* ── Branding ──────────────────────────────────────────── */}
      <Card className="max-w-xl">
        <p className="mb-3 text-sm font-medium">Receipt &amp; Payment Text</p>
        <div className="grid gap-3">
          <Field label="Powered By text">
            <TextInput value={draft.receiptPoweredBy} onChange={(e) => set("receiptPoweredBy", e.target.value)} />
          </Field>
          <Field label="Success Message">
            <TextInput value={draft.successMessage} onChange={(e) => set("successMessage", e.target.value)} />
          </Field>
        </div>
      </Card>

      {/* ── Custom colors ─────────────────────────────────────── */}
      <Card>
        <p className="mb-3 text-sm font-medium">
          Custom Color Overrides <span className="text-xs text-muted-foreground">(leave blank to use accent)</span>
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <ColorField label="Primary" value={draft.primaryOverride} onChange={(v) => set("primaryOverride", v)} />
          <ColorField label="Background" value={draft.backgroundOverride} onChange={(v) => set("backgroundOverride", v)} />
          <ColorField label="Card" value={draft.cardOverride} onChange={(v) => set("cardOverride", v)} />
          <ColorField label="Success Green" value={draft.successColor} onChange={(v) => set("successColor", v)} />
          <ColorField label="Error Red" value={draft.errorColor} onChange={(v) => set("errorColor", v)} />
          <ColorField label="Warning Orange" value={draft.warningColor} onChange={(v) => set("warningColor", v)} />
        </div>
      </Card>

      {/* ── Home Screen (layout + sections) ───────────────────── */}
      <SectionTitle title="Home Screen" subtitle="Layout preset, sections, order, labels, icons." />
      <HomeScreenManager
        value={draft.homeConfig}
        onChange={(hc) => setDraft((d) => ({ ...d, homeConfig: hc }))}
      />

      {/* ── Success Screen ────────────────────────────────────── */}
      <SuccessScreenManager
        value={draft.successConfig}
        onChange={(sc) => setDraft((d) => ({ ...d, successConfig: sc }))}
        settings={draft}
      />

      {/* ── Transaction Details / Receipt Screen ─────────────── */}
      <TransactionDetailsManager
        value={draft.detailsConfig}
        onChange={(dc) => setDraft((d) => ({ ...d, detailsConfig: dc }))}
        settings={draft}
      />

      {/* ── Interface Designer (balance, history, popup, banner, scheduled) ── */}
      <InterfaceDesigner
        settings={draft}
        onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
      />



      {/* ── Animations ────────────────────────────────────────── */}
      <Card className="max-w-xl">
        <p className="mb-2 text-sm font-medium">Animations</p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => set("animationsEnabled", !draft.animationsEnabled)}
            className={`rounded-xl border px-4 py-2 text-sm font-medium ${draft.animationsEnabled ? "border-primary bg-primary/5 text-primary" : "border-border"}`}
          >
            {draft.animationsEnabled ? "Enabled" : "Disabled"}
          </button>
          <div className="flex gap-2">
            {(["fast", "medium", "slow"] as const).map((sp) => {
              const on = draft.animationSpeed === sp;
              return (
                <button
                  key={sp}
                  disabled={!draft.animationsEnabled}
                  onClick={() => set("animationSpeed", sp)}
                  className={`rounded-xl border px-3 py-2 text-sm capitalize disabled:opacity-40 ${on ? "border-primary bg-primary/5 text-primary" : "border-border"}`}
                >
                  {sp}
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {/* ── Success screen ────────────────────────────────────── */}
      <Card className="max-w-xl">
        <p className="mb-2 text-sm font-medium">Success Screen</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <ColorField label="Background" value={draft.successBg} onChange={(v) => set("successBg", v)} />
          <ColorField label="Card" value={draft.successCardBg} onChange={(v) => set("successCardBg", v)} />
          <ColorField label="Icon" value={draft.successIconColor} onChange={(v) => set("successIconColor", v)} />
          <ColorField label="Text" value={draft.successTextColor} onChange={(v) => set("successTextColor", v)} />
        </div>
      </Card>

      {/* ── Receipt ───────────────────────────────────────────── */}
      <Card className="max-w-xl">
        <p className="mb-2 text-sm font-medium">Receipt</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <ColorField label="Background" value={draft.receiptBg} onChange={(v) => set("receiptBg", v)} />
          <ColorField label="Accent" value={draft.receiptAccent} onChange={(v) => set("receiptAccent", v)} />
          <Field label="Font Scale (0.9–1.2)">
            <TextInput
              type="number" min={0.9} max={1.2} step={0.05}
              value={draft.receiptFontScale}
              onChange={(e) => set("receiptFontScale", Number(e.target.value) || 1)}
            />
          </Field>
        </div>
        <div className="mt-3">
          <button
            onClick={() => set("bannerVisible", !draft.bannerVisible)}
            className={`rounded-xl border px-4 py-2 text-sm font-medium ${draft.bannerVisible ? "border-primary bg-primary/5 text-primary" : "border-border"}`}
          >
            Promotional Banner: {draft.bannerVisible ? "Visible" : "Hidden"}
          </button>
        </div>
      </Card>

      {/* ── Sticky Save Bar ───────────────────────────────────── */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur pb-safe">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <div className="text-xs sm:text-sm">
            {justSaved ? (
              <span className="font-semibold text-success">✓ Settings Saved Successfully</span>
            ) : dirty ? (
              <span className="font-semibold text-warning">You have unsaved changes</span>
            ) : (
              <span className="text-muted-foreground">All changes saved</span>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={discard}
              disabled={!dirty || savingAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-sm font-medium disabled:opacity-40 hover:bg-muted"
            >
              <Undo2 className="h-4 w-4" /> Discard
            </button>
            <PrimaryButton onClick={doSave} disabled={!dirty || savingAll} className="px-4 py-2">
              {savingAll ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Apply Theme
            </PrimaryButton>
          </div>
        </div>
      </div>
    </div>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <Field label={label}>
      <div className="flex gap-2">
        <input
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#1f6e57"}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-12 shrink-0 rounded border border-border bg-transparent"
        />
        <TextInput value={value} placeholder="empty = default" onChange={(e) => onChange(e.target.value)} />
      </div>
    </Field>
  );
}

function ChoiceRow({ label, value, options, onPick }: { label: string; value: string; options: string[]; onPick: (v: string) => void }) {
  return (
    <Field label={label}>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const [optionValue, optionLabel = o] = o.split("|");
          const on = value === optionValue;
          return (
            <button
              key={optionValue}
              onClick={() => onPick(optionValue)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs capitalize ${on ? "border-primary bg-primary/10 text-primary" : "border-border"}`}
            >
              {optionLabel}
            </button>
          );
        })}
      </div>
    </Field>
  );
}

function ToggleRow({ label, value, onToggle }: { label: string; value: boolean; onToggle: (v: boolean) => void }) {
  return (
    <Field label={label}>
      <button
        onClick={() => onToggle(!value)}
        className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm ${value ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground"}`}
      >
        <span className={`inline-block h-4 w-8 rounded-full ${value ? "bg-primary" : "bg-muted"} relative`}>
          <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${value ? "left-4" : "left-0.5"}`} />
        </span>
        {value ? "On" : "Off"}
      </button>
    </Field>
  );
}
