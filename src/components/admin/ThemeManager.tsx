import { useState } from "react";
import { Loader2, Check, Sun, Moon } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { useAppSettings, applyTheme, applySettingsRecord, ACCENTS } from "@/lib/app-settings";
import { adminUpdateSettings } from "@/lib/admin.functions";
import { Card, SectionTitle } from "./ui";

export function ThemeManager() {
  const settings = useAppSettings();
  const update = useServerFn(adminUpdateSettings);
  const [saving, setSaving] = useState<string | null>(null);

  const setMode = async (mode: "light" | "dark") => {
    applyTheme({ ...settings, themeMode: mode });
    setSaving("mode");
    try {
      const result = await update({ data: { theme_mode: mode } });
      if (!result) throw new Error("The settings update was not returned.");
      applySettingsRecord(result);
      toast.success(`${mode === "dark" ? "Dark" : "Light"} theme applied`);
    } catch {
      applyTheme(settings);
      toast.error("Failed");
    } finally {
      setSaving(null);
    }
  };

  const setAccent = async (accent: string) => {
    applyTheme({ ...settings, accent });
    setSaving(accent);
    try {
      const result = await update({ data: { accent } });
      if (!result) throw new Error("The settings update was not returned.");
      applySettingsRecord(result);
      toast.success(`${ACCENTS[accent]?.label} accent applied`);
    } catch {
      applyTheme(settings);
      toast.error("Failed");
    } finally {
      setSaving(null);
    }
  };

  return (
    <div>
      <SectionTitle title="Theme Manager" subtitle="Applies instantly across the app" />
      <Card className="mb-4 max-w-md">
        <p className="mb-2 text-sm font-medium">Mode</p>
        <div className="flex gap-2">
          {(["light", "dark"] as const).map((m) => {
            const on = settings.themeMode === m;
            return (
              <button
                key={m}
                onClick={() => setMode(m)}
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

      <Card className="max-w-md">
        <p className="mb-2 text-sm font-medium">Accent Color</p>
        <div className="grid grid-cols-5 gap-2">
          {Object.entries(ACCENTS).map(([key, a]) => {
            const on = settings.accent === key;
            return (
              <button
                key={key}
                onClick={() => setAccent(key)}
                disabled={saving === key}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2 ${
                  on ? "border-primary" : "border-border"
                }`}
              >
                <span
                  className="grid h-9 w-9 place-items-center rounded-full text-white"
                  style={{ backgroundColor: a.primary }}
                >
                  {on ? <Check className="h-4 w-4" /> : saving === key ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                </span>
                <span className="text-[11px]">{a.label}</span>
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
