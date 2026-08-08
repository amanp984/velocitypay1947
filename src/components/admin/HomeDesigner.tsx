import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Save, Undo2, RotateCcw, Layers } from "lucide-react";
import { toast } from "sonner";
import { useAppSettings, type AppSettings } from "@/lib/app-settings";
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
      JSON.stringify(draft.homeInt) !== JSON.stringify(saved.homeInt),
    [draft.homeConfig, draft.homeInt, saved.homeConfig, saved.homeInt],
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
      await save({ data: splitForSave(draft) });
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

        <PhoneFrame title={`Live preview — ${HOME_INT_META[active].label}`}>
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
