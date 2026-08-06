import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Save, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { useAppSettings, type AppSettings } from "@/lib/app-settings";
import { adminSaveAllSettings } from "@/lib/admin.functions";
import { splitForSave } from "./AppearanceManager";
import { Card, SectionTitle, PrimaryButton } from "./ui";
import { PhoneFrame } from "./designer-ui";
import { HomeScreenManager } from "./HomeScreenManager";
import { HomeScreenRenderer } from "@/components/upi/HomeScreen";

/** HOME — home screen designer with an instant live mobile preview. */
export function HomeDesigner() {
  const saved = useAppSettings();
  const save = useServerFn(adminSaveAllSettings);
  const [draft, setDraft] = useState<AppSettings>(saved);
  const [saving, setSaving] = useState(false);

  const dirty = useMemo(
    () => JSON.stringify(draft.homeConfig) !== JSON.stringify(saved.homeConfig),
    [draft.homeConfig, saved.homeConfig],
  );
  useEffect(() => {
    if (!dirty) setDraft(saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved]);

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
            subtitle="Layout, labels, icons and visibility for the customer home screen. Every change previews instantly."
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
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
            </PrimaryButton>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <HomeScreenManager
          value={draft.homeConfig}
          onChange={(homeConfig) => setDraft((d) => ({ ...d, homeConfig }))}
        />
        <PhoneFrame title="Live preview">
          <HomeScreenRenderer settings={draft} previewMode />
        </PhoneFrame>
      </div>
    </div>
  );
}
