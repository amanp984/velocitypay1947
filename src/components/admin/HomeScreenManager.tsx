import { useState } from "react";
import { ChevronDown, ChevronUp, Eye, EyeOff, Layers } from "lucide-react";
import {
  ICON_CATALOG,
  ICON_KEYS,
  iconFor,
  type HomeConfig,
  type HomeGroup,
  type HomeItem,
  type HomeLayout,
} from "@/lib/home-config";
import { Card, Field, TextInput } from "./ui";

const LAYOUTS: { id: HomeLayout; label: string; desc: string }[] = [
  { id: "interface1", label: "Interface 1", desc: "Current 4-column grid" },
  { id: "interface2", label: "Interface 2", desc: "PhonePe style — hero + big tiles" },
  { id: "interface3", label: "Interface 3", desc: "Navi style — vertical cards" },
  { id: "interface4", label: "Interface 4", desc: "Custom — single-column flow" },
];

export function HomeScreenManager({
  value,
  onChange,
}: {
  value: HomeConfig;
  onChange: (next: HomeConfig) => void;
}) {
  const setGroup = (idx: number, patch: Partial<HomeGroup>) => {
    const groups = value.groups.map((g, i) => (i === idx ? { ...g, ...patch } : g));
    onChange({ ...value, groups });
  };
  const moveGroup = (idx: number, dir: -1 | 1) => {
    const to = idx + dir;
    if (to < 0 || to >= value.groups.length) return;
    const groups = [...value.groups];
    [groups[idx], groups[to]] = [groups[to], groups[idx]];
    onChange({ ...value, groups });
  };
  const setItem = (gIdx: number, iIdx: number, patch: Partial<HomeItem>) => {
    const group = value.groups[gIdx];
    const items = group.items.map((it, i) => (i === iIdx ? { ...it, ...patch } : it));
    setGroup(gIdx, { items });
  };
  const moveItem = (gIdx: number, iIdx: number, dir: -1 | 1) => {
    const group = value.groups[gIdx];
    const to = iIdx + dir;
    if (to < 0 || to >= group.items.length) return;
    const items = [...group.items];
    [items[iIdx], items[to]] = [items[to], items[iIdx]];
    setGroup(gIdx, { items });
  };

  return (
    <div className="space-y-6">
      {/* Layout preset */}
      <Card>
        <p className="mb-3 flex items-center gap-2 text-sm font-medium">
          <Layers className="h-4 w-4" /> Home Screen Layout
        </p>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {LAYOUTS.map((l) => {
            const on = value.layout === l.id;
            return (
              <button
                key={l.id}
                onClick={() => onChange({ ...value, layout: l.id })}
                className={`rounded-xl border p-3 text-left ${
                  on ? "border-primary bg-primary/5 text-primary" : "border-border"
                }`}
              >
                <p className="text-sm font-semibold">{l.label}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{l.desc}</p>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Header options */}
      <Card>
        <p className="mb-3 text-sm font-medium">Header</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Greeting text">
            <TextInput value={value.greeting} onChange={(e) => onChange({ ...value, greeting: e.target.value })} />
          </Field>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <Field label="User Name (Home Header)">
              <TextInput value={value.userName} onChange={(e) => onChange({ ...value, userName: e.target.value })} />
            </Field>
          </div>
          <div className="flex items-end gap-2">
            <Toggle label="Search" on={value.showHeaderSearch} onToggle={(v) => onChange({ ...value, showHeaderSearch: v })} />
            <Toggle label="Bell" on={value.showHeaderBell} onToggle={(v) => onChange({ ...value, showHeaderBell: v })} />
            <Toggle label="Promo chips" on={value.showPromoChips} onToggle={(v) => onChange({ ...value, showPromoChips: v })} />
          </div>
        </div>
        {value.showPromoChips && (
          <div className="mt-3">
            <Field label="Promo chips (one per line)">
              <textarea
                value={value.promoChips.join("\n")}
                onChange={(e) => onChange({ ...value, promoChips: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) })}
                rows={4}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </Field>
          </div>
        )}
      </Card>

      {/* Groups + items */}
      {value.groups.map((g, gIdx) => (
        <Card key={g.id}>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <div className="flex flex-col">
              <button onClick={() => moveGroup(gIdx, -1)} className="text-muted-foreground hover:text-foreground">
                <ChevronUp className="h-4 w-4" />
              </button>
              <button onClick={() => moveGroup(gIdx, 1)} className="text-muted-foreground hover:text-foreground">
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>
            <TextInput
              value={g.label}
              onChange={(e) => setGroup(gIdx, { label: e.target.value })}
              className="max-w-xs !py-1.5 text-sm font-semibold"
            />
            <button
              onClick={() => setGroup(gIdx, { enabled: !g.enabled })}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${
                g.enabled ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground"
              }`}
            >
              {g.enabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              {g.enabled ? "Visible" : "Hidden"}
            </button>
          </div>

          <div className="space-y-2">
            {g.items.map((it, iIdx) => {
              const Icon = iconFor(it.icon);
              return (
                <div key={it.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-background p-2">
                  <div className="flex flex-col">
                    <button onClick={() => moveItem(gIdx, iIdx, -1)} className="text-muted-foreground hover:text-foreground">
                      <ChevronUp className="h-4 w-4" />
                    </button>
                    <button onClick={() => moveItem(gIdx, iIdx, 1)} className="text-muted-foreground hover:text-foreground">
                      <ChevronDown className="h-4 w-4" />
                    </button>
                  </div>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </span>
                  <TextInput
                    value={it.label}
                    onChange={(e) => setItem(gIdx, iIdx, { label: e.target.value })}
                    className="min-w-0 flex-1 !py-1.5 text-sm"
                  />
                  <select
                    value={it.icon}
                    onChange={(e) => setItem(gIdx, iIdx, { icon: e.target.value })}
                    className="rounded-lg border border-border bg-background px-2 py-1.5 text-xs"
                  >
                    {ICON_KEYS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => setItem(gIdx, iIdx, { enabled: !it.enabled })}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs ${
                      it.enabled ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground"
                    }`}
                    title={it.enabled ? "Hide" : "Show"}
                  >
                    {it.enabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </button>
                </div>
              );
            })}
          </div>
        </Card>
      ))}
    </div>
  );
}

function Toggle({ label, on, onToggle }: { label: string; on: boolean; onToggle: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onToggle(!on)}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs ${
        on ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground"
      }`}
    >
      {on ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />} {label}
    </button>
  );
}
// Ensure catalog is used so tree-shaking keeps the icons.
void ICON_CATALOG;
