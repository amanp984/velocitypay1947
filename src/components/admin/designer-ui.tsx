import type { ReactNode } from "react";
import { Field, TextInput } from "./ui";

/** Shared admin designer controls used by the B&H, Receipt and Home designers. */

export function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <Field label={label}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#ffffff"}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-10 shrink-0 rounded-lg border border-border bg-background"
        />
        <TextInput value={value} onChange={(e) => onChange(e.target.value)} placeholder="#ffffff" />
      </div>
    </Field>
  );
}

export function NumField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <Field label={`${label} — ${value}`}>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-primary"
      />
    </Field>
  );
}

export function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <Field label={label}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between rounded-xl border border-border px-3 py-2 text-sm">
      <span>{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-primary"
      />
    </label>
  );
}

export function opts(arr: readonly string[]) {
  return arr.map((v) => ({ value: v, label: v }));
}

/** Sticky phone frame used for live previews. */
export function PhoneFrame({
  title,
  children,
  width = 340,
  zoom = 100,
}: {
  title: string;
  children: ReactNode;
  width?: number;
  zoom?: number;
}) {
  return (
    <div className="sticky top-24">
      <div className="mb-2 text-xs font-semibold text-muted-foreground">{title}</div>
      <div
        className="mx-auto w-full overflow-hidden rounded-[2rem] border-[10px] border-foreground/85 bg-background shadow-xl"
        style={{ width: `${width + 20}px`, maxWidth: "100%" }}
        data-preview-width={width}
      >
        <div
          className="max-h-[70vh] overflow-y-auto"
          style={{
            width: `${width}px`,
            maxWidth: "100%",
            transform: `scale(${zoom / 100})`,
            transformOrigin: "top center",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
