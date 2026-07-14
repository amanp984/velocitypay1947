import { useMemo, useState } from "react";
import { Eye } from "lucide-react";
import { Card, SectionTitle, Field } from "./ui";
import {
  SUCCESS_TEMPLATES,
  SUCCESS_SECTIONS,
  type SuccessConfig,
  type SuccessTemplate,
  type SuccessSectionKey,
} from "@/lib/success-config";
import { SuccessScreenRenderer } from "@/routes/pay.success.$txnId";
import type { Transaction } from "@/lib/upi-store";
import type { AppSettings } from "@/lib/app-settings";

/**
 * Success Screen template + section-visibility editor.
 * Renders a live phone-frame preview using the sample transaction.
 */
export function SuccessScreenManager({
  value,
  onChange,
  settings,
}: {
  value: SuccessConfig;
  onChange: (next: SuccessConfig) => void;
  settings: AppSettings;
}) {
  const [showPreview, setShowPreview] = useState(true);

  const setTemplate = (t: SuccessTemplate) => onChange({ ...value, template: t });
  const toggleSection = (k: SuccessSectionKey) =>
    onChange({ ...value, sections: { ...value.sections, [k]: !value.sections[k] } });

  const sampleTxn: Transaction = useMemo(
    () => ({
      id: "preview",
      beneficiaryName: "Rahul Sharma",
      bankId: "hdfc-bank",
      bankName: "HDFC Bank",
      accountNumber: "1234567890",
      upiId: "rahul@upi",
      amount: 1250,
      utr: "412345678901",
      txnId: "412345678901",
      status: "success",
      type: "sent",
      note: "",
      createdAt: new Date().toISOString(),
      fromBankId: "federal-bank",
      fromBankName: "Federal Bank",
      fromAccountMasked: "xx4321",
    }),
    [],
  );

  const previewSettings: AppSettings = { ...settings, successConfig: value };

  return (
    <div className="space-y-4">
      <SectionTitle title="Transaction Success Screen" subtitle="Template preset, sections, live preview." />

      <Card>
        <p className="mb-2 text-sm font-medium">Template</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {SUCCESS_TEMPLATES.map((t) => {
            const on = value.template === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setTemplate(t.key)}
                className={`rounded-xl border px-3 py-3 text-left transition-colors ${on ? "border-primary bg-primary/5" : "border-border hover:bg-muted"}`}
              >
                <div className="text-sm font-semibold">{t.label}</div>
                <div className="text-[11px] text-muted-foreground">{t.hint}</div>
              </button>
            );
          })}
        </div>
      </Card>

      <Card>
        <p className="mb-2 text-sm font-medium">Section Visibility</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {SUCCESS_SECTIONS.map((sec) => {
            const on = value.sections[sec.key];
            return (
              <button
                key={sec.key}
                onClick={() => toggleSection(sec.key)}
                className={`flex items-center justify-between rounded-xl border px-3 py-2 text-sm ${on ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground"}`}
              >
                {sec.label}
                <span className={`inline-block h-4 w-8 rounded-full ${on ? "bg-primary" : "bg-muted"} relative`}>
                  <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${on ? "left-4" : "left-0.5"}`} />
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-medium inline-flex items-center gap-1.5"><Eye className="h-4 w-4" /> Live Preview</p>
          <button
            onClick={() => setShowPreview((v) => !v)}
            className="rounded-lg border border-border px-2.5 py-1 text-xs"
          >
            {showPreview ? "Hide" : "Show"}
          </button>
        </div>
        {showPreview && (
          <Field label="Preview (sample data)">
            <div className="mx-auto max-w-[380px] rounded-[36px] border-[10px] border-foreground/80 overflow-hidden bg-background shadow-lg">
              <div style={{ height: 720, overflow: "hidden" }}>
                <div style={{ transform: "scale(0.9)", transformOrigin: "top left", width: "111.1%" }}>
                  <SuccessScreenRenderer
                    txn={sampleTxn}
                    settings={previewSettings}
                    previewMode
                  />
                </div>
              </div>
            </div>
          </Field>
        )}
      </Card>
    </div>
  );
}
