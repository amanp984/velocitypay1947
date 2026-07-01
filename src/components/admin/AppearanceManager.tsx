import { useState } from "react";
import { Check, Loader2, Sun, Moon } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  useAppSettings,
  applyTheme,
  ACCENTS,
  UI_PRESETS,
  FONTS,
  type AppSettings,
} from "@/lib/app-settings";
import { adminUpdateSettings, adminPatchExtras } from "@/lib/admin.functions";
import { Card, SectionTitle, Field, TextInput, PrimaryButton } from "./ui";

export function AppearanceManager() {
  const settings = useAppSettings();
  const updateCore = useServerFn(adminUpdateSettings);
  const patchExtras = useServerFn(adminPatchExtras);
  const [saving, setSaving] = useState<string | null>(null);

  const optimistic = (delta: Partial<AppSettings>) => applyTheme({ ...settings, ...delta });

  const setCore = async (patch: Record<string, unknown>, key: string, label: string) => {
    setSaving(key);
    try {
      await updateCore({ data: patch });
      toast.success(`${label} updated`);
    } catch (e) {
      toast.error(`Failed: ${(e as Error).message}`);
    } finally {
      setSaving(null);
    }
  };

  const setExtras = async (delta: Partial<AppSettings>, key: string, label: string) => {
    optimistic(delta);
    setSaving(key);
    try {
      await patchExtras({ data: delta as Record<string, unknown> });
      toast.success(`${label} updated`);
    } catch (e) {
      toast.error(`Failed: ${(e as Error).message}`);
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="space-y-6">
      <SectionTitle title="Appearance & Theme" subtitle="Every change syncs live via Realtime — no publish needed." />

      {/* ── Mode ─────────────────────────────────────────────── */}
      <Card className="max-w-xl">
        <p className="mb-2 text-sm font-medium">Mode</p>
        <div className="flex gap-2">
          {(["light", "dark"] as const).map((m) => {
            const on = settings.themeMode === m;
            return (
              <button
                key={m}
                onClick={() => {
                  optimistic({ themeMode: m });
                  setCore({ theme_mode: m }, "mode", `${m === "dark" ? "Dark" : "Light"} mode`);
                }}
                disabled={saving === "mode"}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium ${
                  on ? "border-primary bg-primary/10 text-primary" : "border-border"
                }`}
              >
                {m === "light" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                {m === "light" ? "Light" : "Dark"}
              </button>
            );
          })}
        </div>
      </Card>

      {/* ── Accent (15) ───────────────────────────────────────── */}
      <Card>
        <p className="mb-2 text-sm font-medium">Accent Color (15 presets)</p>
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-8">
          {Object.entries(ACCENTS).map(([key, a]) => {
            const on = settings.accent === key && !settings.primaryOverride;
            return (
              <button
                key={key}
                onClick={() => {
                  optimistic({ accent: key, primaryOverride: "" });
                  Promise.all([
                    updateCore({ data: { accent: key } }),
                    patchExtras({ data: { primaryOverride: "" } }),
                  ]).then(() => toast.success(`${a.label} applied`));
                }}
                disabled={saving === key}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2 ${
                  on ? "border-primary" : "border-border"
                }`}
              >
                <span
                  className="grid h-9 w-9 place-items-center rounded-full text-white"
                  style={{ backgroundColor: a.primary }}
                >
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
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
          {Object.entries(UI_PRESETS).map(([key, p]) => {
            const on = settings.uiPreset === key;
            return (
              <button
                key={key}
                onClick={() => setExtras({ uiPreset: key }, `preset:${key}`, p.label)}
                disabled={saving === `preset:${key}`}
                className={`rounded-xl border p-3 text-sm font-medium ${
                  on ? "border-primary bg-primary/5 text-primary" : "border-border"
                }`}
                style={{ borderRadius: p.cardRadius }}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </Card>

      {/* ── Font ──────────────────────────────────────────────── */}
      <Card>
        <p className="mb-2 text-sm font-medium">Font</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {Object.entries(FONTS).map(([key, f]) => {
            const on = settings.fontKey === key;
            return (
              <button
                key={key}
                onClick={() => setExtras({ fontKey: key }, `font:${key}`, f.label)}
                disabled={saving === `font:${key}`}
                className={`rounded-xl border px-3 py-3 text-sm ${
                  on ? "border-primary bg-primary/5 text-primary" : "border-border"
                }`}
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
            const on = settings.buttonStyle === b;
            return (
              <button
                key={b}
                onClick={() => setExtras({ buttonStyle: b }, `btn:${b}`, `${b} buttons`)}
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
              defaultValue={settings.cardRadiusOverride}
              placeholder="e.g. 1.5rem"
              onBlur={(e) => setExtras({ cardRadiusOverride: e.currentTarget.value }, "cr", "Card radius")}
            />
          </Field>
          <Field label="Button Radius (empty = preset)">
            <TextInput
              defaultValue={settings.buttonRadiusOverride}
              placeholder="e.g. 0.75rem or 999px"
              onBlur={(e) => setExtras({ buttonRadiusOverride: e.currentTarget.value }, "br", "Button radius")}
            />
          </Field>

          <ChoiceRow label="Shadow Strength" value={settings.shadowStrength}
            options={["none","sm","md","lg","xl"]}
            onPick={(v) => setExtras({ shadowStrength: v as AppSettings["shadowStrength"] }, "ss", "Shadow")} />
          <ChoiceRow label="Card Elevation" value={settings.cardElevation}
            options={["flat","raised","floating"]}
            onPick={(v) => setExtras({ cardElevation: v as AppSettings["cardElevation"] }, "ce", "Elevation")} />
          <ChoiceRow label="Icon Style" value={settings.iconStyle}
            options={["outline","filled","duotone"]}
            onPick={(v) => setExtras({ iconStyle: v as AppSettings["iconStyle"] }, "is", "Icon style")} />
          <ChoiceRow label="List Density" value={settings.listDensity}
            options={["compact","cozy","comfortable"]}
            onPick={(v) => setExtras({ listDensity: v as AppSettings["listDensity"] }, "ld", "Density")} />
          <ChoiceRow label="Text Size" value={settings.textScale}
            options={["small","normal","large"]}
            onPick={(v) => setExtras({ textScale: v as AppSettings["textScale"] }, "ts", "Text size")} />
          <ChoiceRow label="Header Style" value={settings.headerStyle}
            options={["solid","gradient","minimal"]}
            onPick={(v) => setExtras({ headerStyle: v as AppSettings["headerStyle"] }, "hs", "Header")} />
          <ChoiceRow label="Bottom Nav" value={settings.bottomNavStyle}
            options={["labels","icons","hidden"]}
            onPick={(v) => setExtras({ bottomNavStyle: v as AppSettings["bottomNavStyle"] }, "bn", "Nav")} />
          <ChoiceRow label="Success Animation" value={settings.successAnimationStyle}
            options={["check","confetti","pulse","none"]}
            onPick={(v) => setExtras({ successAnimationStyle: v as AppSettings["successAnimationStyle"] }, "sa", "Animation")} />

          <ToggleRow label="Compact Mode" value={settings.compactMode}
            onToggle={(v) => setExtras({ compactMode: v }, "cm", "Compact mode")} />
          <ToggleRow label="Glass Effect" value={settings.glassEffect}
            onToggle={(v) => setExtras({ glassEffect: v }, "ge", "Glass effect")} />
        </div>
      </Card>


      {/* ── Branding ──────────────────────────────────────────── */}
      <Card className="max-w-xl">
        <p className="mb-3 text-sm font-medium">App Branding</p>
        <div className="grid gap-3">
          <BrandingField label="App Name" value={settings.appName} onSave={(v) => setExtras({ appName: v }, "appName", "App name")} />
          <BrandingField label="Short Name" value={settings.shortName} onSave={(v) => setExtras({ shortName: v }, "shortName", "Short name")} />
          <BrandingField label="Footer Name" value={settings.footerName} onSave={(v) => setExtras({ footerName: v }, "footerName", "Footer")} />
          <BrandingField label="Powered By text" value={settings.receiptPoweredBy} onSave={(v) => setCore({ receipt_powered_by: v }, "pby", "Powered by")} />
          <BrandingField label="Success Message" value={settings.successMessage} onSave={(v) => setCore({ success_message: v }, "sm", "Success message")} />
          <BrandingField label="App Logo URL" value={settings.appLogoUrl} onSave={(v) => setExtras({ appLogoUrl: v }, "logo", "Logo")} placeholder="https://…" />
        </div>
      </Card>

      {/* ── Custom colors ─────────────────────────────────────── */}
      <Card>
        <p className="mb-3 text-sm font-medium">Custom Color Overrides <span className="text-xs text-muted-foreground">(leave blank to use accent)</span></p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <ColorField label="Primary" value={settings.primaryOverride} onSave={(v) => setExtras({ primaryOverride: v }, "pc", "Primary color")} />
          <ColorField label="Background" value={settings.backgroundOverride} onSave={(v) => setExtras({ backgroundOverride: v }, "bg", "Background")} />
          <ColorField label="Card" value={settings.cardOverride} onSave={(v) => setExtras({ cardOverride: v }, "card", "Card color")} />
          <ColorField label="Success Green" value={settings.successColor} onSave={(v) => setExtras({ successColor: v }, "sc", "Success color")} />
          <ColorField label="Error Red" value={settings.errorColor} onSave={(v) => setExtras({ errorColor: v }, "ec", "Error color")} />
          <ColorField label="Warning Orange" value={settings.warningColor} onSave={(v) => setExtras({ warningColor: v }, "wc", "Warning color")} />
        </div>
      </Card>

      {/* ── Home page toggles ─────────────────────────────────── */}
      <Card>
        <p className="mb-3 text-sm font-medium">Home Page Sections</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {(
            [
              ["showSearch", "Search"],
              ["showBalance", "Balance Card"],
              ["showQuickActions", "Quick Actions"],
              ["showRechargeBills", "Recharge & Bills"],
              ["showTravel", "Travel & Tickets"],
              ["showPromo", "Promo Chips"],
              ["showCashback", "Cashback"],
              ["showRewards", "Rewards"],
              ["showRecentTxn", "Recent Transactions"],
            ] as const
          ).map(([k, label]) => {
            const on = settings.home[k];
            return (
              <button
                key={k}
                onClick={() => setExtras({ home: { ...settings.home, [k]: !on } }, `home:${k}`, label)}
                className={`flex items-center justify-between rounded-xl border px-3 py-2 text-sm ${
                  on ? "border-primary bg-primary/5" : "border-border text-muted-foreground"
                }`}
              >
                {label}
                <span className={`inline-block h-4 w-8 rounded-full ${on ? "bg-primary" : "bg-muted"} relative`}>
                  <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${on ? "left-4" : "left-0.5"}`} />
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* ── Animations ────────────────────────────────────────── */}
      <Card className="max-w-xl">
        <p className="mb-2 text-sm font-medium">Animations</p>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setExtras({ animationsEnabled: !settings.animationsEnabled }, "anim", "Animations")}
            className={`rounded-xl border px-4 py-2 text-sm font-medium ${settings.animationsEnabled ? "border-primary bg-primary/5 text-primary" : "border-border"}`}
          >
            {settings.animationsEnabled ? "Enabled" : "Disabled"}
          </button>
          <div className="flex gap-2">
            {(["fast", "medium", "slow"] as const).map((sp) => {
              const on = settings.animationSpeed === sp;
              return (
                <button
                  key={sp}
                  disabled={!settings.animationsEnabled}
                  onClick={() => setExtras({ animationSpeed: sp }, `sp:${sp}`, `${sp} speed`)}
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
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <ColorField label="Background" value={settings.successBg} onSave={(v) => setExtras({ successBg: v }, "sbg", "Success bg")} />
          <ColorField label="Card" value={settings.successCardBg} onSave={(v) => setExtras({ successCardBg: v }, "scb", "Success card")} />
          <ColorField label="Icon" value={settings.successIconColor} onSave={(v) => setExtras({ successIconColor: v }, "sic", "Icon")} />
          <ColorField label="Text" value={settings.successTextColor} onSave={(v) => setExtras({ successTextColor: v }, "stc", "Text")} />
        </div>
      </Card>

      {/* ── Receipt ───────────────────────────────────────────── */}
      <Card className="max-w-xl">
        <p className="mb-2 text-sm font-medium">Receipt</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <ColorField label="Background" value={settings.receiptBg} onSave={(v) => setExtras({ receiptBg: v }, "rbg", "Receipt bg")} />
          <ColorField label="Accent" value={settings.receiptAccent} onSave={(v) => setExtras({ receiptAccent: v }, "rac", "Receipt accent")} />
          <Field label="Font Scale (0.9–1.2)">
            <TextInput
              type="number" min={0.9} max={1.2} step={0.05}
              defaultValue={settings.receiptFontScale}
              onBlur={(e) => setExtras({ receiptFontScale: Number(e.currentTarget.value) || 1 }, "rfs", "Font scale")}
            />
          </Field>
        </div>
        <div className="mt-3">
          <button
            onClick={() => setExtras({ bannerVisible: !settings.bannerVisible }, "bv", "Banner")}
            className={`rounded-xl border px-4 py-2 text-sm font-medium ${settings.bannerVisible ? "border-primary bg-primary/5 text-primary" : "border-border"}`}
          >
            Promotional Banner: {settings.bannerVisible ? "Visible" : "Hidden"}
          </button>
        </div>
      </Card>
    </div>
  );
}

function BrandingField({
  label,
  value,
  onSave,
  placeholder,
}: {
  label: string;
  value: string;
  onSave: (v: string) => void;
  placeholder?: string;
}) {
  const [v, setV] = useState(value);
  return (
    <Field label={label}>
      <div className="flex gap-2">
        <TextInput value={v} placeholder={placeholder} onChange={(e) => setV(e.target.value)} />
        <PrimaryButton onClick={() => onSave(v)}>Save</PrimaryButton>
      </div>
    </Field>
  );
}

function ColorField({
  label,
  value,
  onSave,
}: {
  label: string;
  value: string;
  onSave: (v: string) => void;
}) {
  const [v, setV] = useState(value);
  return (
    <Field label={label}>
      <div className="flex gap-2">
        <input
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(v) ? v : "#1f6e57"}
          onChange={(e) => setV(e.target.value)}
          className="h-9 w-12 rounded border border-border bg-transparent"
        />
        <TextInput value={v} placeholder="empty = default" onChange={(e) => setV(e.target.value)} />
        <button
          onClick={() => onSave(v)}
          className="rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground"
        >
          Save
        </button>
      </div>
    </Field>
  );
}

function ChoiceRow({
  label,
  value,
  options,
  onPick,
}: {
  label: string;
  value: string;
  options: string[];
  onPick: (v: string) => void;
}) {
  return (
    <Field label={label}>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const on = value === o;
          return (
            <button
              key={o}
              onClick={() => onPick(o)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs capitalize ${on ? "border-primary bg-primary/10 text-primary" : "border-border"}`}
            >
              {o}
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

