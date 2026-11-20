import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { applySettingsRecord, useAppSettings } from "@/lib/app-settings";
import { adminUpdateSettings } from "@/lib/admin.functions";
import { Card, SectionTitle, Field, TextInput, PrimaryButton } from "./ui";

const RECEIPT_THEMES = ["classic", "minimal", "bold"];

export function ReceiptSettings() {
  const settings = useAppSettings();
  const update = useServerFn(adminUpdateSettings);
  const [saving, setSaving] = useState(false);
  const [f, setF] = useState({
    receiptPoweredBy: settings.receiptPoweredBy,
    receiptFooter: settings.receiptFooter,
    receiptBankName: settings.receiptBankName,
    receiptTheme: settings.receiptTheme,
    successMessage: settings.successMessage,
  });

  useEffect(() => {
    setF({
      receiptPoweredBy: settings.receiptPoweredBy,
      receiptFooter: settings.receiptFooter,
      receiptBankName: settings.receiptBankName,
      receiptTheme: settings.receiptTheme,
      successMessage: settings.successMessage,
    });
  }, [settings]);

  const save = async () => {
    setSaving(true);
    try {
      const result = await update({
        data: {
          receipt_powered_by: f.receiptPoweredBy,
          receipt_footer: f.receiptFooter,
          receipt_bank_name: f.receiptBankName,
          receipt_theme: f.receiptTheme,
          success_message: f.successMessage,
        },
      });
      if (!result) throw new Error("The settings update was not returned.");
      applySettingsRecord(result);
      toast.success("Receipt settings saved");
    } catch {
      toast.error("Failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <SectionTitle title="Receipt Settings" subtitle="Applies to success screen & shared receipt" />
      <Card className="max-w-lg">
        <div className="grid gap-3">
          <Field label="Success Message">
            <TextInput value={f.successMessage} onChange={(e) => setF({ ...f, successMessage: e.target.value })} />
          </Field>
          <Field label="Powered By text">
            <TextInput value={f.receiptPoweredBy} onChange={(e) => setF({ ...f, receiptPoweredBy: e.target.value })} />
          </Field>
          <Field label="Bank Name">
            <TextInput value={f.receiptBankName} onChange={(e) => setF({ ...f, receiptBankName: e.target.value })} />
          </Field>
          <Field label="Footer">
            <TextInput value={f.receiptFooter} onChange={(e) => setF({ ...f, receiptFooter: e.target.value })} />
          </Field>
          <Field label="Receipt Theme">
            <select
              value={f.receiptTheme}
              onChange={(e) => setF({ ...f, receiptTheme: e.target.value })}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            >
              {RECEIPT_THEMES.map((t) => (
                <option key={t} value={t}>{t[0].toUpperCase() + t.slice(1)}</option>
              ))}
            </select>
          </Field>
        </div>
        <PrimaryButton onClick={save} disabled={saving} className="mt-4 w-full">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
        </PrimaryButton>
      </Card>
    </div>
  );
}
